# Healthcare Data Exchange

A Go gateway for purpose-specific access to synthetic FHIR R4 patient records.
It verifies the caller, checks consent and regional rules with Open Policy Agent
(OPA), then filters the response from the EU or US HAPI FHIR store. A separate
Python service publishes consent changes through OPAL.

[Try the workflows](#try-the-technical-workflows) · [Code map](#developer-guide) · [Run services](#run-the-reference-backend) · [Run the UI](#run-the-browser-demo-locally) · [Test](#verification-and-evidence)

## Business demos

Two browser simulations use fictional records and timings. Neither contacts the
gateway or sends patient data. Each decision can be completed without opening
**Technical**, which shows developers the simulation logic and its tests.

- **[Will Anna make the noon review?](https://safetymp.github.io/Healthcare-Data-Exchange/)** Compare a blanket hold, a checklist and software review. Can the study confirm Anna’s age in time while two other requests stay restricted?
- **[Did the change reach every team?](https://safetymp.github.io/Healthcare-Data-Exchange/#operator)** Check which offices adopted a shared rule. Then decide what to tell Anna when an earlier release and a later refusal appear after she withdraws permission.

[Case walkthroughs and pilot design](docs/operations/exchange-operations.md) · [SafetyMP on sharing](https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/exchange.md) · [SafetyMP on withdrawal](https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/policy.md)

## Developer guide

Start at the [gateway routes](services/gateway/cmd/gateway/main.go) for an
HTTP request or the [web adapter](web/src/lib/api.ts) for a user action.
The [Compose stack](deploy/docker-compose.yml) runs the gateway, three Python
services, two HAPI FHIR stores with PostgreSQL, OPA and OPAL. The [Next.js build](web/next.config.ts)
selects either a gateway proxy or a browser-only export.

### Try the Technical workflows

Open **Technical** in either [business demo](#business-demos). These exercises
use separate in-memory data. **Back to my decision** discards the exercise
and preserves the business case. Neither needs a credential or a backend.

1. **[Exchange](https://safetymp.github.io/Healthcare-Data-Exchange/)** · Choose **Resolve identity** with the EU preferred ID. Leave the EU visiting team and Research selected. **Read record** returns 403. Choose **Grant consent**, then **Repeat read**. Compare the five returned keys and the activity history. Revoke and repeat to see the refusal again.
2. **Change the caller** · With a research grant, the US home team still gets 403 for that EU record. Try the US clinician with Derivative. Only `id` and `resourceType` return. **Try oversight stub** records a pending review. The [exercise](web/src/components/clinical/access-practice.tsx) shares the [task operations](web/src/lib/demo.ts) and keeps up to 30 events separate from the tab history.
3. **[Policy mirror](https://safetymp.github.io/Healthcare-Data-Exchange/#operator)** · In **Bundle variant**, add an empty rule file. SHA-256 still matches, but the file inventory blocks replay. Also try a second manifest root, short revision and changed bytes. Restore the pinned publication. For the EU to US route, enable the exception. The derivative response now contains two fields. Change the purpose to Research or revoke the grant to see why the request fails.
4. **Inspect the evidence** · The [mirror exercise](web/src/components/clinical/policy-practice.tsx) hashes local bytes using Web Crypto and replays 450 recorded decisions. It cannot validate Git ancestry or prove receiver activation. The request and observation comparisons below it follow your case selections. **Browse** opens the [implementation and test guide](web/src/components/clinical/feature-guide.ts) for 12 exchange areas or 7 mirror areas. [Workflow tests](web/tests/e2e/practice.spec.ts) check isolation and return.

<details>
<summary>Implementation map for patient reads, changes and web tasks</summary>

### Follow a patient read

| Stage | Implementation | Check |
| --- | --- | --- |
| Resolve a subject or preferred identifier | [Identity service](services/identity-broker/chex_identity/main.py) supports lookup and in-memory registration. The [Go broker](services/gateway/internal/broker/broker.go) tries configured routing when remote resolution fails. | [Registration](services/identity-broker/tests/test_identity.py) · [Fallback](services/gateway/internal/broker/broker_test.go) |
| Establish the caller | [Credential stubs](services/gateway/internal/principal/broker.go) and [request context](services/gateway/internal/requester/requester.go) derive jurisdiction and purpose inputs independently of the patient’s [home cell](config/routing.yaml). | [Principal](services/gateway/internal/principal/broker_test.go) · [Requester](services/gateway/internal/requester/requester_test.go) |
| Decide access | [GetPatient](services/gateway/internal/handlers/handlers.go) asks [OPA](services/gateway/internal/pep/opa.go) to check the subject’s grant, exchange-purpose code and regional rules. A permitted cross-region derivative read gets only `id` and `resourceType`. | [Rego cases](policy/authz_test.rego) · [Lean comparison](scripts/check-opa-consent.sh) |
| Return fields | The [FHIR client](services/gateway/internal/fhir/client.go) validates the patient ID and resource type, then projects top-level fields. Failed configured reads cannot silently return [local samples](fhir/samples/). The gateway also exposes health and [US capability metadata](fhir/capability/us-cell.json). | [Client tests](services/gateway/internal/fhir/client_test.go) · [Disclosure conformance](services/gateway/internal/handlers/disclosure_test.go) |
| Record activity | The [audit sink](services/gateway/internal/audit/sink.go) writes JSON Lines. The [key store](services/gateway/internal/crypto/keystore.go) provides tenant-scoped pseudonyms and encryption. A tenant erasure marker blocks later reads but cannot recall external copies. | [Key tests](services/gateway/internal/crypto/keystore_test.go) · [Gateway behavior](services/gateway/internal/handlers/handlers_test.go) |

### Follow a change

| Path | Implementation | Check |
| --- | --- | --- |
| Patient consent | The [admin endpoint](services/gateway/internal/handlers/handlers.go) forwards grants and revocations to the [consent service](services/consent-service/chex_consent/main.py). Each write gets a revision. [OPAL publication](services/consent-service/chex_consent/opal_publish.py) and [receiver observation](scripts/observe_receiver.py) are separate steps. | [Mutations](services/consent-service/tests/test_consent.py) · [Publisher](services/consent-service/tests/test_opal_publish.py) · [Receiver](scripts/test_receiver_observation.py) |
| Policy distribution | This repository owns [Rego](policy/authz.rego). The [sync tool](scripts/sync-policy-repo.sh) can push deployment files to [healthcare-policy](https://github.com/SafetyMP/healthcare-policy). Compare the named files and contents using the [cross-repository check](scripts/check-portfolio-cross-repo.sh). A matching publication cannot confirm receiver activation. | [Bundle tests](scripts/test_policy_publication.py) · [Mirror tests](https://github.com/SafetyMP/healthcare-policy/blob/main/scripts/test-canonical-publication.sh) |
| AI oversight | The [governance stub](services/ai-governance/chex_ai_governance/main.py) registers models and records fixed-output decisions in memory. Approval and rejection are service endpoints. The [UI](web/src/app/ai-triage/page.tsx) stops at pending review. No clinical inference runs. | [Pending and approved states](services/ai-governance/tests/test_main.py) |

### Explore the web application

For a separate multi-page session, append `identity/`, `patients/`, `consent/`
or `activity/` to the [local demo URL](#run-the-browser-demo-locally).
Resolve `urn:ehds:patient:eu-001`, select Anna, and repeat the same team and
purpose before and after the consent update. Check the history in Activity.
These routes share the tab’s simulated consent and activity. The `ai-triage/`
route demonstrates a fixed response awaiting human review.

| Surface | Entry points | Check |
| --- | --- | --- |
| Decisions and funding | [Timing and disclosure](web/src/components/clinical/decision-room.tsx) · [Pilot costs](web/src/components/clinical/decision-pilots.tsx) · [Technical explorer](web/src/components/clinical/feature-explorer.tsx) | [Decision tests](web/tests/e2e/decision-room.spec.ts) · [Inline journeys](web/tests/e2e/inline.spec.ts) |
| Rule rollout and earlier copies | [Office checks](web/src/components/clinical/operator-timeline.tsx) · [Access history](web/src/components/clinical/operator-model.ts) · [Recipient follow-up](web/src/lib/recipient-followup.ts) · [Shift briefing](web/src/components/clinical/shift-handoff.ts) | [Access tests](web/tests/unit/operator.test.mjs) · [Copies](web/tests/unit/recipient-followup.test.mjs) · [Shift](web/tests/unit/shift-handoff.test.mjs) |
| Task workspace | [Identity](web/src/app/identity/page.tsx) · [Patient access](web/src/app/patients/page.tsx) · [Consent](web/src/app/consent/page.tsx) · [Tab activity](web/src/app/activity/page.tsx) · [Guided checks](web/src/lib/walkthrough.ts) | [Adapter](web/tests/unit/api.test.mjs) · [Walkthrough](web/tests/e2e/walkthrough.spec.ts) |

See [architecture](docs/architecture/overview.md), [data flows](docs/architecture/data-flows.md)
and [disclosure contracts](docs/architecture/disclosure.md) for the boundaries of these checks.

</details>

## Run the reference backend

Use Docker Compose and synthetic data only. From the repository root, start
the stack, exercise a read and withdrawal, then stop the services.

```bash
./scripts/run-dev.sh
./scripts/demo.sh
./scripts/adversarial.sh
./scripts/teardown-dev.sh
```

Use a disposable development stack. The [demo scenario](scripts/demo.sh)
loads fixtures, changes consent, approves a simulated review and destroys
the demo tenant’s key material. A subsequent EU read should return HTTP 410.
The [negative scenarios](scripts/adversarial.sh) reset synthetic erasure
markers and check refusals. Teardown retains data volumes.

<details>
<summary>Trace the service calls and expected outcomes</summary>

- **Lookup** · The identity broker accepts `POST /v1/identifiers` for an in-memory registration. The gateway’s `GET /v1/identity/resolve` accepts an identifier or subject. The demo registers the second EU ID and uses `GET /v1/patients/_` with `identifier` and `purpose` to read by identifier.
- **Access** · `GET /v1/patients/{subject}?purpose=research` requires the caller’s credential. Compare a missing credential (401) with denied consent or residency (403). The caller and purpose determine which [exchange code](services/gateway/internal/requester/requester.go) reaches OPA.
- **Consent** · The gateway’s `POST /v1/admin/consent` requires admin authorization and the subject, action and purpose. The script revokes and grants research for `patient-eu-002`. The [probe](scripts/observe_receiver.py) compares policy bytes, consent revision and value, and the next read at one receiver. The write receipt alone cannot prove enforcement elsewhere.
- **Oversight** · `POST /v1/ai/triage` returns a pending decision. The governance service exposes model registration and lookup at `/v1/models` and `/v1/models/{model_id}`. Only its own `/v1/decisions/{decision_id}/approve` and `/reject` handlers complete review. The score is fixed at 0.72.
- **Erasure** · The script calls the privileged `POST /v1/admin/erasure/tenant` endpoint. This blocks subsequent reads for that tenant. It does not remove records from the source hospital or remote copies.

</details>

### Try the connected workspace

1. Run `./scripts/run-dev.sh` again if you stopped the stack. Keep it running. To open the [gateway workspace](web/src/components/clinical/gateway-reference.tsx), open a second terminal and run `npm ci` and `npm run dev` from `web/` with `NEXT_PUBLIC_DEMO_MODE` unset. The [web proxy](web/next.config.ts) reads `CHEX_GATEWAY_URL` and defaults to `http://127.0.0.1:8081`.
2. Open `http://localhost:3100/` on your machine and check gateway health and US FHIR metadata. Neither check establishes downstream availability. Resolve a synthetic identity, then open [patient access](web/src/app/patients/page.tsx). Select **Requesting team** to use the corresponding fixture credential. Record the patient, team, purpose and returned fields.
3. For an authorized local consent change, the [consent form](web/src/app/consent/page.tsx) expects the value of `CHEX_ADMIN_SECRET` from the local `deploy/opal/dev-secrets.env` in **Administrator token**. The [client](web/src/lib/api.ts) adds the bearer prefix. Keep this value private and use it only with your own local stack.
4. Repeat the read with the same patient, purpose and team. Compare the returned fields. **Activity** has no live feed. The stack operator can inspect the local gateway audit file at `data/audit/eu.jsonl`. A successful consent write alone cannot confirm what a receiver enforced. Stop the stack from the repository root with `./scripts/teardown-dev.sh`.

The US capability statement is a draft. The Patient subset has working examples,
while Consent and Observation have partial coverage. Tenant erasure and audit
review remain outside this UI. See [local setup](docs/operations/backend.md)
and [workspace tests](web/tests/e2e/smoke.spec.ts). This reference stack has
no clinical or compliance certification.

## Run the browser demo locally

Use Node 22 and npm 10.9.2–10.x.

```bash
cd web
npm ci
npm run build:demo
npm run preview:demo
```

Open `http://127.0.0.1:3100/Healthcare-Data-Exchange/`. See [web development](web/README.md) for live editing.

## Verification and evidence

- **Services** · From the root, run `./scripts/verify.sh` for the [policy tests](policy/authz_test.rego), [gateway disclosure tests](services/gateway/internal/handlers/disclosure_test.go) and Python checks. [Prerequisites](docs/operations/backend.md#verification-and-evidence) include Go 1.26.12+, Python 3.12+, PyYAML, curl and Elan. The first run may download OPA and install Python packages.
- **Publication** · Run `python3 scripts/test_policy_publication.py`. Set `CHEX_PORTFOLIO_MIRROR_PATH` to a trusted mirror checkout before running `./scripts/check-portfolio-cross-repo.sh`. Without it the check skips. Avoid running the sync tool for verification.
- **Replay** · After service verification, run `node web/scripts/check-policy-replay.mjs` from the root. The [generator](web/scripts/check-policy-replay.mjs) compares OPA decisions with [Lean cases](scripts/formal/Consent.lean) and checks the snapshot against the published stamp. Use `--write` only after reviewing a new publication. [Unit tests](web/tests/unit/replay.test.mjs) check for drift.
- **Mirror CLI** · In the [mirror checkout](https://github.com/SafetyMP/healthcare-policy), use `./scripts/verify.sh --compare ../Healthcare-Data-Exchange` with full trusted exchange history. Replace `--compare` with `--test-publication` for rejection fixtures. These commands check the publication separately from the consent service.
- **Browser** · From `web/`, run `npx playwright install chromium` once, then `npm run verify:demo` for unit tests, type checking, static export and [browser journeys](web/tests/e2e/inline.spec.ts).
- **Gateway UI** · Run `npm run verify` from `web/` for a server build and smoke checks. To exercise the actual stack, run the Compose scenarios above.
- **Browser models** · From `web/`, run `node --experimental-strip-types formal/check-packets.mjs` and `lean -DwarningAsError=true --run formal/RecipientFollowup.lean`. The [Pages workflow](.github/workflows/pages.yml) checks field projections and generated recipient rules.

[Documentation](docs/README.md) · [Contribute](.github/CONTRIBUTING.md) · [Support](.github/SUPPORT.md) · [Security](.github/SECURITY.md) · [Apache 2.0](LICENSE) · [Notice](NOTICE)
