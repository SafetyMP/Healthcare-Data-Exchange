"use client";

import { ArrowRight, Check, CircleDashed, ClipboardList, FileSearch, Minus, RadioTower, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { previewPatient } from "@/lib/demo";
import { caseLink, projectPacket, requestedFields, type PacketPlan } from "./case-evidence";
import { assessObservations, clock, decisions, observations, operatorResult, shift } from "./operator-model";
import { briefAt, handoffTimes, type HandoffTime } from "./shift-handoff";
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
        <h1 ref={heading} tabIndex={-1}>{operator ? "Did the change reach every team?" : "Make consent travel with the record."}</h1>
      </div>
      <p>{operator
        ? "Anna withdrew research permission at 09:00. A checkbox tells you what she chose. Before closing her case, check what the records service actually shared and what each study office did with earlier copies."
        : "Three teams need Anna’s record. Holding everything delays a study. Forwarding the full record exposes her name. You can replace that all-or-nothing choice by checking Anna’s permission and the rules for each team’s purpose."}</p>
    </div>
  </>;
}

const plans = [
  ["hold", "Hold all three"],
  ["requested", "Check each request"],
  ["identifiers", "Leave out Anna’s name"],
] as const;

// These decisions belong to the business exercise, separate from session consent.
export function useDecisionRoom() {
  const [choice, setChoice] = useState<PacketPlan>("hold");
  const [withdrawn, setWithdrawn] = useState(false);
  const [minutes, setMinutes] = useState(2);
  const [complete, setComplete] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [cutoff, setCutoff] = useState<HandoffTime>(543);
  return {
    sharing: { choice, setChoice, withdrawn, setWithdrawn, minutes, setMinutes },
    review: { complete, setComplete, reply, setReply, cutoff, setCutoff },
  };
}

export function DisclosureQueue({ choice, setChoice, withdrawn, setWithdrawn, minutes, setMinutes }: ReturnType<typeof useDecisionRoom>["sharing"]) {
  const monthlyReviews = 300;
  const hourlyRate = 60;
  const pilotCost = 14400;
  const hours = monthlyReviews * 12 * minutes / 60;
  const capacity = hours * hourlyRate;
  const money = (amount: number) => "$" + amount.toLocaleString("en-US");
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
          <p>{choice === "hold" ? (withdrawn ? "Research must wait. Review the other requests separately so Anna’s change applies only where she intended." :
              "Anna initially agreed to all three uses. Your team still needs to check which details it can share across borders.") :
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
              <span>{row.packet.length} of {row.requested.length} details ready</span>
            </div>
          </li>)}
        </ul>
        <div className={styles.event}>
          <button type="button" aria-pressed={withdrawn} onClick={() => setWithdrawn(!withdrawn)}>{withdrawn ? "Anna gives permission again" : "Anna withdraws permission"}</button>
          <p>Try changing Anna’s permission for research alone. {withdrawn ? "The study team must wait." : "Anna currently allows research."} This exercise sends no records.</p>
        </div>
      </section>
      <div className={styles.nextStep}>
        <p>What if Anna changes her mind after sharing begins? Follow one withdrawal across the exchange and two study offices.</p>
        <a href="#operator">Investigate a withdrawal <ArrowRight size={16} aria-hidden /></a>
      </div>
      <details className={styles.followup}>
        <summary>Would a pilot pay for itself?</summary>
        <p>Suppose the exchange reviews {monthlyReviews} requests each month. A pilot costs {money(pilotCost)} in year one.
          How much staff time would it need to free up if an hour of review costs {money(hourlyRate)}?</p>
        <div role="group" aria-label="Time saved per request">
          {[2, 4, 6].map(value => <button key={value} type="button" aria-pressed={minutes === value}
            onClick={() => setMinutes(value)}>{value} minutes</button>)}
        </div>
        <p aria-live="polite"><strong>{hours} hours a year · {money(capacity)} of staff time</strong><br />
          {capacity === pilotCost ? "That covers the pilot cost exactly." : capacity < pilotCost ?
            "That leaves a " + money(pilotCost - capacity) + " shortfall." : "That exceeds the cost by " + money(capacity - pilotCost) + "."}
          {" "}A shorter review frees time for other work. It only saves money if spending falls.</p>
        <p>These are estimates. Before expanding, compare the same requests against a manual checklist and stop if any proposal includes a detail the rules forbid.</p>
      </details>
      <details className={styles.followup}>
        <summary>Technical evidence</summary>
        <p>Inspect each team’s request using the choices above.</p>
        <nav className={styles.more} aria-label="Request evidence">
          {rows.map(row => <a key={row.id} href={caseLink(row.purpose, row.granted, "fields", "selected", false, row.plan) + "/appendix"}>
            Technical details for {row.team} <ArrowRight aria-hidden size={15} /></a>)}
        </nav>
      </details>
    </div>
  </div>;
}

type Reply = keyof typeof decisions;
const replies: [Reply, string][] = [
  ["confirm", "Report the denial"],
  ["verify", "Request another check"],
  ["escalate", "Report that access was allowed"],
];

export function IncidentTimeline({ complete, setComplete, reply, setReply, cutoff, setCutoff }: ReturnType<typeof useDecisionRoom>["review"]) {
  const { copies } = briefAt(cutoff);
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
          <li><b>{clock(shift.withdrawn)}</b><strong>Permission withdrawn</strong><span>Exchange records her choice</span></li>
          {!complete && <li className={styles.gap}><CircleDashed aria-hidden />
            <strong>Earlier requests hidden</strong><span>Only the latest check is visible</span></li>}
          {assessment.checks.map(check => <li key={check.at} data-kind={check.kind}>
            <b>{clock(check.at)}</b><strong>{check.kind === "access" ? "Access allowed" : check.kind === "denial" ? "Request denied" : "Needs review"}</strong>
            <span>{check.kind === "denial" ? "Records service refused access" : check.fields + " details released"}</span>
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
            <p>At {clock(report.access.at)} the records service released {report.access.fields} details from Anna’s record. The refusal at {clock(report.denied.at)} came too late to undo that release. Have the service owner check which permission it used. Ask the study team what happened to the information. The timing alone cannot explain the gap.</p>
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
      <details className={styles.followup}>
        <summary>What about copies already sent?</summary>
        <p>Two offices received copies before 09:00. Refusing new requests cannot tell you what happened to those copies.
          Compare what each office reported at two points in the shift.</p>
        <div role="group" aria-label="Replies received by">
          {handoffTimes.map(time => <button type="button" key={time} aria-pressed={cutoff === time}
            onClick={() => setCutoff(time)}>By {clock(time)}</button>)}
        </div>
        <ul aria-live="polite">
          {copies.map(copy => <li key={copy.packet}><strong>{copy.recipient}</strong>
            <p>{copy.next === "request-disposition" ? "The office received the notice. Ask what it did with its copy." :
              copy.next === "review-retention" ? "The office says it stopped using the copy. Find out whether it kept it." :
              "The office now gives conflicting answers. Ask its privacy lead to check with the analyst who reported continued use."}</p></li>)}
        </ul>
      </details>
      <details className={styles.followup}>
        <summary>Technical evidence</summary>
        <p>These records cover the full shift, including the earlier responses.</p>
        <nav className={styles.more} aria-label="Access evidence">
          <a href={`#operator-guide/d/${complete && reply ? reply : "open"}/gateway/appendix`}>See technical evidence <ArrowRight size={16} aria-hidden /></a>
          <a href={`#operator-guide/d/${complete && reply ? reply : "open"}/mirror/appendix`}>Inspect the published rule <ArrowRight size={16} aria-hidden /></a>
        </nav>
      </details>
      <p className={styles.note}>These events are fictional. A written rule tells you what should happen. The access history shows what the system actually did. You still need to find out how the study team used the information.</p>
    </div>
  </div>;
}

export function EvidenceAppendix({ operator = false, children }: { operator?: boolean; children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    content.current?.querySelector("h1")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);
  return <div className={operator ? styles.night : styles.paper}>
    <div className={styles.return}>
      <a href={operator ? "#operator" : "#disclosure"}>← Back to {operator ? "access review" : "sharing requests"}</a>
      <span>Technical evidence</span>
    </div>
    <div className={styles.appendix} ref={content}>{children}</div>
  </div>;
}
