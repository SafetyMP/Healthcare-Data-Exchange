package fhir

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"time"

	"github.com/SafetyMP/Healthcare-Data-Exchange/services/gateway/internal/pathsafe"
)

// StatusError is a non-success response from the cell FHIR server.
// Callers return StatusCode instead of substituting a sample Patient.
type StatusError struct {
	StatusCode int
}

func (e *StatusError) Error() string {
	return fmt.Sprintf("fhir status %d", e.StatusCode)
}

type Client struct {
	baseURL    string
	httpClient *http.Client
	sampleDir  string
}

func NewClient(baseURL, sampleDir string) *Client {
	return &Client{
		baseURL:   baseURL,
		sampleDir: sampleDir,
		httpClient: &http.Client{
			Timeout: 10 * time.Second,
		},
	}
}

func (c *Client) GetPatient(ctx context.Context, id string) (map[string]any, error) {
	return c.GetPatientForCell(ctx, id, "eu", "")
}

// GetPatientForCell reads the Patient from the home-cell FHIR base.
// A failed upstream read is returned as-is. Sample files are used only when
// no cell base is configured; they are not a substitute for a failed HAPI read.
func (c *Client) GetPatientForCell(ctx context.Context, id, cell, fhirBase string) (map[string]any, error) {
	base := fhirBase
	if base == "" {
		base = c.baseURL
	}
	var patient map[string]any
	var err error
	if base != "" {
		patient, err = c.fetchRemoteAt(ctx, base, id)
	} else {
		patient, err = c.loadSample(id, cell)
	}
	if err != nil {
		return nil, err
	}
	resourceType, _ := patient["resourceType"].(string)
	resourceID, _ := patient["id"].(string)
	if !matchesPatient(id, resourceType, resourceID) {
		return nil, fmt.Errorf("FHIR response does not identify the requested Patient")
	}
	return patient, nil
}

func (c *Client) fetchRemote(ctx context.Context, id string) (map[string]any, error) {
	return c.fetchRemoteAt(ctx, c.baseURL, id)
}

func (c *Client) fetchRemoteAt(ctx context.Context, baseURL, id string) (map[string]any, error) {
	url := fmt.Sprintf("%s/Patient/%s", baseURL, id)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/fhir+json")
	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		_, _ = io.Copy(io.Discard, resp.Body)
		return nil, &StatusError{StatusCode: resp.StatusCode}
	}
	var patient map[string]any
	if err := json.NewDecoder(resp.Body).Decode(&patient); err != nil {
		return nil, err
	}
	return patient, nil
}

func (c *Client) loadSample(id, cell string) (map[string]any, error) {
	if cell == "" {
		cell = "eu"
	}
	if err := pathsafe.ValidateSegment(id, "patient id"); err != nil {
		return nil, err
	}
	if err := pathsafe.ValidateSegment(cell, "cell"); err != nil {
		return nil, err
	}
	path, err := pathsafe.SafeJoin(c.sampleDir, cell, id+".json")
	if err != nil {
		return nil, err
	}
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	var patient map[string]any
	if err := json.Unmarshal(data, &patient); err != nil {
		return nil, err
	}
	return patient, nil
}

func FilterFields(patient map[string]any, fields []string) map[string]any {
	out := make(map[string]any)
	for _, field := range fields {
		if value, present := patient[field]; present {
			out[field] = value
		}
	}
	return out
}
