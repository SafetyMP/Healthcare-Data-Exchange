"use client";

import { useState } from "react";
import type { FileId } from "./decision-checks";
import { assessObservations, clock, observations, shift } from "./operator-model";
import { briefAt, handoffTimes, type HandoffTime } from "./shift-handoff";
import { recipientRows, type Variant } from "./recipient-examples";
import styles from "./decision-room.module.css";

const owner = {
  "request-disposition": "Study coordinator",
  "review-retention": "Records manager",
  "reconcile-use": "Privacy lead",
};
const copyActions = {
  "request-disposition": "Check how the copy was handled",
  "review-retention": "Check storage after use stops",
  "reconcile-use": "Resolve conflicting accounts of use",
};
const action = {
  verify: "Request a matching check",
  confirm: "Confirm one refusal to Anna",
  escalate: "Investigate the earlier release",
};

export function useRecipient() {
  const [variant, setVariant] = useState<Variant>("acknowledged");
  const [selected, setSelected] = useState("");
  return { variant, setVariant, selected, setSelected };
}

export function Recipient({ variant, setVariant, selected, setSelected }: ReturnType<typeof useRecipient>) {
  const registry = recipientRows(variant)[1];
  return <details className={styles.followup}>
    <summary>What if another team already had a copy?</summary>
    <p>In a separate exercise, the registry already received copy R2 before Anna changed her mind. New requests are blocked. You own the follow-up. Change what the office says and decide who should act.</p>
    <div role="group" aria-label="Registry report">
      {(["acknowledged", "wrong", "conflict", "matched"] as const).map(id =>
        <button key={id} type="button" aria-pressed={variant === id} onClick={() => { setVariant(id); setSelected(""); }}>
          {{ acknowledged: "Notice received", wrong: "Different copy", conflict: "Two accounts", matched: "Use stopped" }[id]}
        </button>)}
    </div>
    <p aria-live="polite"><strong>Registry office · </strong>{{ acknowledged: "“We received your notice about R2.”", wrong: "“We stopped using R3.”", conflict: "The coordinator reports that use of R2 stopped. An analyst says it continues.", matched: "“We stopped using R2 for research.”" }[variant]}</p>
    <div role="group" aria-label="Assign registry follow-up">
      {Object.entries(owner).map(([id, name]) =>
        <button key={id} type="button" aria-pressed={selected === id} onClick={() => setSelected(id)}>{name}</button>)}
    </div>
    <p aria-live="polite">{selected ? <><strong>{selected === registry.next ? "Assigned in this exercise" : "Redirect the follow-up"} · {owner[registry.next]}</strong><br />
      {copyActions[registry.next]}. {registry.status === "unobserved" ? "R3 tells you nothing about R2." :
      registry.status === "acknowledged" ? "Receipt says nothing about use." : registry.status === "conflicting" ? "Both accounts need review." : "A reported stop cannot establish deletion."}</> :
      "Choose an owner to see what they still need to establish."}</p>
  </details>;
}

export function useBriefing() {
  const [cutoff, setCutoff] = useState<HandoffTime>(543);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  function clear() { setChoices({}); setSubmitted(false); }
  return { cutoff, setCutoff, choices, setChoices, submitted, setSubmitted, clear };
}

export function Briefing({ file, review }: { file: FileId; review: ReturnType<typeof useBriefing> }) {
  const { cutoff, setCutoff, choices, setChoices, submitted, setSubmitted, clear } = review;
  const { copies, items } = briefAt(cutoff);
  const service = assessObservations({ ...shift, cutoff }, observations[file].filter(row => row.at <= cutoff));
  const rows = [
    { name: "Records service", text: service.access ? clock(service.access.at) + " · The service released " + service.access.fields + " details." :
        service.denied ? clock(service.denied.at) + " · The service refused this request for lack of permission." :
        "No matching response by " + clock(cutoff) + ".",
      expected: service.action, options: action, task: action[service.action],
      owner: service.denied && !service.access ? "Privacy lead" : "Service owner",
      reason: service.access ? "Trace the permission used. A later refusal cannot undo the release." :
        service.denied ? "Limit your answer to this team, time and request." : "Ask for a response about Anna and this team after 09:00." },
    ...copies.map((copy, i) => ({
      name: copy.recipient,
      text: copy.next === "request-disposition" ? "09:02 · The office received the notice. Its reply ends there." :
        copy.next === "review-retention" ? "09:03 · The office says it stopped using the copy." :
        "09:07 · The office now gives conflicting answers. The analyst reports continued use after the coordinator reported a stop at 09:03.",
      expected: copy.next, options: copyActions, task: copyActions[copy.next],
      owner: copy.next === "request-disposition" ? owner[copy.next] : "Privacy lead",
      reason: items[i + 1].note,
    })),
  ];
  const matched = rows.filter(row => choices[row.name] === row.expected).length;
  return <details className={styles.followup}>
    <summary>What about copies already sent?</summary>
    <p>Two offices received copies before 09:00. Refusing new requests cannot tell you what happened to those copies. Prepare the next shift’s instructions using file {file.toUpperCase()} and both offices’ replies. Rewinding clears the briefing.</p>
    <div role="group" aria-label="Replies received by">
      {handoffTimes.map(time => <button type="button" key={time} aria-pressed={cutoff === time}
        onClick={() => { setCutoff(time); clear(); }}>By {clock(time)}</button>)}
    </div>
    <section className={styles.compare} aria-label="Assign next steps">
      {rows.map(row => <article key={row.name}>
        <h3>{row.name}</h3><p>{row.text}</p>
        <label>Next step for {row.name}
          <select value={choices[row.name] ?? ""} onChange={e => {
            setChoices({ ...choices, [row.name]: e.target.value }); setSubmitted(false);
          }}>
            <option value="">Choose a task</option>
            {Object.entries(row.options).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
      </article>)}
    </section>
    <button type="button" disabled={rows.some(row => !choices[row.name])} onClick={() => setSubmitted(true)}>Build my briefing</button>
    <div aria-live="polite">
      {submitted && <section aria-label="Corrected briefing">
        <h3>{clock(cutoff)} · {matched} of 3 assignments fit the evidence</h3>
        <ul>{rows.map(row => <li key={row.name}>
          <b>{choices[row.name] === row.expected ? "Keep" : "Revise"} · {row.name} · {row.owner}</b>
          <p>{row.task}. {row.reason}</p>
        </li>)}</ul>
        <p>These are the supported instructions. Nothing was sent. No one has established deletion.</p>
      </section>}
    </div>
  </details>;
}
