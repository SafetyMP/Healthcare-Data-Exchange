# After a withdrawal: follow up on copies already sent

Anna withdrew permission to use her record for research. In this fictional case a new read was denied. The privacy lead needs to know what happened to two packets the exchange already delivered before the next cohort review. A premature closure could leave a copy in use; treating every reply as unresolved wastes time and makes it harder to assign the next action.

## What the public comparison changed

| Public alternative | What it changed |
| --- | --- |
| IHE Privacy Consent on FHIR is the place to look for consent-based access control. Its project README separately discusses residual obligations and refrains.[1] | Do not introduce a new consent resource or claim that this workflow implements the IHE profile. Keep the recipient’s handling and retention review distinct from the exchange’s authorization decision. |
| The public consent-aware FHIR reference implementation says its revocation test blocks subsequent access through the prototype and does **not** retract copies already obtained outside it.[2] | Don’t add another “revoked → denied” demo. Evaluate what a reply about a specific previously delivered packet supports. |
| HAPI FHIR documents redacting specific elements before returning a resource.[3] | Keep pre-disclosure projection in the gateway. This follow-up tool does not widen or re-evaluate the field allowance. |

These are pinned source readings, not peer-runtime or customer pilot results.

## The reviewer’s decision

The new walkthrough puts the visitor in the steward’s role. Read one group of fictional replies, pick a first action, and see a recipient-by-recipient handoff. Source replies remain available after checking an answer. Choose either copy to see its owner’s next question. Switching reply sets clears the previous recommendation and owner review. The original privacy desk, technical evidence, and operator walkthrough stay directly accessible.

| What a recipient reports | What the reviewer can say and do |
| --- | --- |
| Receipt of the notice only | Acknowledged. Ask for the status of the exact delivered packet. |
| A restriction report for a different packet, recipient, purpose or withdrawal revision | No matching disposition is observed. Do not apply the report to this copy. |
| Both restriction and continuing use reported for the same copy | Conflicting, not resolved by whichever reply was read last. Reconcile with the recipient’s privacy owner. |
| A matching restriction report | Restriction **reported**, not independently verified. Refer retention handling to the privacy owner; the report does not establish deletion. |

The evaluator examines only the supplied pre-withdrawal deliveries under the affected purpose and accepts replies scoped to the recipient, packet, purpose, withdrawal revision and observation time. The provided list is not proof that it contains all copies. Lean generates the evidence-state table and checks that acknowledgement alone and contradictory reports cannot count as restriction. TypeScript tests exercise how the synthetic input records are matched. The on-screen owner review uses only fictional recipient and packet references, handling status and follow-up actions. The browser does not send a notice, read actual records, change consent, erase a copy, make a retention determination, or decide anyone’s legal obligations.

## What would establish value?

Compare the new action list against a good consent ticket with a row per known recipient and delivered packet, a separate new-access field, and distinct acknowledgement and handling fields. Give both approaches the same cases, including stale replies and conflicting reports. Compare unsupported closures, recipient follow-up coverage and time to a usable handoff. For the demo, ask uncoached privacy staff to explain why a denied read is not proof about copies already sent. No human study or live recipient integration ran.

## Sources

[1] https://github.com/IHE/ITI.PCF/blob/e97d5714fe014a2ce0e945f75c52b2ef5c5d26cc/README.md — IHE/ITI.PCF: ihe
    > "that require some refrain or obligation"
[2] https://github.com/phemmyhorke/consent-aware-fhir-reference-implementation/blob/39177a951f8008af122558474872a4e70ad222ed/README.md — phemmyhorke/consent-aware-fhir-reference-implementation: peer
    > "This tests subsequent access through the prototype. It does not retract copies already obtained outside it."
[3] https://github.com/hapifhir/hapi-fhir/blob/5242353290434f5574c0b27d4a225284666bbc85/hapi-fhir-docs/src/main/resources/ca/uhn/hapi/fhir/docs/security/consent_interceptor.md — hapifhir/hapi-fhir: hapi
    > "It can redact results, removing specific elements before they are returned to a client."
