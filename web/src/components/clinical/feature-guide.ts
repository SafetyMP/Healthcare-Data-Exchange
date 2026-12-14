export type Project = "exchange" | "policy";
type FileLink = [label: string, file: string, project?: Project];
export type Feature = {
  name: string;
  scope: string;
  behavior: string;
  check: string;
  links: FileLink[];
  lab?: "preview" | "inventory";
};

export const exchangeFeatures: Feature[] = [
  {
    name: "Patient access",
    scope: "Browser · pure simulation",
    behavior: "Compare the same US clinician’s request across four synthetic records. previewPatient evaluates one purpose and a supplied grant. It leaves Anna’s case, session consent and activity untouched.",
    lab: "preview",
    check: "Compare a US and an EU record under derivative use. For a cross-region exception, the result must omit name, gender and birth date. The real gateway verifies a credential first.",
    links: [
      ["Fixture evaluator", "web/src/lib/demo.ts"],
      ["Patient search and reads", "web/src/app/patients/page.tsx"],
      ["Input property tests", "web/tests/unit/demo-inputs.property.test.mjs"],
      ["Field projection checks", "web/formal/check-packets.mjs"],
    ],
  },
  {
    name: "Web modes and activity",
    scope: "Next.js · two build modes",
    behavior: "The static export uses four fixtures. The guided workspace tracks matching actions across access, consent and review. Activity and reset belong to this tab. With demo mode unset, the frontend proxies API calls to a running gateway.",
    check: "In web/, compare npm run verify:demo with npm run verify. Inspect the adapter tests for headers and failure handling. A gateway error must never switch the caller to browser fixtures.",
    links: [
      ["Mode and request adapter", "web/src/lib/api.ts"],
      ["Static export and proxy", "web/next.config.ts"],
      ["Activity view", "web/src/app/activity/page.tsx"],
      ["Guide checkpoints", "web/src/lib/walkthrough.ts"],
      ["Adapter tests", "web/tests/unit/api.test.mjs"],
      ["Guided browser tests", "web/tests/e2e/walkthrough.spec.ts"],
    ],
  },
  {
    name: "Identity and routing",
    scope: "Go gateway + Python identity broker",
    behavior: "Resolve a preferred identifier or subject into a home cell and tenant. The broker loads a synthetic registry and can register identifiers in memory. If remote lookup fails, the Go resolver tries configured mappings. A route alone grants no access.",
    check: "Compare TestResolveByIdentifierRemote with TestResolveByIdentifierConfigFallback. Then trace the Python test that registers and resolves a new EU identifier.",
    links: [
      ["Lookup screen", "web/src/app/identity/page.tsx"],
      ["Registry API", "services/identity-broker/chex_identity/main.py"],
      ["Route selection", "services/gateway/internal/broker/broker.go"],
      ["Regional configuration", "config/routing.yaml"],
      ["Registration tests", "services/identity-broker/tests/test_identity.py"],
      ["Fallback tests", "services/gateway/internal/broker/broker_test.go"],
    ],
  },
  {
    name: "Caller and policy",
    scope: "Go + Open Policy Agent",
    behavior: "EU and US credential stubs identify the caller. The requester module derives jurisdiction and purpose codes. OPA requires consent and an accepted exchange-purpose code, then checks residency or a permitted derivative exception. The live client uses HTTP. Tests can use the OPA CLI.",
    check: "Compare a revoked treatment grant with an unknown TEFCA code in the handler tests. Run ./scripts/check-opa-consent.sh to compare the Rego outputs with Lean’s modeled cases.",
    links: [
      ["Credential broker", "services/gateway/internal/principal/broker.go"],
      ["Request context", "services/gateway/internal/requester/requester.go"],
      ["Decision client", "services/gateway/internal/pep/opa.go"],
      ["Canonical Rego", "policy/authz.rego"],
      ["Policy cases", "policy/authz_test.rego"],
      ["Handler tests", "services/gateway/internal/handlers/handlers_test.go"],
      ["Lean comparison", "scripts/check-opa-consent.sh"],
    ],
  },
  {
    name: "FHIR and disclosure",
    scope: "Go + EU and US HAPI stores",
    behavior: "The gateway exposes health and a US capability statement. An allowed read requires a nonempty field list. The FHIR client checks the returned resource type and patient ID before filtering top-level fields. A failed configured HAPI read cannot fall back to a sample.",
    check: "Read the wrong-patient and failed-read handler cases. The disclosure comparison uses synthetic peers and a Lean model. A selected structured field carries its full value.",
    links: [
      ["Gateway routes", "services/gateway/cmd/gateway/main.go"],
      ["Capability statement", "fhir/capability/us-cell.json"],
      ["FHIR client", "services/gateway/internal/fhir/client.go"],
      ["Patient identity rule", "services/gateway/formal/PatientIdentity.lean"],
      ["Failed reads", "services/gateway/internal/handlers/handlers_test.go"],
      ["Projection conformance", "services/gateway/internal/handlers/disclosure_test.go"],
    ],
  },
  {
    name: "Consent and propagation",
    scope: "Python consent service + OPAL",
    behavior: "An admin-authorized grant or revoke records a new revision per subject and purpose. The service exposes flags and optional revisions to OPAL. A publication acknowledgement cannot tell you which value a receiver applied.",
    check: "Compare repeated writes with the same value in test_consent.py. For one running receiver, scripts/demo.sh checks policy bytes, receipt, revision and value against a new read for patient-eu-002.",
    links: [
      ["Consent screen", "web/src/app/consent/page.tsx"],
      ["Mutation API", "services/consent-service/chex_consent/main.py"],
      ["Publisher", "services/consent-service/chex_consent/opal_publish.py"],
      ["Revision tests", "services/consent-service/tests/test_consent.py"],
      ["Publisher tests", "services/consent-service/tests/test_opal_publish.py"],
      ["Receiver probe", "scripts/observe_receiver.py"],
      ["Receiver tests", "scripts/test_receiver_observation.py"],
    ],
  },
  {
    name: "Audit and key erasure",
    scope: "Go · local key files and JSON Lines",
    behavior: "The gateway derives a tenant-specific pseudonym for audit events and encrypts a subject reference. Tenant erasure removes key material and persists a marker. It cannot delete upstream FHIR records or copies held elsewhere.",
    check: "Inspect TestGetPatientAuditOmitsRawSubject and TestCryptoShred. A later read for a shredded tenant returns HTTP 410. The browser activity view has no access to this audit sink.",
    links: [
      ["Audit writer", "services/gateway/internal/audit/sink.go"],
      ["Tenant key store", "services/gateway/internal/crypto/keystore.go"],
      ["Admin checks", "services/gateway/internal/adminauth/auth.go"],
      ["Pseudonym tests", "services/gateway/internal/crypto/keystore_test.go"],
      ["Audit and erasure tests", "services/gateway/internal/handlers/handlers_test.go"],
      ["File path tests", "services/gateway/internal/pathsafe/segment_test.go"],
    ],
  },
  {
    name: "Model oversight",
    scope: "Python stub · no clinical model",
    behavior: "The service registers and retrieves model metadata. A triage request creates an in-memory decision with a fixed 0.72 score and review required. The service supports approval and rejection. The web example stops at pending review.",
    check: "Trace test_triage_requires_human_oversight from pending to approved. Inspect the separate reject handler in main.py. The test covers approval and makes no clinical accuracy claim.",
    links: [
      ["Review screen", "web/src/app/ai-triage/page.tsx"],
      ["Gateway client", "services/gateway/internal/aigov/client.go"],
      ["Model and decision API", "services/ai-governance/chex_ai_governance/main.py"],
      ["Oversight tests", "services/ai-governance/tests/test_main.py"],
    ],
  },
  {
    name: "Copies and shift review",
    scope: "Browser · synthetic histories",
    behavior: "One gateway response says nothing about copies already sent. The handoff combines the shift timeline with evidence from North and South. The recipient model distinguishes conflicting accounts from an acknowledgement or a different copy.",
    check: "Compare 09:03 and 09:10 in the shift tests. A later denial cannot erase earlier access. The Lean recipient model checks selected follow-up rules against generated cases.",
    links: [
      ["Recipient model", "web/src/lib/recipient-followup.ts"],
      ["Recipient specification", "web/formal/RecipientFollowup.lean"],
      ["Handoff model", "web/src/components/clinical/shift-handoff.ts"],
      ["Recipient tests", "web/tests/unit/recipient-followup.test.mjs"],
      ["Handoff tests", "web/tests/unit/shift-handoff.test.mjs"],
    ],
  },
  {
    name: "Timing and pilot costs",
    scope: "Browser · illustrative assumptions",
    behavior: "The director compares checklist and software timing against noon. Change volume, review time, hourly cost and pilot budget. A shadow pilot can stop on a disclosure failure even with favorable economics. The policy case separately compares staff time across offices.",
    check: "Follow the inline tests from a changed arrival time through the stop condition. These calculations estimate capacity under chosen assumptions. They do not measure realized savings.",
    links: [
      ["Deadline logic", "web/src/components/clinical/decision-room.tsx"],
      ["Cost and pilot controls", "web/src/components/clinical/decision-pilots.tsx"],
      ["Inline tests", "web/tests/e2e/inline.spec.ts"],
      ["Timing and decision tests", "web/tests/e2e/decision-room.spec.ts"],
    ],
  },
  {
    name: "Stack and verification",
    scope: "Local CLI · Docker Compose",
    behavior: "The stack starts a gateway, two HAPI stores with PostgreSQL, OPA, OPAL and three Python services. Startup prepares development credentials. The OPAL profile documents remaining gaps including unsigned bundles. Teardown retains volumes by default.",
    check: "Read ./scripts/verify.sh for service checks without Docker. With a local synthetic stack, demo.sh and adversarial.sh exercise cooperation and refusals and reset erasure markers. The browser runs none of these commands.",
    links: [
      ["Compose topology", "deploy/docker-compose.yml"],
      ["Startup", "scripts/run-dev.sh"],
      ["OPAL settings check", "scripts/check-opal-hardening.sh"],
      ["Service verification", "scripts/verify.sh"],
      ["Receiver regression tests", "scripts/test_receiver_observation.py"],
      ["Runtime scenarios", "scripts/demo.sh"],
      ["Denial scenarios", "scripts/adversarial.sh"],
      ["Teardown", "scripts/teardown-dev.sh"],
    ],
  },
  {
    name: "Rule publication",
    scope: "Exchange owns rules · mirror distributes",
    behavior: "The exchange owns Rego and tests. Its sync command can write and push a deployment bundle to healthcare-policy. OPAL tracks the mirror. Consent arrives on a separate data path. The mirror demo’s Technical section examines the publication checks.",
    check: "Inspect the sync script without running it. Compare the local stamp with the named publication. Set CHEX_PORTFOLIO_MIRROR_PATH to a trusted mirror checkout before running ./scripts/check-portfolio-cross-repo.sh or the check skips.",
    links: [
      ["Publication script", "scripts/sync-policy-repo.sh"],
      ["Stamp check", "scripts/check-policy-sync.sh"],
      ["Bundle comparison", "scripts/lib/policy_bundle.py"],
      ["Publication tests", "scripts/test_policy_publication.py"],
      ["Cross-repo verification", "scripts/check-portfolio-cross-repo.sh"],
      ["Mirror · governance", "scripts/check-mirror-governance.sh", "policy"],
    ],
  },
];

export const policyFeatures: Feature[] = [
  {
    name: "File comparison",
    scope: "Browser · illustrative comparison",
    behavior: "The mirror hashes the concatenated bytes of sorted deployment files. The stronger check binds each filename to its Git blob. This example compares the two inputs directly. The publication exercise above also computes SHA-256. Git and Lean run separately.",
    lab: "inventory",
    check: "In the mirror run ./scripts/verify.sh --test-publication ../Healthcare-Data-Exchange with a trusted full checkout. It adds an empty file in an isolated copy and checks the rejection.",
    links: [
      ["Digest inputs", "scripts/lib/portfolio.sh"],
      ["Lean file comparison", "scripts/formal/Publication.lean"],
      ["Governance checks", "scripts/check-mirror-governance.sh"],
      ["Mutation tests", "scripts/test-canonical-publication.sh"],
    ],
  },
  {
    name: "Published access rule",
    scope: "Mirror · OPA deployment artifact",
    behavior: "authz.rego reads data.consent for the subject and purpose. A nonempty exchange-purpose code must be T-TREAT, T-IAS or T-HCO. A qualifying regional read allows five patient keys. A permitted cross-region derivative read allows only id and resourceType.",
    check: "Check allow first. On approval, inspect exception_label and min_necessary_fields. Read deny_reason only for refusals. Compare revoked consent, an invalid code and a residency denial in the exchange tests. Rule edits and Rego tests belong in the exchange repository.",
    links: [
      ["Mirror · deployed rule", "authz.rego"],
      ["Exchange · source", "policy/authz.rego", "exchange"],
      ["Exchange · policy tests", "policy/authz_test.rego", "exchange"],
      ["Exchange · model comparison", "scripts/check-opa-consent.sh", "exchange"],
    ],
  },
  {
    name: "Bundle ownership",
    scope: "Mirror · local validation",
    behavior: "The .manifest must declare exactly one root, chex. That keeps separately delivered consent outside this bundle. The gate requires nonempty authz.rego and rejects test rules and tracked nested policy files.",
    check: "Review the broadened roots, duplicate key and nested file fixtures in the mutation tests. Follow checkRoots into the Lean predicate. The check concerns the bundle’s declared scope.",
    links: [
      ["Deployment manifest", ".manifest"],
      ["Root predicate", "scripts/formal/Publication.lean"],
      ["File restrictions", "scripts/check-mirror-governance.sh"],
      ["Manifest mutations", "scripts/test-canonical-publication.sh"],
    ],
  },
  {
    name: "Revision and trust",
    scope: "Mirror · local and source-backed validation",
    behavior: "The canonical pointer names the exchange, a 40-digit hexadecimal commit and the 64-digit SHA-256 digest. Lean rejects ambiguous fields. Without a source checkout, matching the computed digest proves neither ancestry nor the names of the files.",
    check: "Compare ./scripts/verify.sh with ./scripts/verify.sh --compare ../Healthcare-Data-Exchange. With source comparison, the commit must be an ancestor of the trusted HEAD and the regular deployable files must match the named policy tree by filename and blob.",
    links: [
      ["Canonical pointer", ".harness/canonical-pointer"],
      ["Parser and Lean checks", "scripts/formal/Publication.lean"],
      ["Verification entry point", "scripts/verify.sh"],
      ["Source comparison tests", "scripts/test-canonical-publication.sh"],
    ],
  },
  {
    name: "Publication workflow",
    scope: "Exchange publishes · mirror verifies",
    behavior: "The exchange’s sync script can push deployable Rego and record a publication. The mirror workflow fetches canonical history and runs verification plus mutation tests. OPAL can follow the published bundle independently of a gateway release.",
    check: "Read the sync script without running it. Trace the exchange stamp to the mirror pointer and its named commit. The exchange cross-repository check also compares the working policy and requires CHEX_PORTFOLIO_MIRROR_PATH.",
    links: [
      ["Exchange · publication", "scripts/sync-policy-repo.sh", "exchange"],
      ["Exchange · cross-check", "scripts/check-portfolio-cross-repo.sh", "exchange"],
      ["Exchange · publication tests", "scripts/test_policy_publication.py", "exchange"],
      ["Mirror · CI workflow", ".github/workflows/portfolio-verify.yml"],
      ["Mirror · mutation tests", "scripts/test-canonical-publication.sh"],
    ],
  },
  {
    name: "Repository checks",
    scope: "Mirror · CLI and CI",
    behavior: "The verify wrapper checks repository structure, a placeholder canary, deployment governance and tracked text for home paths and selected email patterns. The mirror’s adversarial command is a stub. These checks cannot establish runtime enforcement.",
    check: "Run ./scripts/verify.sh from the mirror with Git, Bash, Python and Elan. Inspect the separate CI mutation step for changed roots and file inventories. Use exchange runtime probes for service behavior.",
    links: [
      ["Verification options", "scripts/verify.sh"],
      ["CLI argument tests", "scripts/test-verify-cli.sh"],
      ["Verification sequence", "scripts/harness/verify.sh"],
      ["Structure check", "scripts/check-harness.sh"],
      ["Placeholder check", "scripts/check-stub-canary.sh"],
      ["Public text check", "scripts/check-public-pii.sh"],
      ["Adversarial stub", "scripts/harness/adversarial.sh"],
      ["CI regression cases", "scripts/test-canonical-publication.sh"],
    ],
  },
  {
    name: "Receiver evidence",
    scope: "Exchange integration · outside the mirror",
    behavior: "A publication record says nothing about which receiver activated it. Consent arrives on an independent OPAL data path. The exchange probe checks the installed policy bytes, exact consent revision and value, then a gateway response for one synthetic subject.",
    check: "Compare the rejection and grant requirements in Receiver.lean. A 403 alone does not identify the consent revision. The fictional shift and copy reports cannot establish live delivery to any receiver.",
    links: [
      ["Exchange · receipt and revision", "services/consent-service/chex_consent/main.py", "exchange"],
      ["Exchange · receiver contract", "scripts/formal/Receiver.lean", "exchange"],
      ["Exchange · runtime probe", "scripts/observe_receiver.py", "exchange"],
      ["Exchange · probe tests", "scripts/test_receiver_observation.py", "exchange"],
      ["Exchange · shift tests", "web/tests/unit/operator.test.mjs", "exchange"],
    ],
  },
];
