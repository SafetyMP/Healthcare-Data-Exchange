import { ArrowUpRight, GitBranch } from "lucide-react";
import styles from "./source-trace.module.css";

const projects = {
  exchange: "Healthcare-Data-Exchange",
  policy: "healthcare-policy",
};

type Project = keyof typeof projects;

export function Source({ project = "exchange", file, label }: { project?: Project; file?: string; label?: string }) {
  const repo = projects[project];
  const url = "https://github.com/SafetyMP/" + repo + (file ? "/blob/main/" + file : "");
  return <a href={url} target="_blank" rel="noopener noreferrer">
    <span>{label ?? (file ? file.split("/").at(-1) : "GitHub · " + repo)}</span>
    <ArrowUpRight size={15} aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
  </a>;
}

function FieldSources() {
  return <>
    <div>
      <h3>01 · Browser request</h3>
      <p><code>reviewRequest</code> passes the synthetic requester, purpose and consent to <code>previewPatient</code>. A hold skips the read.</p>
      <Source file="web/src/components/clinical/decision-checks.tsx" />
      <Source file="web/src/lib/demo.ts" />
      <Source file="web/tests/unit/demo-inputs.property.test.mjs" />
    </div>
    <div>
      <h3>02 · Field projection</h3>
      <p><code>projectFields</code> returns the proposed keys in order if every key is allowed. One disallowed key returns <code>[]</code>.</p>
      <Source file="web/src/lib/packet-projection.ts" />
      <Source file="web/formal/Packet.lean" />
      <Source file="web/formal/check-packets.mjs" />
    </div>
    <div>
      <h3>03 · Connected gateway</h3>
      <p>In the separate Go service, <code>GetPatient</code> authenticates callers and uses the policy’s field list. Browser trials never call it.</p>
      <Source file="services/gateway/internal/handlers/handlers.go" />
      <Source file="policy/authz.rego" label="policy/authz.rego" />
      <Source file="services/gateway/internal/handlers/disclosure_test.go" />
    </div>
  </>;
}

function PolicySources() {
  return <>
    <div>
      <h3>01 · Browser evidence</h3>
      <p><code>assessObservations</code> matches gateway, team, patient and purpose in (09:00, 09:10] UTC. A matching 200 or any returned field overrides a denial.</p>
      <Source file="web/src/components/clinical/operator-model.ts" />
      <Source file="web/src/components/clinical/operator-timeline.tsx" />
      <Source file="web/tests/unit/operator.test.mjs" />
    </div>
    <div>
      <h3>02 · Exchange rule</h3>
      <p>In the connected service, <code>consent_ok</code> reads <code>data.consent</code> by subject and purpose. Consent updates travel separately from rule changes.</p>
      <Source file="policy/authz.rego" label="policy/authz.rego" />
      <Source file="policy/authz_test.rego" />
      <Source file="services/gateway/internal/handlers/handlers.go" />
    </div>
    <div>
      <h3>03 · Published mirror</h3>
      <p>The mirror checks the rule inventory against a canonical checkout. A publication match cannot establish which version a receiver used.</p>
      <Source project="policy" file="authz.rego" label="Mirror · authz.rego" />
      <Source project="policy" file="scripts/check-mirror-governance.sh" />
      <Source project="policy" file="scripts/test-canonical-publication.sh" />
    </div>
  </>;
}

export function SourceTrace({ project, result }: { project: Project; result?: string }) {
  return <aside className={styles.trace} aria-label="Developer trace" data-project={project}>
    <div className={styles.top}>
      <h2><GitBranch aria-hidden size={19} /> Developer trace</h2>
      <div>
        <Source project={project} />
        {project === "policy" && <Source />}
      </div>
    </div>
    {result && <div className={styles.result} aria-live="polite">
      <strong>Simulated trial</strong> <code>{result}</code>
    </div>}
    <div className={styles.steps}>
      {project === "policy" ? <PolicySources /> : <FieldSources />}
    </div>
  </aside>;
}
