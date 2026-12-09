"""Check one synthetic Compose receiver after a consent mutation, using actual HTTP observations."""

import hashlib
import json
import os
import sys
import time
from contextlib import closing
from datetime import datetime, timezone
from http.client import HTTPConnection, HTTPException
from pathlib import Path

from receiver_rules import REQUIRED

ROOT = Path(__file__).resolve().parents[1]
SUBJECT = "patient-eu-002"
PURPOSE = "research"
REQUESTER = "eu-home"


def get_json(port: int, path: str, headers: dict[str, str] | None = None) -> tuple[int, object]:
    # The evidence must come directly from the local service named in the receipt.
    with closing(HTTPConnection("localhost", port, timeout=3)) as connection:
        connection.request("GET", path, headers=headers or {})
        with connection.getresponse() as response:
            return response.status, json.load(response)


def object_or_empty(value):
    return value if isinstance(value, dict) else {}


def check(action, receipt, policy, consent, read, expected_policy):
    expected_bit = action == "grant"
    source = object_or_empty(receipt)
    module = object_or_empty(object_or_empty(policy[1]).get("result"))
    row = object_or_empty(object_or_empty(consent[1]).get("result"))
    body = object_or_empty(read[1])
    revision = source.get("revision")
    raw = module.get("raw")
    observed_revision = object_or_empty(row.get("_revisions")).get(PURPOSE)
    facts = {
        "policy_bytes": policy[0] == 200
        and module.get("id") == "authz.rego"
        and isinstance(raw, str)
        and raw.encode() == expected_policy,
        "requested_mutation": source.get("action") == action
        and source.get("subject") == SUBJECT
        and source.get("purpose") == PURPOSE
        and object_or_empty(source.get("consent")).get(PURPOSE) is expected_bit,
        "revision": consent[0] == 200
        and isinstance(revision, str)
        and bool(revision)
        and observed_revision == revision,
        "consent_value": consent[0] == 200 and row.get(PURPOSE) is expected_bit,
        "granted_read": read[0] == 200
        and body.get("subject") == SUBJECT
        and body.get("requester_jurisdiction") == REQUESTER
        and object_or_empty(body.get("patient")).get("id") == SUBJECT,
        "consent_denial": read[0] == 403
        and body.get("error") == "policy_denied"
        and body.get("reason") == "consent_required",
    }
    return [key for key in REQUIRED[action] if not facts[key]]


def main():
    (action,) = sys.argv[1:]
    if action not in REQUIRED:
        raise SystemExit("expected grant or revoke")
    receipt = json.load(sys.stdin)
    expected_policy = (ROOT / "policy/authz.rego").read_bytes()
    headers = {"Authorization": os.environ["CHEX_RECEIVER_PROBE_AUTH"]}
    last = "waiting for the local receiver"
    for _ in range(20):
        try:
            # These are the OPA instance and its gateway in this Compose deployment.
            policy = get_json(8181, "/v1/policies/authz.rego")
            consent = get_json(8181, f"/v1/data/consent/{SUBJECT}")
            read = get_json(8081, f"/v1/patients/{SUBJECT}?purpose={PURPOSE}", headers)
            missing = check(action, receipt, policy, consent, read, expected_policy)
            if not missing:
                print(
                    json.dumps(
                        {
                            "receiver": "compose/opal-client",
                            "gateway": "compose/gateway",
                            "observed_at": datetime.now(timezone.utc).isoformat(),
                            "action": action,
                            "subject": SUBJECT,
                            "purpose": PURPOSE,
                            "requester": REQUESTER,
                            "policy_sha256": hashlib.sha256(
                                policy[1]["result"]["raw"].encode()
                            ).hexdigest(),
                            "consent_revision": consent[1]["result"]["_revisions"][PURPOSE],
                            "gateway_status": read[0],
                            "denial_reason": read[1].get("reason"),
                        }
                    )
                )
                return
            last = ", ".join(missing)
        except (HTTPException, OSError, ValueError) as exc:
            last = type(exc).__name__
        time.sleep(1)
    raise SystemExit(f"Receiver observation incomplete: {last}")


if __name__ == "__main__":
    main()
