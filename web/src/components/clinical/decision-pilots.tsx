"use client";

import { useState } from "react";
import styles from "./decision-room.module.css";

const inputs = [
  ["volume", "Monthly requests", 1, 1000000],
  ["minutes", "Minutes freed per request", 0, 1440],
  ["rate", "Hourly staff cost ($)", 0, 10000],
  ["budget", "First-year pilot cost ($)", 0, 1000000000],
] as const;

export function usePilot() {
  const [values, setValues] = useState({ volume: "300", minutes: "2", rate: "60", budget: "14400" });
  const [method, setMethod] = useState("");
  const [failed, setFailed] = useState(false);
  return { values, setValues, method, setMethod, failed, setFailed };
}

const money = (amount: number) => "$" + amount.toLocaleString("en-US", { maximumFractionDigits: 2 });

export function Pilot({ values, setValues, method, setMethod, failed, setFailed, lesson }: ReturnType<typeof usePilot> & { lesson: string }) {
  const valid = inputs.every(([id, , min, max]) => values[id] !== "" && Number.isInteger(+values[id]) && +values[id] >= min && +values[id] <= max);
  const hours = +values.volume * 12 * +values.minutes / 60;
  const cents = Math.round(hours * +values.rate * 100);
  const delta = cents / 100 - +values.budget;
  return <details className={styles.followup}>
    <summary>Would a pilot pay for itself?</summary>
    <p><strong>Anna’s morning · </strong>{lesson}</p>
    <p>Test a year of faster reviews against today’s manual process. The time a patient waits can differ from staff minutes freed. Enter staff time only. Time saved frees staff for other work. Cash savings depend on spending less.</p>
    <div className={styles.choices}>
      {inputs.map(([id, label, min, max]) => <label key={id}>{label}
        <input type="number" required min={min} max={max} value={values[id]}
          onChange={e => setValues({ ...values, [id]: e.target.value })} />
      </label>)}
    </div>
    <div role="group" aria-label="Time saved per request">
      {[2, 4, 6].map(value => <button key={value} type="button" aria-pressed={+values.minutes === value}
        onClick={() => setValues({ ...values, minutes: String(value) })}>{value} minutes</button>)}
    </div>
    <p aria-live="polite">{valid ? <><strong>{hours.toLocaleString("en-US", { maximumFractionDigits: 2 })} hours a year · {money(cents / 100)} of staff time</strong><br />
      {delta === 0 ? "That covers the pilot cost exactly." : delta < 0 ?
        "That leaves a " + money(-delta) + " shortfall." : "That exceeds the cost by " + money(delta) + "."}</> :
      "Check the highlighted assumptions. Use whole numbers for 1–1,000,000 requests, 0–1,440 minutes, a rate of $0–10,000 and a budget of $0–1 billion."}</p>
    <h3>How should the team proceed?</h3>
    <div role="group" aria-label="Pilot decision">
      {["Keep manual review", "Try a checklist", "Run a shadow pilot"].map(option =>
        <button key={option} type="button" aria-pressed={method === option} onClick={() => setMethod(option)}>{option}</button>)}
    </div>
    <label className={styles.toggle}><input type="checkbox" checked={failed} onChange={e => setFailed(e.target.checked)} />
      Simulate a test that includes a forbidden detail</label>
    <p aria-live="polite">{failed ? <strong>Stop the pilot. Have the privacy lead trace the forbidden detail and repeat the test before any expansion, regardless of the budget.</strong> :
      !method ? "Choose a next step, then test what would stop a rollout." :
      method === "Keep manual review" ? "The steward keeps approving each request. Record delays and incomplete tasks to establish the baseline." :
      method === "Try a checklist" ? "Give stewards the same requests with a checklist. Keep it if it completes as many tasks safely at lower cost." :
      !valid ? "Correct the assumptions before deciding on a trial." :
      <>{delta < 0 ? "The estimate leaves a funding gap." : "The estimate covers the trial."} Compare both methods on the same requests. Keep the steward in control and send nothing from the trial.</>}</p>
    <p><strong>What would justify expansion?</strong> Have the director give the pilot and a checklist the same requests. Ask each team what it could finish within Anna’s permission. Count avoidable delays and unnecessary details. Keep the checklist if it does as well in less time.</p>
  </details>;
}

export function useDistribution() {
  const [systems, setSystems] = useState(2);
  const [shared, setShared] = useState<boolean | null>(null);
  return { systems, setSystems, shared, setShared };
}

export function Distribution({ systems, setSystems, shared, setShared }: ReturnType<typeof useDistribution>) {
  const coordinated = 4 * systems * (30 + 10);
  const central = 4 * (20 + systems * 10) + 180;
  const difference = shared ? coordinated - central : central - coordinated;
  return <details className={styles.followup}>
    <summary>Would one shared rule update justify the work?</summary>
    <p>Suppose the rule changes four times a month. The operations director can coordinate each system separately or publish one update for everyone. Both approaches still need ten minutes to check each system after each change.</p>
    <div role="group" aria-label="Number of receiving systems">
      {[2, 6].map(n => <button key={n} type="button" aria-pressed={systems === n} onClick={() => setSystems(n)}>{n} systems</button>)}
    </div>
    <section className={styles.compare} aria-live="polite">
      <article><h3>Separate · {coordinated} min/month</h3><p>30 minutes per system per change, plus checks.</p></article>
      <article><h3>Shared · {central} min/month</h3><p>20 minutes per change, plus checks and 180 minutes a month to run distribution.</p></article>
    </section>
    <div role="group" aria-label="Distribution decision">
      <button type="button" aria-pressed={shared === false} onClick={() => setShared(false)}>Keep separate updates</button>
      <button type="button" aria-pressed={shared === true} onClick={() => setShared(true)}>Test shared updates</button>
    </div>
    <p aria-live="polite">{shared !== null && <strong>Your plan takes {Math.abs(difference)} {difference < 0 ? "more" : "fewer"} minutes a month. </strong>}
      {systems === 2 ? "At this scale the shared service takes more time to run than it saves." : "That estimate assumes every system still gets checked."}</p>
    <p><strong>Before changing how rules reach teams</strong>, have operations try both approaches on the same systems. Time the updates, checks and repairs. Have the privacy lead count unverified systems and copies with no clear answer. Keep the current process unless shared updates save time without increasing either count. These figures are estimates.</p>
  </details>;
}
