"""Cloud Healthcare Exchange — consent service (ADR 0008).

Holds dynamic consent state and serves it to OPAL as an external data source at
`GET /policy-data`. On every change the service asks the OPAL server to publish a
data update so each OPAL client re-fetches and the OPA PDP reflects the new
consent immediately — no policy redeploy, no gateway restart.

Consent is control-plane data only (subject pseudonym + boolean flags); no PHI.
"""

from __future__ import annotations

import hmac
import logging
import os
from datetime import UTC, datetime
from threading import Lock
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from chex_consent.opal_publish import publish_data_update

logger = logging.getLogger("chex.consent")
_bearer = HTTPBearer(auto_error=False)


def _admin_secret() -> str:
    return os.environ.get("CHEX_ADMIN_SECRET", "").strip()


def require_consent_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> None:
    secret = _admin_secret()
    if not secret:
        raise HTTPException(status_code=503, detail="admin authentication not configured")
    token = credentials.credentials if credentials else ""
    if not hmac.compare_digest(token, secret):
        raise HTTPException(status_code=401, detail="admin authentication required")


app = FastAPI(title="Cloud Healthcare Exchange Consent Service", version="0.1.0")


@app.on_event("startup")
def _require_admin_secret_on_startup() -> None:
    if not _admin_secret():
        raise RuntimeError("CHEX_ADMIN_SECRET must be set for consent admin endpoints")


# Purposes that are consent-gated in policy (chex.authz reads data.consent[subject][purpose]).
CONSENT_PURPOSES = ("research", "treatment", "derivative")

# Seed matches the demo subjects. Research starts revoked for *-001 so that
# read is 403; treatment and derivative start granted so those reads can pass OPA.
_SEED: dict[str, dict[str, bool]] = {
    "patient-eu-001": {"research": False, "treatment": True, "derivative": True},
    "patient-eu-002": {"research": True, "treatment": True, "derivative": True},
    "patient-us-001": {"research": False, "treatment": True, "derivative": True},
    "patient-us-002": {"research": True, "treatment": True, "derivative": True},
}

_consent: dict[str, dict[str, bool]] = {s: dict(flags) for s, flags in _SEED.items()}
_revisions: dict[str, dict[str, str]] = {}
_state_lock = Lock()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "consent"}


@app.get("/policy-data")
def policy_data(include_revisions: bool = False) -> dict[str, dict[str, bool | dict[str, str]]]:
    """Legacy callers get flags. OPAL requests flags and per-purpose mutation IDs together."""
    with _state_lock:
        snapshot: dict[str, dict[str, bool | dict[str, str]]] = {
            subject: dict(flags) for subject, flags in _consent.items()
        }
        if include_revisions:
            for subject, revisions in _revisions.items():
                snapshot[subject]["_revisions"] = dict(revisions)
        return snapshot


@app.get("/v1/consent/{subject}")
def get_consent(subject: str) -> dict[str, object]:
    with _state_lock:
        flags = _consent.get(subject)
        if flags is None:
            raise HTTPException(status_code=404, detail="no consent record")
        return {"subject": subject, "consent": dict(flags)}


@app.post("/v1/consent/{subject}/{action}")
def set_consent(
    subject: str,
    action: str,
    purpose: str = "research",
    _: None = Depends(require_consent_admin),
) -> dict[str, object]:
    if action not in ("grant", "revoke"):
        raise HTTPException(status_code=400, detail="action must be grant or revoke")
    if purpose not in CONSENT_PURPOSES:
        raise HTTPException(status_code=400, detail=f"purpose must be one of {CONSENT_PURPOSES}")

    revision = str(uuid4())
    with _state_lock:
        flags = _consent.setdefault(subject, {})
        flags[purpose] = action == "grant"
        _revisions.setdefault(subject, {})[purpose] = revision
        receipt_flags = dict(flags)
        recorded_at = datetime.now(UTC).isoformat()
    published = publish_data_update(reason=f"consent.{action}:{subject}:{purpose}")

    return {
        "subject": subject,
        "purpose": purpose,
        "action": action,
        "consent": receipt_flags,
        "revision": revision,
        "opal_published": published,
        "at": recorded_at,
    }
