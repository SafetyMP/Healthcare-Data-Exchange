"use client";

import { useEffect, useRef, useState } from "react";
import { assessRecipientFollowup, type Delivery, type RecipientReply } from "@/lib/recipient-followup";
import styles from "./recipient-followup.module.css";

const notice = { revision: "W-02", purpose: "research", effectiveAt: 20 };
const deliveries: readonly Delivery[] = [
  { recipient: "Study intake", packet: "PACK-R1", purpose: "research", deliveredAt: 10 },
  { recipient: "Registry team", packet: "PACK-R2", purpose: "research", deliveredAt: 12 },
];
const intake = { ...deliveries[0], revision: notice.revision, recordedAt: 24, kind: "restriction-reported" } as const;
const registry = { ...deliveries[1], revision: notice.revision, recordedAt: 25 } as const;
const received = { ...registry, kind: "notice-received" } as const;
const restricted = { ...registry, kind: "restriction-reported" } as const;
const variants = {
  acknowledged: { label: "One team acknowledges the notice", replies: [intake, received] },
  wrong: { label: "One reply names a different packet", replies: [intake, { ...restricted, packet: "PACK-R3" }] },
  conflict: { label: "One team sends two updates", replies: [intake, restricted, { ...registry, kind: "still-in-use" }] },
  matched: { label: "Both teams send a handling report", replies: [intake, restricted] },
} as const satisfies Record<string, { label: string; replies: readonly RecipientReply[] }>;

const stateLabels = {
  unobserved: "No matching disposition observed",
  acknowledged: "Acknowledged only",
  "restriction-reported": "Restriction reported",
  "still-in-use": "Research use still reported",
  conflicting: "Conflicting reports",
};
const actions = {
  "request-disposition": "Ask for the status of the exact packet",
  "reconcile-use": "Reconcile the recipient’s reports with its privacy owner",
  "review-retention": "Ask the privacy owner to review retention",
  close: "Close the case because the gateway denied access",
} as const;
const owners = {
  "request-disposition": "Exchange steward",
  "reconcile-use": "Recipient privacy owner",
  "review-retention": "Privacy lead",
} as const;
const quotes = {
  "notice-received": "We received the withdrawal notice.",
  "restriction-reported": "We marked this packet restricted for research use.",
  "still-in-use": "This packet is still in the research workspace and in use.",
};
type Answer = keyof typeof actions;
type Variant = keyof typeof variants;

export function RecipientFollowupCase() {
  const [variant, setVariant] = useState<Variant>("acknowledged");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const question = useRef<HTMLHeadingElement>(null);
  const outcome = useRef<HTMLHeadingElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const replies = variants[variant].replies;
  const firstReply = replies[1];
  const rows = assessRecipientFollowup(notice, deliveries, replies);
  const priority = rows.some(row => row.next === "reconcile-use") ? "reconcile-use" :
    rows.some(row => row.next === "request-disposition") ? "request-disposition" : "review-retention";

  useEffect(() => { title.current?.focus(); }, []);

  useEffect(() => {
    if (step === 2) question.current?.focus();
    if (step === 3) outcome.current?.focus();
  }, [step]);

  function reset() { setStep(1); setAnswer(null); }
  function download() {
    const text = [
      "SYNTHETIC · Research withdrawal follow-up · W-02",
      "A new gateway read was denied in this exercise. This does not pull back an earlier copy.",
      ...rows.map(row => `${row.recipient} · ${row.packet}: ${stateLabels[row.status]}. ${actions[row.next]}. Next owner: ${owners[row.next]}.`),
      "No deletion, retention decision, or closure verified. Nothing was transmitted.", "",
    ].join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "synthetic-withdrawal-followup.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const packet = <ul className={styles.replies} aria-label="Fictional recipient replies">
    {replies.map(reply => <li key={`${reply.recipient}-${reply.packet}-${reply.kind}`}>
      <strong>{reply.recipient} · {reply.packet}</strong><p>“{quotes[reply.kind]}”</p><small>Withdrawal revision {reply.revision} · Research</small>
    </li>)}
  </ul>;

  return <section id="recipient-followup" className={styles.section} aria-labelledby="recipient-followup-title">
    <header data-case-opening="recipient">
      <p className={styles.kicker}>You are the exchange steward · Synthetic case</p>
      <h1 id="recipient-followup-title" ref={title} tabIndex={-1}>Who still owes a reply after withdrawal?</h1>
      <p>Anna withdrew research permission. The gateway blocked a new request, but two teams already had copies. Closing the case too soon could leave a copy in use. Read both replies and tell the privacy lead where to follow up before the next study review.</p>
    </header>
    <div className={styles.desk}>
      <ol className={styles.progress} aria-label="Follow-up steps">
        {["Read replies", "Make the call", "Check the handoff"].map((label, i) => <li key={label} aria-current={step === i + 1 ? "step" : undefined}>{i + 1}. {label}</li>)}
      </ol>
      <dl className={styles.fact}>
        <div><dt>Earlier deliveries</dt><dd>PACK-R1 to Study intake · PACK-R2 to Registry team</dd></div>
        <div><dt>Withdrawal W-02</dt><dd>Research permission withdrawn; a new read was denied.</dd></div>
      </dl>
      {step === 1 && <div className={styles.preview}><b>First reply to the steward · {firstReply.recipient} · {firstReply.packet}</b><p>“{quotes[firstReply.kind]}”</p></div>}
      <button ref={first} hidden={step !== 1} className={styles.primary} type="button" onClick={() => setStep(2)}>Read the replies</button>
      <div className={styles.label}><label htmlFor="recipient-reply-set">Recipient replies</label>
        <select id="recipient-reply-set" value={variant} onChange={event => { setVariant(event.target.value as Variant); reset(); }}>
          {Object.entries(variants).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
        </select>
      </div>
      {step === 2 && <form onSubmit={event => { event.preventDefault(); if (answer) setStep(3); }}>
        <h3 ref={question} tabIndex={-1}>What would you do next?</h3>
        {packet}
        <fieldset><legend>First action for the privacy lead</legend>
          {Object.entries(actions).map(([key, label]) => <label className={styles.answer} key={key}>
            <input type="radio" name="withdrawal-action" value={key} required checked={key === answer} onChange={() => setAnswer(key as Answer)} />{label}
          </label>)}
        </fieldset>
        <button className={styles.primary} type="submit">Check my handoff</button>
      </form>}
      {step === 3 && <section className={styles.outcome} aria-labelledby="recipient-outcome-title">
        <h3 id="recipient-outcome-title" ref={outcome} tabIndex={-1}>Recipient action list</h3>
        <p><strong>{answer === priority ? "Your handoff fits the evidence." : "Keep the recipient follow-up open."}</strong>{" "}
          Denying a new read does not pull back an earlier copy. A handling report is not proof of deletion.</p>
        <ul className={styles.replies}>{rows.map(row => <li key={`${row.recipient}-${row.packet}`}>
          <strong>{row.recipient} · {row.packet}</strong><p>{stateLabels[row.status]} — {actions[row.next]}.</p>
          <small>Next owner: {owners[row.next]}</small>
        </li>)}</ul>
        <details><summary>Review the replies</summary>{packet}</details>
        <details><summary>How would we test this against the current process?</summary><p>Compare this action list with a per-recipient privacy ticket using the same deliveries and replies. Measure missed recipients, unsupported closure and time to a usable handoff. Keep the ticket if it is as reliable and takes less work. No pilot results are available.</p></details>
        <div className={styles.controls}><button className={styles.primary} type="button" onClick={download}>Download follow-up note</button>
          <button className={styles.secondary} type="button" onClick={() => { reset(); requestAnimationFrame(() => first.current?.focus()); }}>Try these replies again</button></div>
        <small>Nothing was sent. No record, consent setting, or recipient system was changed.</small>
      </section>}
    </div>
  </section>;
}
