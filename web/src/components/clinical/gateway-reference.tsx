"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Radio } from "lucide-react";
import { getHealth, getUSCapability } from "@/lib/api";
import styles from "./gateway-reference.module.css";

const tasks = [
  ["/identity", "Resolve an identifier", "Connected route", "Locate a subject and home region. A patient read requires separate authorization."],
  ["/patients", "Open patient access", "Connected route", "Choose a caller and purpose. Inspect the gateway decision and the fields it returned."],
  ["/consent", "Manage consent", "Admin write", "Use an admin token to change a grant. Repeat the same patient read to check the effect."],
  ["/ai-triage", "Inspect AI oversight", "Fixed-output stub", "Create a synthetic example pending human review. The service accepts review decisions separately. No model runs."],
  ["/activity", "Review activity limits", "Browser history only", "Gateway audit events stay on the server. This view explains the difference from the tab’s activity in demo mode."],
] as const;

function Probe({ metadata = false }: { metadata?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [observation, setObservation] = useState("Not checked");
  async function inspect() {
    setBusy(true);
    setObservation("Checking…");
    if (metadata) {
      const response = await getUSCapability();
      setObservation(response.ok
        ? "FHIR " + response.data.version + (response.data.draft ? " · Draft or experimental" : " · Statement received")
        : response.error);
    } else {
      const response = await getHealth();
      setObservation(!response.ok ? response.error : response.data?.status === "ok"
        ? "Gateway responded · HTTP " + response.status : "Unexpected gateway response.");
    }
    setBusy(false);
  }
  return <div>
    <button type="button" onClick={inspect} disabled={busy}>
      <Radio size={17} aria-hidden />{metadata ? "Read US FHIR metadata" : "Check gateway health"}
    </button>
    <p aria-live="polite" aria-atomic="true">{observation}</p>
  </div>;
}

export function GatewayReference() {
  return <div className={styles.home}>
    <header>
      <p>Healthcare Data Exchange / Local services</p>
      <h1>Gateway reference</h1>
      <p>Work with synthetic records only. These routes require the local stack. The gateway verifies caller credentials and checks policy before returning patient fields.</p>
    </header>
    <section className={styles.checks} aria-label="Read-only service checks">
      <div>
        <h2>Check the connection</h2>
        <p>Each check reads one endpoint. Neither verifies patient access, consent propagation or store health.</p>
      </div>
      <Probe /><Probe metadata />
    </section>
    <div className={styles.columns}>
      <nav aria-label="Gateway tasks">
        <h2>Work with the gateway</h2>
        {tasks.map(([href, title, maturity, description]) => <div className={styles.task} key={href}>
          <Link href={href}>{title} <ArrowRight size={16} aria-hidden /></Link>
          <span>{maturity}</span>
          <p>{description}</p>
        </div>)}
      </nav>
      <section className={styles.limits} aria-label="Service boundaries">
        <h2>What still needs verification</h2>
        <h3>Partial FHIR coverage</h3>
        <p>The US statement describes a Patient subset. Consent changes use a separate service. Observation examples are incomplete. This reference has no clinical certification.</p>
        <h3>Rule and consent delivery</h3>
        <p>OPAL distributes rules and consent separately. Compare the active rule, exact consent revision and read at one receiver. Other receivers need their own checks.</p>
        <h3>Operator-only controls</h3>
        <p>Tenant key erasure, audit review and policy publication remain outside this console. Key erasure cannot recall data previously released.</p>
        <div className={styles.links}>
          <a href="https://github.com/SafetyMP/Healthcare-Data-Exchange#run-the-reference-backend" target="_blank" rel="noopener noreferrer">Backend setup ↗</a>
          <a href="https://github.com/SafetyMP/Healthcare-Data-Exchange/blob/main/scripts/demo.sh" target="_blank" rel="noopener noreferrer">Receiving-gateway probe ↗</a>
          <a href="https://github.com/SafetyMP/Healthcare-Data-Exchange/blob/main/docs/operations/roadmap.md" target="_blank" rel="noopener noreferrer">Scope and roadmap ↗</a>
        </div>
      </section>
    </div>
  </div>;
}
