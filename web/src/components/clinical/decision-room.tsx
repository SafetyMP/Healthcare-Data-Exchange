"use client";

import { ArrowRight, Check, CircleDashed, ClipboardList, FileSearch, Minus, RadioTower, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { previewPatient } from "@/lib/demo";
import { caseLink, projectPacket, requestedFields, type PacketPlan } from "./case-evidence";
import { assessObservations, clock, decisions, observations, operatorResult, shift } from "./operator-model";
import styles from "./decision-room.module.css";

const queue = [
  { purpose: "research", requester: "eu-visiting", team: "EU study team", task: "Check the age threshold", id: "DX-105" },
  { purpose: "treatment", requester: "us-home", team: "US care team", task: "Match an intake form", id: "DX-106" },
  { purpose: "derivative", requester: "us-clinician", team: "US clinician", task: "Match a named list for reuse", id: "DX-104" },
] as const;
const fieldNames: Record<string, string> = { id: "Record ID", resourceType: "Type", birthDate: "Birth date", gender: "Gender", name: "Name" };

function reviewRequest(item: typeof queue[number], plan: PacketPlan, granted: boolean) {
  const { purpose, requester } = item;
  const requested = requestedFields[purpose];
  const trial = plan === "hold" ? null : previewPatient("patient-eu-001", purpose, requester, granted);
  const allowed = trial?.ok ? Object.keys(trial.data.patient as Record<string, unknown>) : [];
  const packet = projectPacket(purpose, plan, allowed);
  const ready = requested.every(field => packet.includes(field));
  const outcome = !trial ? "Waiting for review" : !granted ? "Consent withdrawn" :
    !trial.ok ? "Region blocks access" : ready ? "Ready for age review" :
    packet.length ? "ID match only" : "Name outside scope";
  return { ...item, requested, packet, ready, outcome, plan, granted };
}

function Masthead({ operator = false }: { operator?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (window.location.hash === "#operator" || window.location.hash === "#disclosure") {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, []);
  return <>
    <header className={styles.bar}>
      <span>{operator ? <RadioTower aria-hidden /> : <ClipboardList aria-hidden />} Healthcare Data Exchange</span>
      <nav aria-label="Case roles">
        <a aria-current={operator ? undefined : "page"} href="#disclosure">Disclosure desk</a>
        <a aria-current={operator ? "page" : undefined} href="#operator">Gateway operator</a>
      </nav>
    </header>
    <div className={styles.intro}>
      <div>
        <p className={styles.label}>Synthetic exercise / {operator ? "Gateway operator" : "Data steward"}</p>
        <h1 ref={heading} tabIndex={-1}>{operator ? "Was Anna’s record still accessible?" : "Three teams need Anna’s record."}</h1>
      </div>
      <p>{operator
        ? "Anna withdrew research consent at 09:00. Your privacy officer must decide whether to open an investigation. Could the study team still read her data? A single denial could hide an earlier disclosure."
        : "You run a European health exchange. Anna agreed to three uses. Holding every request stalls a study. Sending everything would disclose her name where the exchange rules forbid it."}</p>
    </div>
  </>;
}

const plans = [
  ["hold", "Hold all three"],
  ["requested", "Check each request"],
  ["identifiers", "Narrow the US extract"],
] as const;

export function DisclosureQueue() {
  const [choice, setChoice] = useState<PacketPlan>("hold");
  const [withdrawn, setWithdrawn] = useState(false);
  const rows = queue.map(item => {
    const plan = choice === "identifiers" && item.purpose !== "derivative" ? "requested" : choice;
    return reviewRequest(item, plan, item.purpose !== "research" || !withdrawn);
  });
  const total = rows.reduce((sum, row) => sum + row.packet.length, 0);
  const ready = rows.filter(row => row.ready).length;
  const held = rows.filter(row => !row.packet.length).length;
  return <div className={styles.paper} data-case-opening="exchange">
    <div className={styles.frame}>
      <Masthead />
      <section className={styles.file} aria-label="Disclosure queue">
        <div className={styles.tools}>
          <h2>Choose a review policy</h2>
          <div role="group" aria-label="Desk policy">
            {plans.map(([key, label]) => <button type="button" key={key} aria-pressed={choice === key} onClick={() => setChoice(key)}>{label}</button>)}
          </div>
        </div>
        <div className={styles.strip} role="status" aria-atomic>
          <strong>{ready} of 3 tasks supported</strong>
          <span>{total} fields prepared · {held} {held === 1 ? "packet" : "packets"} held</span>
          <p>{choice === "hold" ? "Even the study team must wait. Check each request to see which work can proceed." :
            withdrawn ? "The study team loses the birth date it needs. The patient’s other two choices still apply." :
            "The study team can check age. The US care team needs another way to match the intake form."}
            {choice === "identifiers" ? " The clinician can check IDs, but the named match stays open." :
              choice === "requested" ? " Try removing the name from the US extract." : ""}</p>
        </div>
        <ul className={styles.queue}>
          {rows.map(row => <li key={row.id} data-state={row.ready ? "ready" : row.packet.length ? "partial" : "held"}>
            <div><small>{row.id} / {row.team}</small>
              <h3>{row.task}</h3></div>
            <div className={styles.fields}>
              {row.requested.map(field => {
                const prepared = row.packet.includes(field);
                const Icon = prepared ? Check : row.plan === "hold" ? Minus : X;
                return <span key={field} data-ready={prepared}>
                  <Icon size={15} aria-hidden />{fieldNames[field]}
                  <span className="sr-only">{prepared ? " prepared" : " withheld"}</span>
                </span>;
              })}
            </div>
            <div>
              <strong>{row.outcome}</strong>
              <a href={caseLink(row.purpose, row.granted, "fields", "selected", false, row.plan)}>Trace {row.id} <ArrowRight aria-hidden size={15} /></a>
            </div>
          </li>)}
        </ul>
        <div className={styles.event}>
          <button type="button" aria-pressed={withdrawn} onClick={() => setWithdrawn(!withdrawn)}>{withdrawn ? "Restore research consent" : "Replay research withdrawal"}</button>
          <p>Research consent is {withdrawn ? "withdrawn" : "granted"}. {choice !== "hold" && (withdrawn ? "The age check now has no fields. " : "The study team can review the birth date. ")}This rehearsal never sends data or changes other exercises.</p>
        </div>
      </section>
      <nav className={styles.more} aria-label="Further exercises">
        <a href="#research-request/research">Review a single request</a>
        <a href="#recipient-followup">Review the copies already sent</a>
        <a href="#shift-handoff">Brief the next shift after withdrawal</a>
        <a href="#pilot-costs">Estimate pilot costs</a>
      </nav>
    </div>
  </div>;
}

type Reply = keyof typeof decisions;
const replies: [Reply, string][] = [
  ["confirm", "Report the denial"],
  ["verify", "Request another check"],
  ["escalate", "Flag a permitted read"],
];

export function IncidentTimeline() {
  const [complete, setComplete] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const record = observations.d;
  const visible = complete ? record : record.slice(-1);
  const assessment = assessObservations(shift, visible);
  const report = reply && operatorResult("d", reply);
  function changeView(all: boolean) {
    setComplete(all);
    setReply(null);
  }
  return <div className={styles.night} data-case-opening="policy">
    <div className={styles.frame}>
      <Masthead operator />
      <section aria-label="Gateway event replay" className={styles.log}>
        <div className={styles.tools}>
          <h2>European exchange · Access history</h2>
          <div role="group" aria-label="Evidence window">
            <button type="button" aria-pressed={!complete} onClick={() => changeView(false)}>Latest check</button>
            <button id="full-shift" type="button" aria-pressed={complete} onClick={() => changeView(true)}>Show full shift</button>
          </div>
        </div>
        <p className={styles.scope}>Study team / Anna Mueller / UTC</p>
        <ol className={styles.timeline} aria-label="Event timeline">
          <li><b>{clock(shift.withdrawn)}</b><strong>Consent withdrawn</strong><span>Anna’s choice recorded</span></li>
          {!complete && <li className={styles.gap}><CircleDashed aria-hidden />
            <strong>Earlier reads hidden</strong><span>Only the latest check is visible</span></li>}
          {assessment.checks.map(check => <li key={check.at} data-kind={check.kind}>
            <b>{clock(check.at)}</b><strong>{check.kind === "access" ? "Read permitted" : "Read denied"}</strong>
            <span>{check.fields} fields returned · HTTP {check.status}</span>
          </li>)}
          <li><b>{clock(shift.cutoff)}</b><strong>Briefing due</strong><span>Privacy officer waiting</span></li>
        </ol>
        <div className={styles.reply}>
          <h2>What would you report?</h2>
          <div role="group" aria-label="Your report">
            {replies.map(([key, label]) => <button type="button" key={key} aria-pressed={reply === key} onClick={() => setReply(key)}>{label}</button>)}
          </div>
        </div>
        <div className={styles.message} role="status" aria-atomic>
          {report && complete ? <>
            <strong>{reply === report.action ? "Open an investigation" : "Flag the earlier disclosure"}</strong>
            <p>{report.report} {report.owner}</p>
            <a href={`#operator-guide/d/${reply}/gateway`}>Trace this report <ArrowRight size={16} aria-hidden /></a>
          </> : !complete && reply ? <>
            <strong>Keep the inquiry open</strong>
            <p>{reply === "verify" ? "Check the earlier responses before requesting another test." : reply === "confirm" ?
              "The latest check supports only the 09:08 denial. It cannot establish that every earlier read was blocked." :
              "No permitted read is visible yet. Inspect the rest of the shift before escalating."}</p>
            <button type="button" onClick={() => {
              changeView(true);
              document.getElementById("full-shift")?.focus();
              document.getElementById("full-shift")?.scrollIntoView({ block: "start" });
            }}>Reveal earlier responses</button>
          </> : <p><FileSearch size={21} aria-hidden />{complete ? "Check every return. A later denial cannot take fields back." : "The exchange rule stayed the same. Anna’s permission changed. Can you close the inquiry on this evidence?"}</p>}
        </div>
      </section>
      <nav className={styles.more} aria-label="Additional operator exercises">
        <a href="#operator/a">Compare four shift files</a>
        <a href="#operator-guide/d/open/mirror">Inspect the published rule</a>
        <a href="#shift-handoff">Follow the earlier copies</a>
      </nav>
      <p className={styles.note}>Synthetic responses only. The mirror publishes rules. A bundle match cannot verify a running gateway or confirm how anyone used the fields.</p>
    </div>
  </div>;
}
