"use client";

import { ArrowRight, Check, CircleDashed, ClipboardList, FileSearch, Minus, RadioTower, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { previewPatient } from "@/lib/demo";
import { caseLink, projectPacket, requestedFields, type PacketPlan } from "./case-evidence";
import { assessObservations, clock, decisions, observations, operatorResult, shift } from "./operator-model";
import styles from "./decision-room.module.css";

const queue = [
  { purpose: "research", requester: "eu-visiting", team: "EU study team", task: "Check the study’s age requirement", id: "DX-105" },
  { purpose: "treatment", requester: "us-home", team: "US care team", task: "Find the matching intake form", id: "DX-106" },
  { purpose: "derivative", requester: "us-clinician", team: "US clinician", task: "Find Anna on a second list", id: "DX-104" },
] as const;
const fieldNames: Record<string, string> = { id: "Record number", resourceType: "Record type", birthDate: "Birth date", gender: "Gender", name: "Name" };

function reviewRequest(item: typeof queue[number], plan: PacketPlan, granted: boolean) {
  const { purpose, requester } = item;
  const requested = requestedFields[purpose];
  const trial = plan === "hold" ? null : previewPatient("patient-eu-001", purpose, requester, granted);
  const allowed = trial?.ok ? Object.keys(trial.data.patient as Record<string, unknown>) : [];
  const packet = projectPacket(purpose, plan, allowed);
  const ready = requested.every(field => packet.includes(field));
  const outcome = !trial ? "Waiting for review" : !granted ? "Consent withdrawn" :
    !trial.ok ? "Blocked by regional rules" : ready ? "Can check age" :
    packet.length ? "Number match only" : "Cannot share the name";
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
        <a aria-current={operator ? undefined : "page"} href="#disclosure">Sharing requests</a>
        <a aria-current={operator ? "page" : undefined} href="#operator">Access review</a>
      </nav>
    </header>
    <div className={styles.intro}>
      <div>
        <p className={styles.label}>Fictional case / {operator ? "Privacy lead" : "Exchange director"}</p>
        <h1 ref={heading} tabIndex={-1}>{operator ? "Was Anna’s record still accessible?" : "Three teams need Anna’s record."}</h1>
      </div>
      <p>{operator
        ? "At 09:00 Anna withdrew permission for the study team to see her record. Decide whether to investigate. If you close the case based on the last refusal alone, you might miss an earlier release."
        : "Your organization shares patient records between health teams in Europe and the US. Anna initially agreed to three uses. Making every team wait delays a study. Sharing everything would break a rule protecting her name."}</p>
    </div>
  </>;
}

const plans = [
  ["hold", "Hold all three"],
  ["requested", "Check each request"],
  ["identifiers", "Leave out Anna’s name"],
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
      <section className={styles.file} aria-label="Sharing requests">
        <div className={styles.tools}>
          <h2>How should you respond?</h2>
          <div role="group" aria-label="Review choices">
            {plans.map(([key, label]) => <button type="button" key={key} aria-pressed={choice === key} onClick={() => setChoice(key)}>{label}</button>)}
          </div>
        </div>
        <div className={styles.strip} role="status" aria-atomic>
          <strong>{ready} of 3 tasks supported</strong>
          <span>{total} details prepared · {held} {held === 1 ? "request" : "requests"} on hold</span>
          <p>{choice === "hold" ? "Even the study team must wait. Check each request to see which work can proceed." :
            withdrawn ? "The study team can no longer check Anna’s age. Her other permissions still apply." :
            "The study team can check Anna’s age. Regional rules still block the US care team’s request."}
            {choice === "identifiers" ? " The US clinician can compare record numbers but still needs Anna’s name to check the list." :
              choice === "requested" ? " Try leaving Anna’s name out of the US clinician’s request." : ""}</p>
        </div>
        <ul className={styles.queue}>
          {rows.map(row => <li key={row.id} data-state={row.ready ? "ready" : row.packet.length ? "partial" : "held"}>
            <div><small>{row.team}</small>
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
              <a href={caseLink(row.purpose, row.granted, "fields", "selected", false, row.plan)}>Technical details<span className="sr-only"> for {row.team}</span> <ArrowRight aria-hidden size={15} /></a>
            </div>
          </li>)}
        </ul>
        <div className={styles.event}>
          <button type="button" aria-pressed={withdrawn} onClick={() => setWithdrawn(!withdrawn)}>{withdrawn ? "Anna gives permission again" : "Anna withdraws permission"}</button>
          <p>Try changing Anna’s permission for research alone. {withdrawn ? "The study team must wait." : "Anna currently allows research."} This exercise sends no records.</p>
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
  ["escalate", "Report that access was allowed"],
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
      <section aria-label="Access review" className={styles.log}>
        <div className={styles.tools}>
          <h2>European exchange · Access history</h2>
          <div role="group" aria-label="How much history to show">
            <button type="button" aria-pressed={!complete} onClick={() => changeView(false)}>Latest check</button>
            <button id="full-shift" type="button" aria-pressed={complete} onClick={() => changeView(true)}>Show full shift</button>
          </div>
        </div>
        <p className={styles.scope}>Study team / Anna Mueller</p>
        <ol className={styles.timeline} aria-label="Event timeline">
          <li><b>{clock(shift.withdrawn)}</b><strong>Permission withdrawn</strong><span>Anna’s choice recorded</span></li>
          {!complete && <li className={styles.gap}><CircleDashed aria-hidden />
            <strong>Earlier requests hidden</strong><span>Only the latest check is visible</span></li>}
          {assessment.checks.map(check => <li key={check.at} data-kind={check.kind}>
            <b>{clock(check.at)}</b><strong>{check.kind === "access" ? "Access allowed" : check.kind === "denial" ? "Request denied" : "Needs review"}</strong>
            <span>{check.kind === "denial" ? "The system refused access" : check.fields + " details released"}</span>
          </li>)}
          <li><b>{clock(shift.cutoff)}</b><strong>Briefing due</strong><span>Privacy team waiting</span></li>
        </ol>
        <div className={styles.reply}>
          <h2>What would you report?</h2>
          <div role="group" aria-label="Your report">
            {replies.map(([key, label]) => <button type="button" key={key} aria-pressed={reply === key} onClick={() => setReply(key)}>{label}</button>)}
          </div>
        </div>
        <div className={styles.message} role="status" aria-atomic>
          {report && complete && report.access && report.denied ? <>
            <strong>{reply === report.action ? "Open an investigation" : "Report the earlier release"}</strong>
            <p>At {clock(report.access.at)} the system released {report.access.fields} details from Anna’s record. The refusal at {clock(report.denied.at)} came too late to undo that release. Ask the study team how it handled the information and find out why access was still possible.</p>
            <a href={`#operator-guide/d/${reply}/gateway`}>See technical evidence <ArrowRight size={16} aria-hidden /></a>
          </> : !complete && reply ? <>
            <strong>Keep the inquiry open</strong>
            <p>{reply === "verify" ? "Review the earlier requests before asking for another check." : reply === "confirm" ?
              "The system refused the 09:08 request. That tells you nothing about what the team could see before then." :
              "You have no evidence yet that the team could see Anna’s record. Check the rest of the shift first."}</p>
            <button type="button" onClick={() => {
              changeView(true);
              document.getElementById("full-shift")?.focus();
              document.getElementById("full-shift")?.scrollIntoView({ block: "start" });
            }}>Reveal earlier responses</button>
          </> : <p><FileSearch size={21} aria-hidden />{complete ? "Compare the two requests. Refusing a later request cannot take back information already released." : "Anna changed her mind. Can you tell her that her information stayed private after 09:00?"}</p>}
        </div>
      </section>
      <nav className={styles.more} aria-label="Additional operator exercises">
        <a href="#operator/a">Compare four shift files</a>
        <a href="#operator-guide/d/open/mirror">Inspect the published rule</a>
        <a href="#shift-handoff">Follow the earlier copies</a>
      </nav>
      <p className={styles.note}>These events are fictional. A written rule tells you what should happen. The access history shows what the system actually did. You still need to find out how the study team used the information.</p>
    </div>
  </div>;
}
