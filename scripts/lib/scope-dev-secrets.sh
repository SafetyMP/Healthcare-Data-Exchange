#!/usr/bin/env bash
# Restrict each Compose consumer to the fields it uses. Keep the original file
# for local scripts and support existing checkouts without rotating credentials.
set -euo pipefail
umask 077

OPAL="$(cd "$(dirname "$0")/../.." && pwd)/deploy/opal"
if [[ -L "$OPAL" || -L "$OPAL/runtime" || -L "$OPAL/dev-secrets.env" ]]; then
  echo "Development credential paths must not be symlinks." >&2
  exit 1
fi
mkdir -p "$OPAL/runtime"
chmod 700 "$OPAL/runtime"
temp="$(mktemp -d "$OPAL/runtime/.scope.XXXXXX")"
trap 'rm -f "$temp"/{server,client,publisher,gateway}.env; rmdir "$temp"' EXIT

select_fields() {
  local output="$1" key
  shift
  for key in "$@"; do
    if ! awk -v name="$key" '
      index($0, name "=") == 1 {
        value = substr($0, length(name) + 2)
        if (value ~ /^[[:space:]]*(""|\047\047)?[[:space:]]*$/) exit 1
        print
        count++
      }
      END { if (count != 1) exit 1 }
    ' "$OPAL/dev-secrets.env" >> "$temp/$output.env"; then
      echo "Expected one nonempty $key in local development configuration" >&2
      exit 1
    fi
  done
}

select_fields server OPAL_AUTH_PRIVATE_KEY OPAL_AUTH_PUBLIC_KEY OPAL_AUTH_MASTER_TOKEN \
  OPAL_POLICY_REPO_WEBHOOK_SECRET OPAL_POLICY_REPO_POLLING_INTERVAL
select_fields client OPAL_AUTH_PUBLIC_KEY OPAL_AUTH_MASTER_TOKEN
select_fields publisher OPAL_AUTH_MASTER_TOKEN CHEX_ADMIN_SECRET
select_fields gateway CHEX_ADMIN_SECRET
mv "$temp"/*.env "$OPAL/runtime/"
