# Healthcare Data Exchange

Anna’s study roster has a record ID, but the coordinator still needs her birth date to check an age requirement. As the exchange’s data steward, you decide what the team can receive. Releasing extra fields exposes Anna’s information. Holding an authorized packet sends both teams back to the same row.

In the synthetic case, the desk checks the requester, purpose and consent, then compares the steward’s proposed field list with the fields the rule allows. Try sending the requested fields, preparing identifiers only, or holding the request. The receiver’s view shows what the study team could do with your decision. The team still determines eligibility. [Open the disclosure desk](https://safetymp.github.io/Healthcare-Data-Exchange/) · [Inspect the packet calculation](web/src/components/clinical/case-evidence.tsx)

**After a withdrawal.** A blocked new read does not explain what recipients did with earlier copies. [Review the recipient replies](https://safetymp.github.io/Healthcare-Data-Exchange/#recipient-followup), choose the steward’s next action and download a synthetic handoff. [Workflow and public comparison](docs/RECIPIENT-FOLLOWUP.md).

**For exchange operators.** When Anna withdraws research permission, the privacy officer asks whether a particular gateway will deny the next matching request. Inspect the withdrawal, the published rule and two possible receiver records. [Open the operator case](https://safetymp.github.io/Healthcare-Data-Exchange/#operator) · [Operator technical guide](https://safetymp.github.io/Healthcare-Data-Exchange/#operator-guide)

[![Pages checks and deployment](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/pages.yml/badge.svg)](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/pages.yml)
[![Reference backend checks](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/portfolio-verify.yml/badge.svg)](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/portfolio-verify.yml)
[![CodeQL](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/codeql.yml/badge.svg)](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/codeql.yml)

[![Anna’s research access request and its consent decision at the privacy desk](docs/assets/research-request-desktop.jpg)](https://safetymp.github.io/Healthcare-Data-Exchange/)

The public demo works without an account or backend setup. All patients and
outcomes are synthetic. It is an educational and product-design reference, not a
clinical record system, a production health information exchange, or compliance
certification.

## Try the privacy desk case

Choose **Inspect this request’s field evidence** to carry the patient, requester, purpose and selected consent into the compact implementation guide. Compare the opposite consent without changing the patient’s tab preference, trim an authorized field preview, and inspect what a receiving gateway has yet to show. The stage and trial have shareable links. [Technical example](https://safetymp.github.io/Healthcare-Data-Exchange/#technical/research/withheld/fields/selected) · [Operations guide](docs/exchange-operations.md)

Before funding a rollout, the exchange director can compare the desk with a manual review or a checklist. Give both teams the same requests, including withdrawals. Have the steward score excess fields released and authorized requests held, then compare review minutes and escalations. The pilot worksheet uses illustrative inputs so the team can test what would justify the extra work. [Explore the pilot worksheet](https://safetymp.github.io/Healthcare-Data-Exchange/#pilot-costs)

The audience comes from two operating perspectives. Maryland’s CRISP exchange describes the route from a research team’s request through governance review. AHRQ guides exchange evaluation teams to identify stakeholders and feasible measures before judging value. The demo assigns those decisions to a fictional steward and operations director. [CRISP research access](https://www.crisphealth.org/research/) · [AHRQ exchange evaluation guide](https://digital.ahrq.gov/health-information-exchange-hie-evaluation-toolkit)

## Choose your starting point

| You want to… | Start here |
|---|---|
| Understand consent and access decisions | [Research consent case](https://safetymp.github.io/Healthcare-Data-Exchange/) |
| Review the experience or suggest improvements | [Product scope](docs/product-mandate.md), [independent experience review](docs/live-experience-review.md) |
| Run or change the frontend | [Web workspace guide](web/README.md) |
| Investigate FHIR, policy enforcement, or consent distribution | [Reference backend setup](#run-the-reference-backend), [architecture](docs/architecture/overview.md) |
| Contribute with a coding agent | [Contributing](CONTRIBUTING.md), then [AGENTS.md](AGENTS.md) |

## Trace the disclosure decision in code

1. **Reconstruct the steward’s packet.** The browser evaluates a synthetic patient, requester, purpose and consent choice. The field manifest then checks whether every proposed field is available for the selected plan. Holding the request stages zero fields. The case never transmits the packet. [Browser access model](web/src/lib/demo.ts) · [Packet projection and guide](web/src/components/clinical/case-evidence.tsx) · [Steward decision tests](web/tests/e2e/demo.spec.ts)
2. **Follow a connected patient read.** The Go gateway resolves the caller, asks Open Policy Agent (OPA) for a decision, and on an allowed read fetches the patient from the routed FHIR store. It filters the response to the fields specified by the policy and records the result. The study team still assesses eligibility. [Gateway read handler](services/gateway/internal/handlers/handlers.go) · [Canonical access rule](policy/authz.rego) · [Policy tests](policy/authz_test.rego)
3. **Trace a withdrawal at the receiver.** In the separate operator case the patient and request stay fixed while the available gateway observation changes. Its guide follows the published rule, the consent service’s separate OPAL data update and the result observed at one gateway. The two receiver files are fictional. The local Compose probe compares installed OPA rule bytes and the exact consent mutation revision, then checks the gateway’s consent-specific denial and later successful read. [Operator evidence model](web/src/components/clinical/operator-model.ts) · [Consent update publisher](services/consent-service/chex_consent/opal_publish.py) · [Running gateway probe](scripts/demo.sh)

### Check the browser’s packet projection

Lean defines the requested fields and identifier plan consumed by the desk. It proves that every field in a projected packet belongs to the supplied allowance and that the proposed list is either released intact or held in full. Both the preset desk and the editable staging preview call the same TypeScript projection. With Elan and Node 22 installed, run `cd web && node --experimental-strip-types formal/check-packets.mjs`. The Pages gate compares the committed plan data with Lean’s output and checks the browser function on every pair of field subsets in the current plans (1,024 cases). To regenerate the plan data, run `lean --run formal/Packet.lean > src/lib/packet-plans.json` from `web/`. These checks cover local field staging given an allowance. Live OPA authorization, the origin of the allowance and actual delivery require their own evidence. [Lean projection](web/formal/Packet.lean) · [Browser projection](web/src/lib/packet-projection.ts)

### Verify which patient fields leave the reference gateway

The Go patient-read handler accepts a policy allowance with an explicit field manifest. A denied decision returns 403. An allowed decision that lacks a manifest or names zero fields returns a policy error before the gateway fetches the resource. For an accepted manifest, the patient object includes exactly the named top-level fields present in the source, with their original values.

Lean proves the projection membership rule for arbitrary lists and proves that denial and an empty manifest stop release. With Elan installed, `./scripts/verify.sh` compares the real Go policy decoder and HTTP handler against 68 model-generated cases using synthetic policy and FHIR peers. The check covers the patient object inside the gateway response. A permitted structured field carries its entire value. Provenance of the policy decision, current OPAL consent, nested-field rules and transport outside the handler require separate evidence. [Lean disclosure contract](services/gateway/formal/Disclosure.lean) · [Gateway conformance test](services/gateway/internal/handlers/disclosure_test.go)

After a successful FHIR read, the client checks that the returned resource is a Patient whose ID exactly matches the subject authorized by the gateway. Both cell responses and local samples pass through the generated rule before projection. This checks the resource's stated identity. The upstream system remains responsible for the correctness of its contents. [Identity rule](services/gateway/formal/PatientIdentity.lean)

The same gate checks how the canonical OPA rule chooses that manifest. Lean proves that release requires the selected subject's explicit purpose grant, an accepted exchange-purpose code, and an eligible residency route or derivative exception. It also proves the exception cannot return the full patient manifest. The gate evaluates the real Rego policy across 450 synthetic combinations, including unrelated grants, missing records, malformed consent values and both sides of a cross-bloc exception. This checks the consent data presented to OPA. Delivery of a withdrawal to a running receiver requires separate evidence. [Consent model](scripts/formal/Consent.lean) · [OPA comparison](scripts/check-opa-consent.sh)


## Two execution modes

| | Browser demo on GitHub Pages | Local reference backend |
|---|---|---|
| Purpose | Explore the experience and synthetic access scenarios | Exercise service integration and policy enforcement |
| Data and state | Anna’s record from the four-patient fixture set; tab-local consent and activity | Synthetic FHIR R4 patients in EU and US HAPI stores; local consent service |
| Decisions | Simplified browser fixture rules | Go gateway, verified demo credentials, OPA policy and OPAL consent distribution |
| Setup | Open a URL | Docker Compose plus the local frontend |
| Evidence | Frontend interactions, accessibility checks, static route behavior | Hermetic service tests and separate Compose scenarios |

The browser demo makes no gateway API requests and does not run OPA, OPAL, HAPI,
or a clinical AI model. Its outcomes do not establish live policy enforcement,
actual data residency, clinical validity, or legal compliance. The reference
backend uses development credentials and service stubs; it is also not a
production deployment. Neither mode accepts real protected health information.

## Run the browser demo locally

Requires Node.js **22** and npm **10.9.2–10.x**, as declared in
[web/package.json](web/package.json).

```bash
git clone https://github.com/SafetyMP/Healthcare-Data-Exchange.git
cd Healthcare-Data-Exchange/web
npm ci
npm run build:demo
npm run preview:demo
```

Open `http://127.0.0.1:3100/Healthcare-Data-Exchange/`.
For development, mode settings, tests, and publishing, see [web/README.md](web/README.md).

## Run the reference backend

From the repository root, with Docker Compose available:

```bash
./scripts/run-dev.sh
./scripts/demo.sh
./scripts/adversarial.sh
```

The startup script builds the services, creates gitignored development secrets on
first run, and waits for service health. HAPI startup can take several minutes.
Use `run-dev.sh` after upgrading an existing checkout. It refreshes the
per-service environment files without rotating your local credentials.
The gateway writes only to `data/keys` and `data/audit` as the invoking user.
If an older container created root-owned files there, restore ownership to your
development user before starting the stack. Preserve existing keys and audit data.
Startup preserves erasure markers. The demo and adversarial scripts reset them
when replaying their synthetic scenarios.
Published ports listen on IPv4 loopback. The isolated PostgreSQL networks
retain development credentials for compatibility with existing volumes.
The cooperative demo exercises synthetic reads and consent changes; the adversarial
script checks authorization and residency denial paths. See
[backend architecture and data flows](docs/architecture/overview.md) for the service boundaries.

In another terminal, start the gateway-backed frontend with the browser-demo
switch unset:

```bash
cd web
npm ci
npm run dev
# http://localhost:3100
```

Stop the local stack when finished:

```bash
./scripts/teardown-dev.sh
```

Default teardown retains data volumes. Never commit generated secrets or use real
patient data. The [security policy](SECURITY.md) describes reporting and boundaries.

## Verification and evidence

| Check | Command | What it covers |
|---|---|---|
| Browser demo | `cd web && npm run verify:demo` | Adapter and metadata tests, TypeScript, static export checks, browser journeys and automated accessibility |
| Gateway frontend | `cd web && npm run verify` | TypeScript, server-mode build and frontend smoke/accessibility checks |
| Reference services | `./scripts/verify.sh` | Repository contracts, OPA tests, Go vet/tests and Python lint/tests; no Compose |
| Running stack | `./scripts/demo.sh` and `./scripts/adversarial.sh` | Cooperative and adversarial service scenarios; requires Compose |

Install Chromium for frontend tests with `cd web && npx playwright install chromium`.
The hermetic backend gate requires Go **1.26.12+**, Python **3.12+**, PyYAML,
`curl`, and Elan for the pinned Lean toolchain. Its first run may download
pinned OPA and install local Python environments.
The [contribution guide](CONTRIBUTING.md) documents environment details and checks.

[GitHub Actions](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions) records
remote check results. A passing frontend or hermetic test is not proof of a live
exchange. [Review records](docs/README.md#design-and-verification-records) describe
expert inspection and synthetic regression testing; improved customer engagement
has not been measured.

## Repository map

| Path | Responsibility |
|---|---|
| [`web/`](web/) | Next.js 16 / React / TypeScript workspace; browser demo and gateway mode |
| [`fhir/samples/`](fhir/samples/) | Synthetic FHIR Patient fixtures |
| [`services/`](services/) | Go gateway and Python consent, identity, and AI-governance references |
| [`policy/`](policy/) and [`config/`](config/) | Canonical OPA rules and demo routing/identity configuration |
| [`deploy/`](deploy/) | Local Compose stack |
| [`docs/`](docs/) | Current product scope, architecture, design records, and historical context |

Policy changes belong in this repository. The separate
[healthcare-policy](https://github.com/SafetyMP/healthcare-policy) repository is a
mirror, maintained by the existing sync workflow; see
[ADR 0007](docs/adr/0007-opal-policy-mirror.md). Frontend changes do not require
policy publication.

## Contribute and reuse

Read [CONTRIBUTING.md](CONTRIBUTING.md) for development and review, [SUPPORT.md](SUPPORT.md)
for questions, and [SECURITY.md](SECURITY.md) for private vulnerability reporting.
The [roadmap](docs/roadmap.md), [changelog](CHANGELOG.md), and [governance](GOVERNANCE.md)
explain direction, history, and decisions. Citation metadata is in [CITATION.cff](CITATION.cff).

Licensed under **Apache License 2.0**. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
