#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/deploy"

DOWN_FIRST=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --down-first)
      DOWN_FIRST=1
      shift
      ;;
    *)
      echo "usage: $0 [--down-first]" >&2
      exit 1
      ;;
  esac
done

CHEX_GATEWAY_UID="$(id -u)"
CHEX_GATEWAY_GID="$(id -g)"
export CHEX_GATEWAY_UID CHEX_GATEWAY_GID
data_error() {
  echo "Cannot use $1. Check for symlinks and restore access for the development user. Preserve existing keys and audit data." >&2
  exit 1
}

# Existing volumes may have been written by a root container. A healthy gateway
# still needs to read the keys and append to the audit file on its first request.
[[ ! -L "$ROOT/data" ]] || data_error "$ROOT/data"
for dir in "$ROOT/data/keys" "$ROOT/data/audit"; do
  [[ ! -L "$dir" ]] || data_error "$dir"
  (umask 077 && mkdir -p "$dir") || data_error "$dir"
  [[ -r "$dir" && -w "$dir" && -x "$dir" ]] || data_error "$dir"
done
for file in "$ROOT"/data/keys/*.key "$ROOT"/data/keys/*.shredded "$ROOT/data/audit/eu.jsonl"; do
  [[ ! -L "$file" ]] || data_error "$file"
  [[ -e "$file" ]] || continue
  [[ -f "$file" && -r "$file" && -w "$file" ]] || data_error "$file"
done
# Leave erasure markers intact until a demo scenario explicitly resets its fixture.

if [[ ! -f "$ROOT/deploy/opal/dev-secrets.env" ]]; then
  echo "Generating OPAL dev secrets (first run)..."
  "$ROOT/scripts/generate-opal-dev-secrets.sh"
else
  "$ROOT/scripts/lib/scope-dev-secrets.sh"
fi
chmod +x "$ROOT/deploy/opal/entrypoint-client.sh"

if [[ "$DOWN_FIRST" -eq 1 ]]; then
  echo "Recycling stack (--down-first)..."
  docker compose down --remove-orphans
fi

ARCH="$("$ROOT/scripts/lib/docker-platform.sh")"
echo "Starting Healthcare Data Exchange EU + US cells (OPAL consent sync; arch=$ARCH)..."
docker compose up -d --build

wait_for() {
  local name="$1" url="$2" tries="${3:-90}"
  echo "Waiting for $name ..."
  for _ in $(seq 1 "$tries"); do
    if curl -fsS "$url" >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  echo "$name not healthy at $url" >&2
  docker compose ps
  return 1
}

wait_for "gateway" "http://localhost:8081/health"
wait_for "consent-service" "http://localhost:8084/health"
wait_for "identity-broker" "http://localhost:8085/health"
wait_for "OPA (via opal-client)" "http://localhost:8181/health"
wait_for "EU HAPI" "http://localhost:8080/fhir/metadata"
wait_for "US HAPI" "http://localhost:8083/fhir/metadata" || echo "(US demo steps may fail)"

echo "Stack is up."
echo "  Gateway:         http://localhost:8081"
echo "  Consent service: http://localhost:8084"
echo "  Identity broker: http://localhost:8085"
echo "  OPA (opal):      http://localhost:8181"
echo "  OPAL server:     http://localhost:7002"
echo "  EU HAPI:         http://localhost:8080/fhir"
echo "  US HAPI:         http://localhost:8083/fhir"
echo "Run ./scripts/demo.sh for end-to-end proof."
echo "Stop with: ./scripts/teardown-dev.sh"
