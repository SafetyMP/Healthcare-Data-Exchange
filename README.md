# Healthcare Data Exchange

**Can the study team finish screening Anna?** The coordinator has Anna’s
record ID but needs her birth date to check the age requirement. A delay
leaves her roster entry open. Sending the full chart would expose unrelated
details.

You’re the data steward at a health information exchange that handles requests
between organizations. In this fictional case, check the team’s purpose and
Anna’s consent. Choose which fields to prepare or hold the request. Then
[follow up on earlier copies](https://safetymp.github.io/Healthcare-Data-Exchange/#recipient-followup)
after a withdrawal.

**[Open the disclosure desk](https://safetymp.github.io/Healthcare-Data-Exchange/)** ·
[Run locally](#run-the-browser-demo-locally) ·
[Reference backend](#run-the-reference-backend) · [Documentation](docs/README.md)

> **Use fictional data only.** The browser exercise works without an account
> and never sends a packet. Neither the demo nor the local services are a
> clinical record system, production exchange or compliance certification.

[![Pages checks and deployment](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/pages.yml/badge.svg)](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/pages.yml)
[![Reference backend checks](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/portfolio-verify.yml/badge.svg)](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/portfolio-verify.yml)
[![CodeQL](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/codeql.yml/badge.svg)](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions/workflows/codeql.yml)

[![Anna’s research access request and its consent decision at the privacy desk](docs/assets/research-request-desktop.jpg)](https://safetymp.github.io/Healthcare-Data-Exchange/)

## Try the privacy desk case

| Decision | Try it | Read the evidence |
| --- | --- | --- |
| What still needs attention before the roster meeting? | [Brief the next shift](https://safetymp.github.io/Healthcare-Data-Exchange/#shift-handoff) | [One gateway and two earlier copies](web/README.md#brief-the-next-shift) |
| Which fields can the steward release? | [Compare the requested fields, identifiers only and a hold](https://safetymp.github.io/Healthcare-Data-Exchange/#research-request) | [Field comparison](docs/exchange-operations.md#inspect-the-same-request) |
| After a withdrawal, what did recipients do with earlier copies? | [Review the replies](https://safetymp.github.io/Healthcare-Data-Exchange/#recipient-followup) | [Recipient handoff](docs/RECIPIENT-FOLLOWUP.md) |
| Did a read get through before the denial? | [Review four shift files](https://safetymp.github.io/Healthcare-Data-Exchange/#operator) | [Operator guide](https://safetymp.github.io/Healthcare-Data-Exchange/#operator-guide) |
| Would a pilot justify the review effort? | [Change the worksheet assumptions](https://safetymp.github.io/Healthcare-Data-Exchange/#pilot-costs) | [Evaluation plan and sources](docs/exchange-operations.md#evaluate-the-desk) |

In [File D](https://safetymp.github.io/Healthcare-Data-Exchange/#operator/d),
a gateway returned three fields at 09:04 and denied a read at 09:08. Choose
what to tell the privacy officer. Check which observations support your answer
and who should follow up. [How the evidence is checked](web/README.md#review-a-gateway-shift)

## Two execution modes

| | Browser demo on GitHub Pages | Local reference backend |
|---|---|---|
| Purpose | Explore the experience and synthetic access scenarios | Exercise service integration and policy enforcement |
| Data and state | Anna’s record from the four-patient fixture set; tab-local consent and activity | Synthetic FHIR R4 patients in EU and US HAPI stores; local consent service |
| Decisions | Simplified browser fixture rules | Go gateway, verified demo credentials, OPA policy and OPAL consent distribution |
| Setup | Open a URL | Docker Compose plus the local frontend |
| Evidence | Frontend interactions, accessibility checks, static route behavior | Hermetic service tests and separate Compose scenarios |

The browser makes no gateway requests. The reference backend uses development
credentials and service stubs. A simulated outcome cannot establish real data
residency, consent propagation or enforcement at a running gateway.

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

Use a fresh terminal at the repository root with Docker Compose available.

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

In another terminal at the repository root, start the gateway-backed frontend
with the browser-demo switch unset.

```bash
cd web
npm ci
npm run dev
# http://localhost:3100
```

Stop the local stack from the repository root when finished.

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

## Trace the disclosure decision in code

Follow the [disclosure walkthrough](docs/architecture/disclosure.md) from
[the browser’s packet calculation](web/src/components/clinical/case-evidence.tsx)
to the [Go handler](services/gateway/internal/handlers/handlers.go) and
[canonical policy](policy/authz.rego). The walkthrough covers the
[packet projection](docs/architecture/disclosure.md#check-the-browser-packet-projection)
and [gateway checks](docs/architecture/disclosure.md#verify-which-patient-fields-leave-the-reference-gateway).
For one receiver’s policy, consent revision and read result, use the
[observation guide](docs/exchange-operations.md#observe-a-consent-mutation-at-one-running-receiver).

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
