# Reference backend and verification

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
[backend architecture and data flows](../architecture/overview.md) for the service boundaries.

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
patient data. The [security policy](../../.github/SECURITY.md) describes reporting and boundaries.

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
The [contribution guide](../../.github/CONTRIBUTING.md) documents environment details and checks.

[GitHub Actions](https://github.com/SafetyMP/Healthcare-Data-Exchange/actions) records
remote check results. A passing frontend or hermetic test is not proof of a live
exchange. [Review records](../README.md#design-and-verification-records) describe
expert inspection and synthetic regression testing; improved customer engagement
has not been measured.
