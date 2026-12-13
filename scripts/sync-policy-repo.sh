#!/usr/bin/env bash
# Mirror policy/*.rego to the OPAL-tracked policy repo (ADR 0007).
# Canonical, unit-tested source is policy/ in this repo; OPAL tracks the mirror.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
POLICY_REPO_URL="${CHEX_POLICY_REPO_URL:-https://github.com/SafetyMP/healthcare-policy}"
if [[ $# -ne 0 && ( $# -ne 2 || "${1:-}" != --prepare || -z "${2:-}" ) ]]; then
  echo "usage: $0 [--prepare NEW_DIRECTORY]" >&2
  exit 2
fi

CANONICAL_COMMIT="$(git -C "$ROOT" rev-parse HEAD)"
CANONICAL_SHORT="$(git -C "$ROOT" rev-parse --short HEAD)"

# shellcheck source=lib/portfolio.sh
source "$ROOT/scripts/lib/portfolio.sh"
BUNDLE_HASH="$(portfolio_rego_bundle_hash "$ROOT/policy")"
COMMIT_HASH="$(portfolio_commit_rego_bundle_hash "$ROOT" "$CANONICAL_COMMIT")"
if [[ "$COMMIT_HASH" != "$BUNDLE_HASH" ]]; then
  echo "sync-policy-repo: HEAD ${CANONICAL_COMMIT} does not contain the policy bundle being published" >&2
  echo "  commit: $COMMIT_HASH" >&2
  echo "  bundle: $BUNDLE_HASH" >&2
  exit 1
fi

prepare_bundle() {
  python3 "$ROOT/scripts/lib/policy_bundle.py" prepare "$ROOT" "$CANONICAL_COMMIT" "$1"
  if [[ "$(portfolio_rego_bundle_hash "$1")" != "$BUNDLE_HASH" ]]; then
    echo "sync-policy-repo: prepared bytes differ from the canonical bundle" >&2
    return 1
  fi
}

write_pointer() {
  local harness="$1/.harness"
  if [[ -L "$harness" || -L "$harness/canonical-pointer" ]]; then
    echo "sync-policy-repo: refusing a symlinked canonical pointer" >&2
    return 1
  fi
  mkdir -p "$harness"
  cat > "$harness/canonical-pointer" <<EOF
# Canonical source prepared by Healthcare-Data-Exchange sync-policy-repo.sh
canonical_repo: https://github.com/SafetyMP/Healthcare-Data-Exchange
canonical_commit: ${CANONICAL_COMMIT}
rego_bundle_hash: ${BUNDLE_HASH}
EOF
}

# A proposed source pointer carries no timestamp or claim of publication.
if [[ $# -eq 2 ]]; then
  mkdir -m 700 -- "$2"
  prepare_bundle "$2"
  write_pointer "$2"
  echo "Unpublished bundle prepared from $CANONICAL_COMMIT ($BUNDLE_HASH)"
  exit 0
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
echo "Cloning $POLICY_REPO_URL ..."
git clone -q "$POLICY_REPO_URL" "$WORK/repo"
prepare_bundle "$WORK/repo"

write_pointer "$WORK/repo"
date -u +"synced_at: %Y-%m-%dT%H:%M:%SZ" >> "$WORK/repo/.harness/canonical-pointer"

cd "$WORK/repo"
if git diff --quiet && git diff --cached --quiet; then
  echo "policy repo already up to date."
else
  git add -A
  git commit -q -m "sync: policy from Healthcare-Data-Exchange@${CANONICAL_SHORT}"
  git push -q origin HEAD
  if curl -fsS "http://localhost:7002/" >/dev/null 2>&1 && [[ -x "$ROOT/scripts/trigger-opal-policy-webhook.sh" ]]; then
    "$ROOT/scripts/trigger-opal-policy-webhook.sh" || true
    echo "OPAL policy webhook triggered."
  else
    echo "policy repo updated; OPAL will pick up changes on webhook or next poll."
  fi
fi

mkdir -p "$ROOT/.harness"
cat > "$ROOT/.harness/policy-sync-stamp" <<EOF
# Updated by sync-policy-repo.sh — used by check-policy-sync.sh
# published_* is the commit that contains the bundle just pushed.
# rego_bundle_hash is the working tree, which matches that commit after sync.
published_commit: ${CANONICAL_COMMIT}
published_bundle_hash: ${BUNDLE_HASH}
rego_bundle_hash: ${BUNDLE_HASH}
synced_at: $(date -u +"%Y-%m-%dT%H:%M:%SZ")
mirror_url: ${POLICY_REPO_URL}
EOF

echo "policy-sync-stamp written (.harness/policy-sync-stamp)"
