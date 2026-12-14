"use client";

import { useState } from "react";
import { createPractice, type DemoActivity, type DemoPurpose } from "@/lib/demo";
import type { CredentialProfile } from "@/lib/api";
import { Source } from "./source-trace";
import styles from "./practice.module.css";

const lookups = [
  ["EU preferred ID", { identifier: "urn:ehds:patient:eu-001" }],
  ["US preferred ID", { identifier: "urn:tefca:patient:us-001" }],
  ["Jean · EU subject", { subject: "patient-eu-002" }],
  ["James · US subject", { subject: "patient-us-002" }],
  ["Unregistered ID", { identifier: "urn:example:missing" }],
] as const;

export function AccessPractice() {
  const [desk, setDesk] = useState(createPractice);
  const [lookup, setLookup] = useState(0);
  const [subject, setSubject] = useState("");
  const [matched, setMatched] = useState("");
  const [caller, setCaller] = useState<CredentialProfile>("eu-visiting");
  const [purpose, setPurpose] = useState<DemoPurpose>("research");
  const [reads, setReads] = useState<string[]>([]);
  const [activity, setActivity] = useState<DemoActivity[]>([]);
  const [pending, setPending] = useState(false);
  const [review, setReview] = useState("");
  const grant = desk.granted(subject, purpose);
  function clearReads() {
    setReads([]);
    setPending(false);
  }
  function clearMatch() {
    clearReads();
    setSubject("");
    setMatched("");
    setReview("");
  }
  function reset() {
    clearMatch();
    setDesk(createPractice());
    setLookup(0);
    setCaller("eu-visiting");
    setPurpose("research");
    setActivity([]);
  }
  function resolve() {
    const match = desk.resolve(lookups[lookup][1]);
    clearMatch();
    if (match.ok) {
      setSubject(String(match.data.subject));
      setMatched(String(match.data.subject) + " · " + match.data.home_jurisdiction);
    } else setMatched(match.status + " · " + match.error);
    setActivity(desk.activity());
  }
  function read() {
    const result = desk.read(subject, purpose, caller);
    const message = result.ok ? Object.keys(result.data.patient as object).join(", ") : result.error;
    setReads([...reads.slice(-1), result.status + " · " + (grant ? "Granted" : "Revoked") + " · " + message]);
    setPending(false);
    setActivity(desk.activity());
  }
  function change() {
    if (desk.change(subject, purpose, !grant).ok) {
      setPending(true);
      setActivity(desk.activity());
    }
  }
  function oversight() {
    const result = desk.oversight(subject);
    setReview(result.ok ? String(result.data.status) + " · Fixed example. No clinical model ran." : result.error);
    setActivity(desk.activity());
  }
  return <section data-practice="exchange" className={styles.practice} aria-label="Access practice">
    <div className={styles.title}>
      <h2>Does a consent change alter the next read?</h2>
      <button type="button" onClick={reset}>Reset access practice</button>
    </div>
    <p>Resolve a synthetic identity, read once, then change consent and repeat. Only this exercise changes. Closing Technical resets it.</p>
    <div className={styles.grid}>
      <div>
        <div className={styles.pair}>
          <label>1 · Lookup example
            <select value={lookup} onChange={e => { clearMatch(); setLookup(Number(e.target.value)); }}>
              {lookups.map(([label], i) => <option key={label} value={i}>{label}</option>)}
            </select>
          </label>
          <button type="button" className={styles.primary} onClick={resolve}>Resolve identity</button>
        </div>
        <div aria-live="polite" className={styles.readout}>
          {matched || Object.values(lookups[lookup][1])[0]}
        </div>
        <div className={styles.pair}>
          <label>2 · Caller profile
            <select disabled={!subject} value={caller} onChange={e => { clearReads(); setCaller(e.target.value as CredentialProfile); }}>
              <option value="eu-visiting">EU visiting team</option>
              <option value="eu-home">EU home team</option>
              <option value="us-home">US home team</option>
              <option value="us-clinician">US clinician</option>
            </select>
          </label>
          <label>Use of record
            <select disabled={!subject} value={purpose} onChange={e => { clearReads(); setPurpose(e.target.value as DemoPurpose); }}>
              <option value="research">Research</option>
              <option value="treatment">Treatment</option>
              <option value="derivative">Derivative</option>
            </select>
          </label>
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} disabled={!subject || (!!reads.length && !pending)} onClick={read}>
            {reads.length ? "Repeat read" : "Read record"}
          </button>
          <button type="button" disabled={!reads.length || pending} onClick={change}>
            {grant ? "Revoke consent" : "Grant consent"}
          </button>
        </div>
        <div aria-live="polite" className={styles.reads}>
          {reads.map((message, i) => <p key={i}><strong>{i ? "After" : "Before"} · </strong>{message}</p>)}
          {pending && <p>Consent {grant ? "granted" : "revoked"}. Repeat the same read to see the effect.</p>}
        </div>
      </div>
      <div className={styles.log}>
        <h3>Activity · {activity.length} of 30 recent events</h3>
        {!activity.length && <p>Try the EU identifier first. Research starts revoked. Then switch to the US home team to test whether a grant is enough.</p>}
        <div aria-live="polite">
          {activity.slice(0, 4).map(entry => <div key={entry.id} className={styles.event}>
            <strong>{entry.title}</strong> · {entry.detail}
          </div>)}
        </div>
        {activity.length > 4 && <details><summary>Earlier events ({activity.length - 4})</summary>
          {activity.slice(4).map(entry => <div key={entry.id} className={styles.event}>{entry.title} · {entry.detail}</div>)}
        </details>}
        <button type="button" disabled={!subject} onClick={oversight}>Try oversight stub</button>
        <p aria-live="polite">{review}</p>
      </div>
    </div>
    <div className={styles.links}>
      <Source file="web/src/lib/demo.ts" label="Session operations" />
      <Source file="web/tests/unit/api.test.mjs" label="Isolation and parity tests" />
      <Source file="web/tests/e2e/practice.spec.ts" label="Workflow tests" />
    </div>
  </section>;
}
