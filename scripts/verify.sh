#!/usr/bin/env bash
# Healthcare Data Exchange — Definition of Done (hermetic).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "== verify: harness =="
./scripts/check-harness.sh

echo "== verify: threat model =="
./scripts/check-threat-model.sh

echo "== verify: portfolio =="
./scripts/check-portfolio.sh

echo "== verify: opal hardening =="
./scripts/check-opal-hardening.sh
./scripts/check-policy-bundle.sh

echo "== verify: opal policy =="
./scripts/ensure-opa.sh
"$ROOT/.tools/bin/opa" test policy/
./scripts/check-opa-consent.sh
lean -DwarningAsError=true --run scripts/formal/Receiver.lean | diff -u scripts/receiver_rules.py -
lean -DwarningAsError=true --run services/gateway/formal/PatientIdentity.lean | diff -u services/gateway/internal/fhir/patient_identity_generated.go -
python3 scripts/test_receiver_observation.py

echo "== verify: go (gateway) =="
(
  cd services/gateway
  gofmt -l . | tee /tmp/gofmt.out
  if [[ -s /tmp/gofmt.out ]]; then
    echo "gofmt: files need formatting" >&2
    exit 1
  fi
  go vet ./...
  # The gateway conformance test also reads the external Lean model.
  go test -count=1 ./...
)

echo "== verify: python (ai-governance) =="
(
  cd services/ai-governance
  VENV=".venv"
  if [[ ! -x "$VENV/bin/python" ]]; then
    python3 -m venv "$VENV"
    "$VENV/bin/pip" install -q -e ".[dev]"
  fi
  "$VENV/bin/ruff" check chex_ai_governance tests
  "$VENV/bin/pytest" -q
)

echo "== verify: python (consent-service) =="
(
  cd services/consent-service
  VENV=".venv"
  if [[ ! -x "$VENV/bin/python" ]]; then
    python3 -m venv "$VENV"
    "$VENV/bin/pip" install -q -e ".[dev]"
  fi
  "$VENV/bin/ruff" check chex_consent tests
  CHEX_OPAL_PUBLISH=0 "$VENV/bin/pytest" -q
)

echo "== verify: python (identity-broker) =="
(
  cd services/identity-broker
  VENV=".venv"
  if [[ ! -x "$VENV/bin/python" ]]; then
    python3 -m venv "$VENV"
    "$VENV/bin/pip" install -q -e ".[dev]"
  fi
  "$VENV/bin/ruff" check chex_identity tests
  "$VENV/bin/pytest" -q
)

echo "verify: ok"
