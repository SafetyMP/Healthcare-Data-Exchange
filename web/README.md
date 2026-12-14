# Healthcare Data Exchange — web workspace

[**Open the live demo**](https://safetymp.github.io/Healthcare-Data-Exchange/) · [Product scope](../docs/reference/product-mandate.md) · [Repository guide](../README.md)

The [exchange director](https://safetymp.github.io/Healthcare-Data-Exchange/) checks what three teams can use and tries a pilot budget. The [privacy lead](https://safetymp.github.io/Healthcare-Data-Exchange/#operator) compares a recorded withdrawal with access history and two offices’ replies about earlier copies. Switching roles keeps each decision in memory until reload. The sharing and withdrawal examples are separate rehearsals.

The director can change the study row independently, compare reports about an earlier copy and assign the right owner. Adjust the four pilot assumptions and introduce a forbidden detail to test the stopping rule. The privacy lead can change the access history, prepare a three-part briefing at either cutoff, then compare release costs across two or six systems.

Choose **Technical** in the top bar or open **Technical evidence** below either case. In sharing, choose a request and switch requester or permission. In access review, add a refusal and vary its team or returned fields. The comparison uses local fixtures. The **Developer trace** links the current result to the browser code, connected services and tests on GitHub. Reset the trial to restore the comparison. **Back to my decision** closes the technical section and returns to the original choices.

The appendix link identifies a specific request or shift file. Use the **Back** link at the top to return in one step. Reloading an appendix preserves the linked evidence, while the business exercise starts afresh. [Sharing appendix](https://safetymp.github.io/Healthcare-Data-Exchange/#technical/research/granted/fields/selected/plan-requested/appendix) · [Access appendix](https://safetymp.github.io/Healthcare-Data-Exchange/#operator-guide/d/open/gateway/appendix)

The existing stack is **Next.js 16.4.6, React, TypeScript, and Tailwind CSS**. Use
**Node.js 22** and **npm 10.9.2–10.x**, matching [package.json](package.json).

## Browser demo: no backend required

```bash
cd web
npm ci
npm run build:demo
npm run preview:demo
# http://127.0.0.1:3100/Healthcare-Data-Exchange/
```

For live frontend editing with synthetic fixtures:

```bash
NEXT_PUBLIC_DEMO_MODE=true npm run dev
# http://localhost:3100/Healthcare-Data-Exchange/
```

For existing training sessions, open the [single-request workspace](https://safetymp.github.io/Healthcare-Data-Exchange/#research-request) and choose **Inspect this request’s field evidence** after a decision. Compare the opposite consent trial, filter a local packet, inspect endpoint uncertainty and compare the pinned mirror digest. Return to the selected request to resume the business case. [Operations guide](../docs/operations/exchange-operations.md)

The browser demo makes no gateway calls and requires no credentials. Session
storage retains simulated consent, activity, and guide progress in the current
tab. **Reset tab demo** restores starting preferences and clears activity and guide
progress. If storage is unavailable, state lasts only until reload. Do not enter
real patient data. These fixture decisions are not evidence that OPA, OPAL, HAPI,
or a clinical AI model ran.

## Brief the next shift

[Open fictional file W-17](https://safetymp.github.io/Healthcare-Data-Exchange/#shift-handoff).
Anna withdrew research permission at 09:00 UTC. The privacy lead needs three
actions before the roster meeting. Choose a response for the European gateway
and for each earlier copy, then check the proposed handoff. Choose the first
owner to brief. Read the supported action, the question to pursue and
the two other open tasks in place. No report is sent.

Try 09:03, then 09:10. Changing the cutoff clears the draft. At 09:03 the
gateway has no matching response on file. North has acknowledged the notice
and South reports a restriction. By 09:10 the gateway has returned three fields
and then denied a later read. South has also reported continuing use. North’s
acknowledgement still says nothing about how the copy was handled.

The [case model](src/components/clinical/shift-handoff.ts) reuses the gateway
observations for file D and applies the recipient checks to two copies created
for W-17. It never infers a delivery from a gateway read. The separate disclosure
desk and recipient exercises do not change this fixed example. Reloading
starts a new 09:10 review.

## Review a gateway shift

The [operator model](src/components/clinical/operator-model.ts) checks each
fictional observation against the request. It uses whole minutes on one UTC day,
strictly after withdrawal and through the shift cutoff. A record must match the
gateway, team, patient and purpose. A matching 200 response or positive field
count calls for escalation, even if a later read was denied. Otherwise, only
a matching 403 with reason `consent_required` and zero returned fields supports
reporting that specific denial. Ask for verification when neither is available.

| File | Evidence | Handoff |
| --- | --- | --- |
| [A](https://safetymp.github.io/Healthcare-Data-Exchange/#operator/a) | Source update only | Request verification |
| [B](https://safetymp.github.io/Healthcare-Data-Exchange/#operator/b) | Matching denial | Report the 09:08 observation |
| [C](https://safetymp.github.io/Healthcare-Data-Exchange/#operator/c) | Three 403s with a stale time, another team or a different reason | Request verification |
| [D](https://safetymp.github.io/Healthcare-Data-Exchange/#operator/d) | Earlier access and a later denial | Flag the earlier response for review |

[OPAL](https://docs.opal.ac/overview/architecture/) distributes policy and data.
[OPA decision logs](https://www.openpolicyagent.org/docs/management-decision-logs)
can identify a bundle revision. These shift files contain simulated responses.
They cannot establish which consent version reached an evaluator, predict a
future decision or explain what a recipient did with previously returned fields.
Use `npm run test:unit` to exercise time boundaries, scope mismatches and
conflicting evidence in both orders.

## Mode and path configuration

| Setting | Behavior |
|---|---|
| `NEXT_PUBLIC_DEMO_MODE=true` | Selects browser fixtures and static export at build time |
| Demo flag unset | Selects gateway requests and the server-mode rewrite |
| `NEXT_PUBLIC_BASE_PATH` | Demo URL prefix; defaults to `/Healthcare-Data-Exchange` |
| `CHEX_GATEWAY_URL` | Gateway rewrite target in server mode; defaults to `http://127.0.0.1:8081` |

Static builds use `output: "export"` and `trailingSlash: true`; `out/` contains an
HTML document for each route. Use the same base path for build, preview, and tests
when hosting elsewhere. Set an empty base path for a domain root. Rebuild when
changing mode or base path; the two builds share `.next/` and must not run concurrently.

## Local gateway mode

Start the reference stack from the repository root with Docker Compose available:

```bash
./scripts/run-dev.sh
cd web
npm ci
npm run dev
# http://localhost:3100
```

Keep `NEXT_PUBLIC_DEMO_MODE` unset for this mode. `/api/*` proxies to the configured
gateway. Patient authorization remains credential-based; consent writes require
an admin bearer. An unavailable gateway produces an error rather than fixture
fallback. Read the [reference architecture](../docs/architecture/overview.md) and
[security policy](../.github/SECURITY.md) before working with credentials.

For a local production frontend build, use `npm run build` followed by
`npm run start`. Stop the reference stack from the repository root with
`./scripts/teardown-dev.sh`; default teardown retains volumes.

## Checks and scripts

Install the browser once:

```bash
npx playwright install chromium
```

| Script | Purpose |
|---|---|
| `npm run verify:demo` | Adapter and metadata tests, typecheck, static build, export metadata checks, and all demo browser tests |
| `npm run verify` | Typecheck, gateway-mode build, smoke and automated accessibility checks |
| `npm run test:unit` | API adapter, simulation contract, and metadata tests |
| `npm run typecheck` | TypeScript checks |
| `npm run lint` | ESLint |
| `npm run test:demo` | Browser tests against an already-built static export |
| `npm run test:e2e:smoke` | Frontend smoke tests against an already-built gateway-mode frontend |
| `npm run screenshots` | Capture the configured routes and regenerate the screenshot GIF from a running preview |
| `npm run screenshots:rebuild-gif` | Rebuild the GIF from existing PNGs |

Demo browser tests serve exported files through
[`scripts/serve-static.mjs`](scripts/serve-static.mjs). They cover consent changes,
request context, denial paths, the guided sequence, direct subpath reloads,
responsive navigation, keyboard behavior, and automated accessibility. Tests
refuse to reuse an occupied port; stop a manual preview on port 3100 before running them.
Gateway-mode smoke tests do not establish successful backend requests.

Screenshot capture defaults to `http://localhost:3100` and installed Chrome. For
the static demo, set `SCREENSHOT_BASE_URL=http://127.0.0.1:3100/Healthcare-Data-Exchange`.
Set `CI=1` to use Playwright's installed Chromium. See the
[asset guide](../docs/assets/README.md) before replacing retained images.

If local Turbopack worker-port binding is restricted, use
`npm run build:demo -- --webpack` or `npm run build -- --webpack`, followed by the
appropriate browser tests. CI uses the normal scripts. This is a build-environment
workaround, not a change to the application's runtime behavior.

Backend verification remains `./scripts/verify.sh` from the repository root.
Runtime evidence requires `./scripts/demo.sh` and `./scripts/adversarial.sh` against
a running Compose stack. Browser fixture tests do not replace these checks.

## GitHub Pages

The [Pages workflow](../.github/workflows/pages.yml) runs static checks for matching
pull requests without publishing them. On matching pushes to `main`, or a manual
workflow dispatch on `main`, successful checks produce the artifact deployed to
the `github-pages` environment. Set the repository's Pages source to **GitHub Actions**.
Preserve branch protection and required checks before merging.

Only `web/out` is uploaded. Backend services, local credentials, and service data
are not part of this artifact. The public URL is
[https://safetymp.github.io/Healthcare-Data-Exchange/](https://safetymp.github.io/Healthcare-Data-Exchange/).
Use the workflow run and the published site to distinguish a successful build
from a successful deployment. See [maintainer settings](../docs/maintainers/maintainer-github-settings.md)
for repository configuration.

## Local gateway and compatibility routes

| Route | Task |
|---|---|
| `/` | Research request, pilot worksheet and selected-case technical stages |
| `/patients/` | Search synthetic patients and inspect an access decision |
| `/consent/` | Review and change purpose-specific consent |
| `/identity/` | Resolve an example identifier into patient context |
| `/activity/` | Inspect this tab's simulated decisions and consent changes |
| `/ai-triage/` | Inspect the fixed AI governance example and oversight requirement |

- [`src/lib/api.ts`](src/lib/api.ts): mode selection and gateway API adapter.
- [`src/lib/demo.ts`](src/lib/demo.ts): synthetic patients, simulated decisions, and session state.
- [`src/lib/walkthrough.ts`](src/lib/walkthrough.ts): guide steps and action matching.
- [`src/app/`](src/app/): task routes and shared providers.
- [`tests/`](tests/): unit and browser regression coverage.

The product brief and change evidence live in [docs](../docs/README.md). Follow
[CONTRIBUTING.md](../.github/CONTRIBUTING.md) and [AGENTS.md](../AGENTS.md) for changes.
