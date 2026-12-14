# Healthcare Data Exchange

**Which requests can proceed without sharing too much?** Three teams ask for
one patient’s data. A blanket hold stalls research. Sending everything would
reveal her name outside the exchange’s rules.

[**Run the disclosure exercise**](https://safetymp.github.io/Healthcare-Data-Exchange/) · [Replay a withdrawal](https://safetymp.github.io/Healthcare-Data-Exchange/#operator) · [Documentation](docs/README.md)

## Try the privacy desk case

As exchange director, compare a blanket hold with a review of each request.
Choose **Leave out Anna’s name**. The US clinician can compare record numbers,
but still cannot check a list of names. Watch how the number of details
prepared can go up without another team getting everything it needs.

| If you lead… | Try this next |
| --- | --- |
| Privacy operations | [Reconcile earlier copies](https://safetymp.github.io/Healthcare-Data-Exchange/#recipient-followup) and [brief the next shift](https://safetymp.github.io/Healthcare-Data-Exchange/#shift-handoff) |
| Exchange delivery | [Compare pilot costs](https://safetymp.github.io/Healthcare-Data-Exchange/#pilot-costs) against staff time and [plan a trial](docs/exchange-operations.md#evaluate-the-desk) |
| Engineering | [Trace a request](https://safetymp.github.io/Healthcare-Data-Exchange/#research-request) from [field choice to policy](docs/architecture/disclosure.md) |

**Synthetic data only.** The browser prepares previews locally. It never
sends records or contacts a gateway. Neither mode is a clinical system,
production exchange or compliance certification.

## Run the browser demo locally

From a checkout with Node 22 and npm 10.9.2–10.x, run the following.

```bash
cd web
npm ci
npm run build:demo
npm run preview:demo
```

Open `/Healthcare-Data-Exchange/` on the preview server at `127.0.0.1:3100`.
See [web development](web/README.md) for mode and test setup.

## Run the reference backend

The [local setup guide](docs/operations/backend.md) covers Docker Compose,
the gateway UI and teardown. A Go gateway checks credentials and consults
OPA before returning synthetic FHIR fields. OPAL distributes policy and
consent through separate paths. This repository owns the [rules](policy/).
The [publication mirror](https://github.com/SafetyMP/healthcare-policy) tracks the published bundle.

## Verification and evidence

Run `cd web && npm run verify:demo` after installing Chromium for the exported
site. Run `./scripts/verify.sh` at the repository root for the service checks.
[Prerequisites and runtime evidence](docs/operations/backend.md#verification-and-evidence)
explain how to test a running gateway separately.

[Contribute](.github/CONTRIBUTING.md) · [Support](.github/SUPPORT.md) · [Security](SECURITY.md) · [Apache 2.0](LICENSE) · [Notice](NOTICE)
