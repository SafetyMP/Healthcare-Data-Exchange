# Healthcare Data Exchange

A Go gateway for purpose-specific access to synthetic FHIR R4 patient records.
It verifies the caller, checks consent and regional rules with Open Policy Agent
(OPA), then filters the response from the EU or US HAPI FHIR store. A separate
Python service publishes consent changes through OPAL.

## Business demos

Two browser simulations use fictional records and timings. Neither contacts the
gateway or sends patient data. Each decision can be completed without opening
**Technical**, which shows developers the simulation logic and its tests.

- **[Will Anna make the noon review?](https://safetymp.github.io/Healthcare-Data-Exchange/)** Compare a blanket hold, a checklist and software review. Can the study confirm Anna’s age in time while two other requests stay restricted?
- **[Did the change reach every team?](https://safetymp.github.io/Healthcare-Data-Exchange/#operator)** Check which offices adopted a shared rule. Then decide what to tell Anna when an earlier release and a later refusal appear after she withdraws permission.

[Case walkthroughs and pilot design](docs/operations/exchange-operations.md) · [SafetyMP on sharing](https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/exchange.md) · [SafetyMP on withdrawal](https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/policy.md)

## Developer guide

| Start here | Follow the code |
| --- | --- |
| Patient read | [Gateway routes](services/gateway/cmd/gateway/main.go) → [GetPatient](services/gateway/internal/handlers/handlers.go) → [OPA rule](policy/authz.rego) → [FHIR client](services/gateway/internal/fhir/client.go) |
| Consent update | [Consent service](services/consent-service/chex_consent/main.py) → [OPAL publisher](services/consent-service/chex_consent/opal_publish.py) → [receiver check](scripts/observe_receiver.py) |
| Browser simulation | [Request and response trials](web/src/components/clinical/decision-checks.tsx) use [local fixtures](web/src/lib/demo.ts), [field projection](web/src/lib/packet-projection.ts) and [access history](web/src/components/clinical/operator-model.ts). |

This repository owns the [canonical rules](policy/). The
[healthcare-policy mirror](https://github.com/SafetyMP/healthcare-policy)
publishes a copy. A matching rule version alone cannot establish whether a
receiver applied a consent change. See the [architecture](docs/architecture/overview.md),
[data flows](docs/architecture/data-flows.md) and [disclosure checks](docs/architecture/disclosure.md).

## Run the reference backend

Use Docker Compose and synthetic data only. From the repository root, start
the stack, exercise a read and withdrawal, then stop the services.

```bash
./scripts/run-dev.sh
./scripts/demo.sh
./scripts/teardown-dev.sh
```

The probe resets synthetic erasure markers. Teardown retains data volumes.
See [local setup](docs/operations/backend.md) for the gateway-backed UI and
additional checks. This reference stack has no clinical or compliance certification.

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

- **Services** · From the root, run `./scripts/verify.sh` for the [policy tests](policy/authz_test.rego), [gateway disclosure tests](services/gateway/internal/handlers/disclosure_test.go) and Python checks. [Prerequisites](docs/operations/backend.md#verification-and-evidence) include Go, Python and Lean.
- **Browser** · From `web/`, run `npx playwright install chromium` once, then `npm run verify:demo` for unit tests, type checking, static export and [browser journeys](web/tests/e2e/inline.spec.ts).

[Documentation](docs/README.md) · [Contribute](.github/CONTRIBUTING.md) · [Support](.github/SUPPORT.md) · [Security](.github/SECURITY.md) · [Apache 2.0](LICENSE) · [Notice](NOTICE)
