#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# Every synthetic request is evaluated by the same OPA binary and canonical
# policy used by the repository gate. Lean computes the expected decisions.
failures="$(lean -DwarningAsError=true --run scripts/formal/Consent.lean |
  .tools/bin/opa eval --fail --format raw --stdin-input --data policy \
    --data scripts/formal/consent_conformance.rego 'data.chex_conformance.failed_cases')"
if [[ "$failures" != "[]" ]]; then
  echo "Consent decisions or manifests differed for $failures" >&2
  exit 1
fi
echo "OPA decisions and field manifests match the Lean consent cases."
