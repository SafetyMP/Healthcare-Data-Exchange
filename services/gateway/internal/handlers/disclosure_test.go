package handlers_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os/exec"
	"reflect"
	"strconv"
	"sync/atomic"
	"testing"

	"github.com/SafetyMP/Healthcare-Data-Exchange/services/gateway/internal/pep"
)

// Exercise the live PEP response decoder and GetPatient's encoded output with
// synthetic policy and FHIR HTTP peers. Lean supplies the expected field sets.
func TestGatewayDisclosureContract(t *testing.T) {
	cmd := exec.Command("lean", "-DwarningAsError=true", "--run", "services/gateway/formal/Disclosure.lean")
	cmd.Dir = findRoot(t)
	var diagnostics bytes.Buffer
	cmd.Stderr = &diagnostics
	data, err := cmd.Output()
	if err != nil {
		t.Fatalf("Lean disclosure contract: %v\n%s", err, diagnostics.String())
	}
	var cases []struct {
		Allow    bool
		Manifest []string
		Status   int
		Fields   []string
	}
	if err := json.Unmarshal(data, &cases); err != nil {
		t.Fatal(err)
	}
	if len(cases) != 68 {
		t.Fatalf("expected 68 policy cases, got %d", len(cases))
	}

	patient := map[string]any{
		"resourceType": "Patient", "id": "patient-eu-001",
		"name": []any{map[string]any{"family": "Example"}}, "gender": nil,
	}
	var reads atomic.Int32
	fhirServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		reads.Add(1)
		if err := json.NewEncoder(w).Encode(patient); err != nil {
			t.Error(err)
		}
	}))
	defer fhirServer.Close()
	srv := newTestServer(t)
	pointFHIR(t, srv, fhirServer.URL)

	for i, tc := range cases {
		t.Run(strconv.Itoa(i), func(t *testing.T) {
			decision := map[string]any{"allow": tc.Allow}
			if tc.Manifest != nil {
				decision["min_necessary_fields"] = tc.Manifest
			}
			policy := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				if err := json.NewEncoder(w).Encode(map[string]any{"result": decision}); err != nil {
					t.Error(err)
				}
			}))
			defer policy.Close()
			srv.PEP = pep.NewClient(policy.URL)
			req := httptest.NewRequest(http.MethodGet, "/v1/patients/patient-eu-001?purpose=treatment", nil)
			req.Header.Set("Authorization", euHomeAuth())
			rec := httptest.NewRecorder()
			before := reads.Load()
			srv.GetPatient(rec, req)
			if rec.Code != tc.Status {
				t.Fatalf("status %d, want %d", rec.Code, tc.Status)
			}
			if tc.Status != http.StatusOK {
				if reads.Load() != before {
					t.Fatal("a denied or incomplete decision fetched the resource")
				}
				return
			}
			var body struct {
				Patient map[string]any
			}
			if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
				t.Fatal(err)
			}
			want := map[string]any{}
			for _, field := range tc.Fields {
				value, ok := patient[field]
				if !ok {
					t.Fatalf("contract referenced absent fixture field %q", field)
				}
				want[field] = value
			}
			if !reflect.DeepEqual(body.Patient, want) || reads.Load() != before+1 {
				t.Fatalf("unexpected FHIR read count or patient projection for manifest %v", tc.Manifest)
			}
		})
	}
}
