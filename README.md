# Healthcare Data Exchange

**Will Anna make the noon review?** A European study needs to check Anna’s
age. If she misses noon, she waits a month. The desk normally holds her
record until every team can use it. Two US
requests cannot clear under this exercise’s rules. Can a different way of
reviewing requests keep the study moving without sharing more than Anna agreed to?

[**Run the disclosure exercise**](https://safetymp.github.io/Healthcare-Data-Exchange/) · [Replay a withdrawal](https://safetymp.github.io/Healthcare-Data-Exchange/#operator) · [Documentation](docs/README.md)

The two SafetyMP cases follow the handoff. [Would two more details help
anyone finish?](https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/exchange.md)
asks what to measure before funding a faster exchange. [Eight minutes after
withdrawal](https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/policy.md)
asks what the privacy lead owes Anna when the central record changes but
two offices already have copies.

## Try the privacy desk case

At 11:50, choose **Try a checklist** and **Confirm age**. The review finishes
after noon. Choose **Use the exchange** to try a shorter review, then change
the arrival time to 11:40. Could a checklist now solve the problem? Set
**Test exchange time** to 18 minutes and try 11:45. The checklist wins.
The times are fictional estimates. Test them with staff before investing.

Give the coordinator only **Number and type**, then **Include birth date**.
A faster process still needs the right information. Try **Leave out Anna’s name**
for the US clinician. A record number cannot identify Anna on a list of names.
Withdraw research permission and see why keeping Anna off the study list
can be the right outcome. In **Technical evidence**, reverse permission for a
trial and compare the allowed fields with what the director prepared.

In the separate [healthcare-policy case](https://safetymp.github.io/Healthcare-Data-Exchange/#operator),
compare updating each office separately with publishing a shared rule. Check
both offices before announcing completion. A shared rule and a change in
Anna’s own permission need separate checks.

| If you lead… | Try this next |
| --- | --- |
| Privacy operations | [Review access after a withdrawal](https://safetymp.github.io/Healthcare-Data-Exchange/#operator) and open **What about copies already sent?** |
| Exchange delivery | Open **Would a pilot pay for itself?** below the [three requests](https://safetymp.github.io/Healthcare-Data-Exchange/) and [plan a trial](docs/exchange-operations.md#evaluate-the-desk) |
| Engineering | [Trace a request](https://safetymp.github.io/Healthcare-Data-Exchange/#technical/research/granted/fields/selected/plan-requested/appendix) from [field choice to policy](docs/architecture/disclosure.md) |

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
