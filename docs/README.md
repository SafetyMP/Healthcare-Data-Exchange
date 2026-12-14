# Healthcare Data Exchange documentation

[Repository](../README.md) · [Business simulations](#business-simulations) · [Verification records](#design-and-verification-records) · [Repository map](#repository-map)

## Engineering and operations

| Your task | Start here |
| --- | --- |
| Prepare a research packet | [Disclosure desk](operations/exchange-operations.md) and [interactive field comparison](https://safetymp.github.io/Healthcare-Data-Exchange/#technical/research/granted/fields/selected/plan-requested/appendix) |
| Handle a withdrawal | [Follow up on copies already sent](operations/RECIPIENT-FOLLOWUP.md) and [observe a new read](operations/exchange-operations.md#observe-a-consent-mutation-at-one-running-receiver) |
| Check what the implementation proves | [Browser projection and gateway disclosure](architecture/disclosure.md) and [verification commands](../README.md#verification-and-evidence) |
| Develop the frontend | [Web setup, modes and tests](../web/README.md) and [contribution guide](../.github/CONTRIBUTING.md) |
| Run the backend | [Local setup](operations/backend.md), [architecture](architecture/overview.md), [data flows](architecture/data-flows.md) and [threat model](adr/0000-threat-model.md) |
| Use a coding agent | [Repository instructions](../AGENTS.md), [task guide](maintainers/agent-guide.md) and [source index](../llms.txt) |
| Maintain GitHub presentation or hosting | [Repository settings](maintainers/maintainer-github-settings.md), [discovery metadata](maintainers/discoverability.md), [Pages deployment](../web/README.md#github-pages) and [assets](assets/README.md) |

See the [product scope](reference/product-mandate.md), [roadmap](operations/roadmap.md) and
[synthetic fixture notes](../fhir/samples/README.md) for intended use and limitations.

## Business simulations

Both cases run entirely in the browser and use fictional records. **Technical** opens an optional code walkthrough. Choose **Back to my decision** to close it and resume the case.

| Decision | Exercise | Evidence |
| --- | --- | --- |
| Which requests can proceed today? | [Review three requests together](https://safetymp.github.io/Healthcare-Data-Exchange/) | [How the queue counts supported tasks](operations/exchange-operations.md#compare-three-requests) |
| Can we close a withdrawal inquiry? | [Review the whole shift](https://safetymp.github.io/Healthcare-Data-Exchange/#operator) | [What a response establishes](operations/exchange-operations.md#brief-the-next-shift) |
| Would a pilot justify staff time? | Open **Would a pilot pay for itself?** under [sharing requests](https://safetymp.github.io/Healthcare-Data-Exchange/) | [Design a comparison](operations/exchange-operations.md#evaluate-the-desk) |

## Design and verification records

These documents report bounded inspections and test results. They are not user
research, clinical validation, or blanket proof of deployment safety.

| Record | Scope |
|---|---|
| [Earlier guided walkthrough](evidence/guided-walkthrough.md) | Original nine checkpoints and test scope |
| [Experience redesign](evidence/experience-redesign.md) | Source-based friction hypotheses, implemented workflow, and verification boundaries |
| [Independent live experience review](evidence/live-experience-review.md) | Reviewer-directed inspection, reproduced issues, fixes, and regression evidence |
| [Consent case and implementation evidence](operations/exchange-operations.md) | Selected consent trial, field comparison, receiver uncertainty and mirror provenance |
| [Earlier demo baseline](evidence/demo-baseline.md) | Historical backend evidence; retain its original scope and date |
| [GitHub Actions](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions) | Per-run remote checks and deployment records |

<details>
<summary>Browse the architecture decision records</summary>

## Backend decision records

ADRs preserve implementation decisions and their context. An accepted design or
an aspirational title is not evidence of certification or production readiness.
Read the current source and test results when applying an older decision.

| ADR | Topic |
|---|---|
| [0000](adr/0000-threat-model.md) | Threat model and adversarial checks |
| [0001](adr/0001-jurisdiction-cells.md) | Jurisdiction cells |
| [0002](adr/0002-policy-opa-cedar.md) | OPA/Rego and earlier Cedar considerations |
| [0003](adr/0003-key-custody-crypto-shred.md) | Key custody and erasure reference |
| [0004](adr/0004-fhir-us-core-interop.md) | FHIR R4 and US Core scope |
| [0005](adr/0005-ai-governance-layer.md) | AI governance stub |
| [0006](adr/0006-patient-identity-matching.md) | Patient identity design |
| [0007](adr/0007-opal-policy-mirror.md) | Canonical policy and mirror workflow |
| [0008](adr/0008-opal-consent-sync.md) | OPAL consent distribution |
| [0009](adr/0009-ssraa-auth-stub.md) | US authentication stub |
| [0010](adr/0010-identity-broker-service.md) | Identifier broker |
| [0011](adr/0011-opal-production-hardening.md) | OPAL configuration and hardening proposals; not production certification |

The policy mirror is [healthcare-policy](https://github.com/SafetyMP/healthcare-policy).
Its role is defined in [specs/portfolio.yaml](../specs/portfolio.yaml); canonical
policy edits belong here.

</details>

## Historical context and reference

- [Earlier implementation plan](evidence/plan.md): historical phases and fleet planning; not current authorization to start work.
- [Original product mandate](https://github.com/SafetyMP/Healthcare-Data-Exchange/blob/bae1c21d9b3bbb5faf98d660ea39bf68d44f9e34/docs/product-mandate.md): preserved July vision before the November product-scope rewrite.
- [Compliance mapping](architecture/compliance-mapping.md): architectural reference and proposed controls, not a legal determination or certification.
- [Glossary](reference/glossary.md) and [references](reference/references.md): terminology and source context; check dates before relying on time-sensitive statements.
- [Factory overlay](maintainers/factory-overlay.md) and [mandate history](../specs/MANDATE.md): retained repository governance and delivery history. Begin new agent work at [AGENTS.md](../AGENTS.md).
- [Changelog](evidence/CHANGELOG.md), [governance](maintainers/GOVERNANCE.md), and [citation metadata](../CITATION.cff): project history and attribution.

## Repository map

| Path | Responsibility |
|---|---|
| [`web/`](../web/) | Next.js 16 / React / TypeScript workspace; browser demo and gateway mode |
| [`fhir/samples/`](../fhir/samples/) | Synthetic FHIR Patient fixtures |
| [`services/`](../services/) | Go gateway and Python consent, identity, and AI-governance references |
| [`policy/`](../policy/) and [`config/`](../config/) | Canonical OPA rules and demo routing/identity configuration |
| [Local Compose stack](../deploy/docker-compose.yml) | Mounts the [identity registry](../config/identity-registry.yaml), [routing rules](../config/routing.yaml) and [synthetic records](../fhir/samples/). Keep these paths together when changing the stack. |
| [`docs/`](./) | Current product scope, architecture, design records, and historical context |

Policy changes belong in this repository. The separate
[healthcare-policy](https://github.com/SafetyMP/healthcare-policy) repository is a
mirror, maintained by the existing sync workflow; see
[ADR 0007](adr/0007-opal-policy-mirror.md). Frontend changes do not require
policy publication.

## Community

[Contributing](../.github/CONTRIBUTING.md) · [Support](../.github/SUPPORT.md) · [Security](../.github/SECURITY.md) · [Code of conduct](../.github/CODE_OF_CONDUCT.md) · [Apache-2.0 license](../LICENSE)
