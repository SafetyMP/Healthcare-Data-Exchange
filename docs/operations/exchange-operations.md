# Exchange operations

## Compare three requests

[Compare three requests](https://safetymp.github.io/Healthcare-Data-Exchange/). The study must confirm Anna’s age by noon. Her permission alone cannot clear both US requests under this exercise’s regional rules. **Hold all three** leaves Anna waiting. **Try a checklist** and **Use the exchange** separate each team’s decision. Both methods apply the same rules.

| Request arrives | Checklist, 15 minutes | Exchange, 5 minutes | What changes |
| --- | --- | --- | --- |
| 11:40 | 11:55 | 11:45 | Both meet the deadline. A checklist may suffice. |
| 11:50 | 12:05 | 11:55 | Only the exchange meets the deadline. |
| 11:57 | 12:12 | 12:02 | Neither helps. Ask the study team to request the check earlier. |

These are fictional elapsed times including staff review. Noon itself counts as on time. At 11:45, set **Test exchange time** to 18 minutes. The software review now takes until 12:03. The checklist finishes at noon. Changing the start time, selected method or relevant review duration clears the previous coordinator decision.

| Review choice | Details prepared | What the team can do |
| --- | --- | --- |
| Hold all three | 0 | All three teams wait |
| Checklist or exchange | 3 | The study team can check age. Both US requests remain restricted. |
| Leave out Anna’s name | 5 | The extra record number and type cannot finish a name check. |
| Then withdraw research permission | 2 | Research stops. The US clinician still cannot finish the name check. |

These totals assume the study team requested the birth date. Choose **Number and type** on DX-105 to limit the coordinator to matching the record. Changing the US clinician’s request preserves that choice. **Hold all three** resets the proposed details. Open **Technical evidence** to compare a trial on one request without changing the queue.

The single-request exercise starts separately, with research permission withheld. Technical links show the original choice even when the two exercises differ.

The [queue](../../web/src/components/clinical/decision-room.tsx) checks each proposal against the same [synthetic permissions](../../web/src/lib/demo.ts) and [all-or-nothing projection](../../web/src/lib/packet-projection.ts) used by the detail view. Counts include repeated fields in separate packets. A supported task means the proposed packet contains every field the team requested. The coordinator can then compare the date against the fictional pre-1990 cutoff. A return without the date delays the roster row. A return with the date adds another review. Neither action transmits a record, enrolls anyone or establishes real-world completion.

## Brief the next shift

Open [Access review](https://safetymp.github.io/Healthcare-Data-Exchange/#operator). In the healthcare-policy rehearsal, compare each office’s separate update with publishing one rule. Try announcing completion before checking the offices. West still uses the old version. Under the fictional calendars, waiting until Friday takes four days. With a shared rule, a repeat check can confirm West on Monday. These examples do not measure actual deployment times. Each patient’s choices still require their own evidence.

Follow Anna’s withdrawal and try reporting the latest refusal. Reveal the earlier release, then compare files A through D. Only the responses change. A has no evidence, B supports one refusal, C contains unrelated refusals and D warrants an investigation. In **Technical evidence**, try adding a response to C that denies access but returns one field. Matching access takes priority over the denial.

Open **What about copies already sent?** and choose actions for the service, North and South. Review the corrected instructions at 09:10. Rewind to 09:03 and prepare a new briefing from the evidence available then. Compare the cost of coordinating separate updates with publishing one shared rule. Both options include checks at every receiving system.

## Where this fits

[HAPI FHIR](https://github.com/hapifhir/hapi-fhir) provides clients and servers for healthcare records. [OPAL](https://github.com/permitio/opal) distributes policy and data updates. Both are part of this project’s local reference stack. The browser exercise addresses a training question for exchange managers. Does the packet allowed by the rules support the team’s work, and what evidence would justify closing a later inquiry? To test the exercise with staff, use the same requests and responses in a checklist. Compare unsupported closures, unnecessary holds and review time. These examples provide no measured performance advantage.

## Review an individual request

The following links preserve the earlier training workspace for existing exercises. In the main demo, open **Technical evidence** below the three requests to follow a decision without switching workspaces.

The EU visiting study team needs a birth date to review an age criterion on Anna Mueller’s synthetic roster row. Open the steward’s request file, compare the fields requested with Anna’s purpose-specific consent, then prepare the requested packet, prepare identifiers only or hold it for review. Try the same decision after a synthetic consent change. The US treatment and secondary-use files give the steward different requester and regional constraints. The operations director can compare this approach with manual review and a checklist. [Open the privacy desk](https://safetymp.github.io/Healthcare-Data-Exchange/#research-request)

For a first visit, open **Walk me through this request**. Follow the team’s location, Anna’s consent for the stated purpose and the fields the receiver needs. **Explore packet choices** takes you to the decision without making it for you. After a decision, **Change one thing and compare** keeps either consent or the packet fixed and shows why the outcome changed, even when both trials produced zero fields.

| Selected request | With consent withheld | With consent granted |
| --- | --- | --- |
| Research, EU visiting team | Browser 403, no fields | Browser 200, five patient fields |
| Treatment, US home team | Browser 403, no fields | Browser 403, regional restriction |
| Derivative use, US clinician team | Browser 403, no fields | Browser 200, only `id` and `resourceType` |

## Inspect the same request

Choose **Inspect this request’s field evidence**. The link carries the same patient, purpose, credential profile and selected consent, plus the steward’s packet decision when one has been made. Compare the opposite consent trial, then select a stage. The three-field research request can return a local packet with the ID, resource type and birth date even when the rule allows five fields. For a granted derivative request, trim the requested name and stage only the two authorized fields. Switching to the withheld trial clears the synthetic preview. Trial comparisons leave the patient’s recorded choice intact. Each stage links to sources and has a permalink. Use the return link to resume that case. [Derivative field trial](https://safetymp.github.io/Healthcare-Data-Exchange/#technical/derivative/granted/fields/selected) · [Browser fixture](https://github.com/SafetyMP/Healthcare-Data-Exchange/blob/main/web/src/lib/demo.ts)

## Evaluate the desk

The director can open **Would a pilot pay for itself?** beneath the three requests. At 300 reviews per month and $60 per hour, freeing four minutes per review returns 240 hours of staff capacity in one year. This equals the illustrative $14,400 cost. Spending falls only if the organization actually spends less.

CRISP describes separate governance review for investigators’ data requests and explains that the data supplied depends on use. Its consumer and privacy governance also informs who should review consent-related operations. AHRQ asks exchange teams to define stakeholders, objectives and feasible value measures. The roles and pilot below apply these ideas to this fictional exchange. [CRISP research access](https://www.crisphealth.org/research/) · [CRISP governance](https://www.crisphealth.org/governance/) · [AHRQ exchange evaluation guide](https://digital.ahrq.gov/health-information-exchange-hie-evaluation-toolkit)

The operations director compares matched requests using the manual desk, a checklist and shadow policy checks. Track incorrect exclusions, any excess field, escalation effort and reviewer minutes. A steward reviews every proposed packet. Pause on an unauthorized field. Fund expansion only when the measured usable capacity covers first-year cost and the steward accepts the field decisions. The worksheet’s assumptions are illustrative. [Earlier training worksheet with custom assumptions](https://safetymp.github.io/Healthcare-Data-Exchange/#pilot-costs)

## Verify a policy release

Open **Published policy** and compare the prefilled July 19, 2026 mirror digest with the historical publication. Choose **Load December publication** and compare again. The [December 13 publication record](https://github.com/SafetyMP/Healthcare-Data-Exchange/blob/025c1cae4a623ed1d17d108e67de0b213ba65af9/.harness/policy-sync-stamp) confirms a later release of the rules with digest prefix `94be0d04`. Neither historical digest establishes the version running at a receiver. [Publication comparison](https://safetymp.github.io/Healthcare-Data-Exchange/#policy-provenance)

For current checkouts, run these commands from Healthcare-Data-Exchange with the mirror beside it. They check the working stamp and compare the published commit’s rule content against the mirror files and pointer.

```sh
export CHEX_PORTFOLIO_MIRROR_PATH="../healthcare-policy"
./scripts/check-policy-sync.sh
./scripts/check-portfolio-cross-repo.sh
```

Policy rules in Git and consent data follow separate OPAL update paths. A content hash establishes a publication comparison. OPA status can report a specific instance’s activated bundle revision. Verifying a withdrawal also requires a matching patient, requester and purpose at each receiving endpoint, along with comparable event and observation times to measure delay. The project’s separate Compose probe polls one gateway through a research withdrawal and grant. [Policy distribution design](https://github.com/SafetyMP/Healthcare-Data-Exchange/blob/main/docs/adr/0007-opal-policy-mirror.md) · [Consent design](https://github.com/SafetyMP/Healthcare-Data-Exchange/blob/main/docs/adr/0008-opal-consent-sync.md) · [Gateway probe](https://github.com/SafetyMP/Healthcare-Data-Exchange/blob/main/scripts/demo.sh) · [OPA status evidence](https://www.openpolicyagent.org/docs/management-status)


### Observe a consent mutation at one running receiver

In the synthetic Compose deployment, each accepted grant or withdrawal receives a new revision ID, including repeated writes of the same value. OPAL fetches flags and revision IDs in one snapshot at `/policy-data?include_revisions=true`. The existing `/policy-data` endpoint continues to return the flags alone. The consent service holds both in memory.

The normal `./scripts/demo.sh` withdrawal and re-grant steps fetch the active module and subject record from the Compose OPA instance and make a research read through its gateway. The [receiver probe](../../scripts/observe_receiver.py) applies the [Lean evidence rule](../../scripts/formal/Receiver.lean). It requires exact branch module bytes, the requested mutation's revision and value, and either a matching patient read or a policy denial specifically for missing consent. Each successful observation prints the receiver, observation time, module digest, mutation ID and read result.

These are successive samples at one configured receiver. They establish the observed state and gateway outcome for the synthetic request. A deployment-wide rollout, OPAL transport provenance, the precise instant of activation and the snapshot used internally by the gateway for that evaluation require additional evidence. The demo bootstraps the working branch's rule, which may differ from the published mirror.
