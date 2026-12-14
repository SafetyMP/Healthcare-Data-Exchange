"use client";

import { ExploreButton, FeatureExplorer } from "./feature-explorer";
import { SourceTrace } from "./source-trace";

import { useState } from "react";
import { previewPatient } from "@/lib/demo";
import { packetFields, projectPacket, requestedFields, type PacketPlan } from "./case-evidence";
import { assessObservations, clock, observations, shift, type Observation, type OperatorRoute } from "./operator-model";
import styles from "./decision-room.module.css";

export const queue = [
  { purpose: "research", requester: "eu-visiting", team: "EU study team", task: "Check the study’s age requirement", id: "DX-105" },
  { purpose: "treatment", requester: "us-home", team: "US care team", task: "Find the matching intake form", id: "DX-106" },
  { purpose: "derivative", requester: "us-clinician", team: "US clinician", task: "Find Anna on a second list", id: "DX-104" },
] as const;

type Profile = typeof queue[number]["requester"];
export function reviewRequest(item: typeof queue[number], plan: PacketPlan, granted: boolean, requester: Profile = item.requester) {
  const { purpose } = item;
  const requested = requestedFields[purpose];
  const trial = plan === "hold" ? null : previewPatient("patient-eu-001", purpose, requester, granted);
  const values = trial?.ok ? trial.data.patient as Record<string, unknown> : {};
  const allowed = Object.keys(values);
  const packet = projectPacket(purpose, plan, allowed);
  const ready = requested.every(field => packet.includes(field));
  const outcome = !trial ? "Waiting for review" : !granted ? "Consent withdrawn" :
    !trial.ok ? "Blocked by regional rules" : ready ? ({ research: "Can check age", derivative: "Can check the list", treatment: "Can match intake" })[purpose] :
    packet.length ? "Number match only" : "Cannot share the name";
  const preview = packet.map(field => String(values[field]));
  const reason = !trial ? "No read attempted" : !trial.ok ? trial.error :
    trial.data.exception_label || "same region";
  return { ...item, requester, requested, packet, ready, outcome, plan, granted, preview, allowed,
    trace: trial ? trial.status + " · " + reason : String(reason) };
}

type Review = ReturnType<typeof reviewRequest>;
function ScopeTrace({ row, label }: { row: Review; label: string }) {
  return <article>
    <h3>{label} · {row.packet.length} prepared</h3>
    <p>{row.requester} · {row.purpose} · {row.granted ? "granted" : "withheld"}</p>
    <strong>{row.trace}</strong>
    <p>Proposed · {packetFields(row.purpose, row.plan).join(", ") || "none"}</p>
    <p>Allowed · {row.allowed.join(", ") || "none"}</p>
    <p>Prepared · {row.packet.join(", ") || "none"}</p>
  </article>;
}

export function ScopeCheck({ rows }: { rows: Review[] }) {
  const [index, setIndex] = useState(0);
  const [trial, setTrial] = useState("same");
  const row = rows[index];
  const other = reviewRequest(queue[index], trial === "request" ? "requested" : row.plan,
    trial === "consent" ? !row.granted : row.granted,
    trial === "region" ? row.requester === "eu-visiting" ? "us-home" : "eu-visiting" : row.requester);
  const proposed = packetFields(other.purpose, other.plan);
  const rejected = proposed.filter(field => !other.allowed.includes(field));
  const result = other.plan === "hold" ? "hold → preview skipped" :
    !other.allowed.length ? "read denied → []" :
    rejected.length ? "outside allowance [" + rejected.join(", ") + "] → []" :
    "projectFields → [" + other.packet.join(", ") + "]";
  return <section className={styles.lab} aria-label="Field comparison">
    <h2>Replay a request against the local rules</h2>
    <ExploreButton project="exchange" />
    <p>Anna’s record is in the EU. Keep the purpose fixed and change one input. This simulation never calls a live service or changes the queue.</p>
    <div className={styles.choices}>
      <label>Request to trace<select value={index} onChange={e => { setIndex(Number(e.target.value)); setTrial("same"); }}>
        {rows.map((item, i) => <option value={i} key={item.id}>{item.id} · {item.team}</option>)}
      </select></label>
      <label>Trial input<select value={trial} onChange={e => setTrial(e.target.value)}>
        <option value="same">Use the current decision</option>
        <option value="consent">Reverse permission</option>
        <option value="region">Switch to the {row.requester === "eu-visiting" ? "US home" : "EU visiting"} requester</option>
        <option value="request">Try every requested field</option>
      </select></label>
      <button type="button" onClick={() => setTrial("same")}>Reset trial</button>
    </div>
    <div className={styles.compare} aria-live="polite">
      <ScopeTrace label="Your decision" row={row} /><ScopeTrace label="Trial" row={other} />
    </div>
    <p>{other.plan === "hold" ? "A hold stops before the rule runs. Try every requested field or choose a smaller set above." :
      other.allowed.length && !other.packet.length ? "One forbidden detail blocks the whole proposal. Narrow the selection before trying again." :
      "Only proposed fields within the allowance can be prepared. This check cannot establish delivery."}</p>
    <SourceTrace project="exchange" result={other.id + " · " + other.requester + " · " + other.purpose + " / " + result} />
    <FeatureExplorer project="exchange" />
  </section>;
}

export type FileId = OperatorRoute["packet"];
const action = { confirm: "Confirm one denial", verify: "Obtain evidence", escalate: "Investigate access" };

export function EvidenceCheck({ file }: { file: FileId }) {
  const [team, setTeam] = useState(shift.team);
  const [result, setResult] = useState("");
  const base = observations[file];
  const additional: Observation = { ...observations.b[0], team, at: 549,
    fields: result === "leak" ? 1 : 0,
    reason: result === "region" ? "jurisdiction_mismatch" : "consent_required" };
  const before = assessObservations(shift, base);
  const after = assessObservations(shift, result ? [...base, additional] : base);
  return <section className={styles.lab} aria-label="Observation comparison">
    <h2>Test a response from the records service</h2>
    <ExploreButton project="policy" />
    <p>Use all of file {file.toUpperCase()}, even if the timeline is folded. Add a fictional 09:09 refusal. The published rule stays fixed. Which evidence changes the report?</p>
    <div className={styles.choices}>
      <label>Extra response<select value={result} onChange={e => setResult(e.target.value)}>
        <option value="">No extra response</option>
        <option value="deny">Consent refusal · no fields</option>
        <option value="region">Regional refusal · no fields</option>
        <option value="leak">Consent refusal · one field returned</option>
      </select></label>
      <label>Team on extra response<select value={team} disabled={!result} onChange={e => setTeam(e.target.value)}>
        <option>{shift.team}</option><option>Registry team</option>
      </select></label>
      <button type="button" onClick={() => { setTeam(shift.team); setResult(""); }}>Reset response</button>
    </div>
    <div aria-live="polite">
      <div className={styles.compare}>
        <article><h3>Original · {action[before.action]}</h3><p>After 09:00 through 09:10 UTC · {shift.team} · {shift.patient} · {shift.purpose}</p></article>
        <article><h3>Trial · {action[after.action]}</h3><p>{after.access ? "A matching release outweighs all refusals, even on a response marked denied." :
          after.denied ? "A matching refusal for missing consent returned no fields. It covers only that request." :
          "No matching response shows what happened to this team’s request."}</p></article>
      </div>
      <ul>{after.checks.map(row => <li key={row.at}><b>{clock(row.at)} · {row.finding}</b>
        <p>{row.team} · {row.status} · {row.reason} · {row.fields} returned</p></li>)}</ul>
    </div>
    <p>These checks cannot identify which rule version the service used. The trial leaves your report unchanged.</p>
    <SourceTrace project="policy" result={"File " + file.toUpperCase() + " · " + after.checks.length + " observations → " + after.action} />
    <FeatureExplorer project="policy" />
  </section>;
}
