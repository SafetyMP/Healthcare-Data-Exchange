"use client";

import { ArrowRight, Check, CircleDashed, ClipboardList, FileSearch, Minus, RadioTower, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { caseLink, type PacketPlan } from "./case-evidence";
import { assessObservations, clock, decisions, observations, operatorFiles, shift } from "./operator-model";
import { queue, reviewRequest, ScopeCheck, EvidenceCheck, type FileId } from "./decision-checks";
import { usePilot, Pilot, useDistribution, Distribution } from "./decision-pilots";
import { useRecipient, Recipient, useBriefing, Briefing } from "./decision-followup";
import styles from "./decision-room.module.css";

const fieldNames: Record<string, string> = { id: "Record number", resourceType: "Record type", birthDate: "Birth date", gender: "Gender", name: "Name" };

function focusSection(id: string) {
  const element = document.getElementById(id);
  if (element?.parentElement instanceof HTMLDetailsElement) element.parentElement.open = true;
  element?.focus({ preventScroll: true });
  element?.scrollIntoView({ block: "start" });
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
        <button type="button" className={styles.jump} onClick={() => focusSection("technical-options")}>Technical</button>
      </nav>
    </header>
    <div className={styles.intro}>
      <div>
        <div className={styles.byline}>
          <p className={styles.label}>Fictional case / {operator ? "Privacy lead" : "Exchange director"}</p>
          {operator && <button type="button" className={styles.jump} onClick={() => focusSection("business-choice")}>Make a report ↓</button>}
        </div>
        <h1 ref={heading} tabIndex={-1}>{operator ? "Did the change reach every team?" : "Make consent travel with the record."}</h1>
      </div>
      <p>{operator
        ? "At 09:00 Anna withdrew research permission. Staff usually check the central record before calling back. Could that miss a later release? Find out what the study team could see and who still has a copy."
        : "The desk counts records sent. Forwarding Anna’s whole record exposes her name. Holding it delays a study. What’s the least each team needs to finish its work, and what did Anna agree to?"}</p>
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
  const [research, setResearch] = useState<PacketPlan | null>(null);
  const [roster, setRoster] = useState<RosterAction>(null);
  const [complete, setComplete] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [file, setFile] = useState<FileId>("d");
  return {
    sharing: { choice, setChoice, withdrawn, setWithdrawn, research, setResearch, roster, setRoster, pilot: usePilot(), recipient: useRecipient() },
    review: { complete, setComplete, reply, setReply, file, setFile, review: useBriefing(), distribution: useDistribution() },
  };
}

type RosterAction = "confirm" | "return" | null;

function rosterOutcome(row: ReturnType<typeof reviewRequest>, decision: RosterAction) {
  if (!row.granted) return "Research permission withdrawn. Keep this row off the roster.";
  // Read only the projected date. An allowed field may still be absent from the proposal.
  const birthDate = row.preview[row.packet.indexOf("birthDate")];
  if (decision === "return") return birthDate
    ? "This adds a second review. You already have the date needed to decide."
    : "Returned for a birth date. The row will miss today’s review unless the steward revises the request.";
  if (decision === "confirm") {
    if (!birthDate) return "Row still open. You cannot confirm age without the birth date.";
    return birthDate < "1990-01-01"
      ? "Age confirmed. The row can go to today’s review. Enrollment is a separate decision."
      : "The date falls outside the study requirement. Keep the row off the roster.";
  }
  if (!row.packet.length) return "The steward has prepared nothing yet.";
  return birthDate ? "Does this record meet the age requirement?" : "You can match the record. Can you finish the row?";
}

export function DisclosureQueue({ choice, setChoice, withdrawn, setWithdrawn, research, setResearch, roster, setRoster, pilot, recipient }: ReturnType<typeof useDecisionRoom>["sharing"]) {
  const rows = queue.map(item => {
    const plan = item.purpose === "research" && research ? research : choice === "identifiers" && item.purpose !== "derivative" ? "requested" : choice;
    return reviewRequest(item, plan, item.purpose !== "research" || !withdrawn);
  });
  const study = rows[0];
  const total = rows.reduce((sum, row) => sum + row.packet.length, 0);
  const ready = rows.filter(row => row.ready).length;
  const held = rows.filter(row => !row.packet.length).length;
  return <div className={styles.paper} data-case-opening="exchange">
    <div className={styles.frame}>
      <Masthead />
      <section className={styles.file} aria-label="Sharing requests">
        <div className={styles.tools}>
          <h2 id="business-choice" tabIndex={-1}>How should you respond?</h2>
          <div role="group" aria-label="Review choices">
            {plans.map(([key, label]) => <button type="button" key={key} aria-pressed={choice === key && (key !== "hold" || study.plan === "hold")}
              onClick={() => {
                setChoice(key);
                if (key === "hold") setResearch(null);
                if (key === "hold" || (!research && study.plan === "hold")) setRoster(null);
              }}>{label}</button>)}
          </div>
        </div>
        <div className={styles.strip} role="status" aria-atomic>
          <strong>{ready} of 3 tasks supported</strong>
          <span>{total} details prepared · {held} {held === 1 ? "request" : "requests"} on hold</span>
          <p>{choice === "hold" && study.plan === "hold" ? (withdrawn ? "Research must wait. Review the other requests separately so Anna’s change applies only where she intended." :
              "Anna initially agreed to all three uses. Your team still needs to check which details it can share across borders.") :
            withdrawn ? "The study team can no longer check Anna’s age. Her other permissions still apply." :
            study.ready ? "The study team can check Anna’s age." : study.packet.length ?
            "The coordinator can match the record but cannot check age without the birth date." : "The study request is on hold."}
            {choice === "hold" && study.plan !== "hold" ? " Both US requests await review." :
              choice !== "hold" ? " Regional rules still block the US care team’s request." : ""}
            {choice === "identifiers" ? " Two extra details support no extra task. The US clinician can compare numbers but needs a name to check the list." :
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
            {row.purpose === "research" && <section className={styles.research} aria-label="Study coordinator">
              <div>
                <strong>DX-105 · Choose what to share for the study</strong>
                <div role="group" aria-label="Study details" className={styles.choices}>
                  {([["hold", "Hold for review"], ["identifiers", "Number and type"], ["requested", "Include birth date"]] as const).map(([key, label]) =>
                    <button type="button" key={key} aria-pressed={row.plan === key} onClick={() => {
                      if (row.plan !== key) setRoster(null);
                      setResearch(key);
                    }}>{label}</button>)}
                </div>
              </div>
              <div aria-label="Study preview" role="region">
                <strong>Now take the coordinator’s seat</strong>
                <p>Today’s roster requires a birth date before 1990.</p>
                {row.packet.length > 0 && <p className={styles.preview}>{row.preview.join(" · ")}</p>}
                <div role="group" aria-label="Roster decision" className={styles.choices}>
                  <button type="button" aria-pressed={roster === "confirm"} disabled={!row.granted} onClick={() => setRoster("confirm")}>Confirm age</button>
                  <button type="button" aria-pressed={roster === "return"} disabled={!row.granted} onClick={() => setRoster("return")}>Return to steward</button>
                </div>
                <p aria-live="polite">{rosterOutcome(row, roster)}</p>
              </div>
            </section>}
          </li>)}
        </ul>
        <div className={styles.event}>
          <button type="button" aria-pressed={withdrawn} onClick={() => { setWithdrawn(!withdrawn); setRoster(null); }}>{withdrawn ? "Anna gives permission again" : "Anna withdraws permission"}</button>
          <p>Try changing Anna’s permission for research alone. {withdrawn ? "The study team must wait." : "Anna currently allows research."} This exercise sends no records.</p>
        </div>
        <div className={styles.story}>
          <a href="https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/exchange.md" target="_blank" rel="noopener noreferrer">
            SafetyMP · Would two more details help anyone finish? ↗
          </a>
        </div>
      </section>
      <div className={styles.nextStep}>
        <p>What if Anna changes her mind after sharing begins? Follow one withdrawal across the exchange and two study offices.</p>
        <a href="#operator">Investigate a withdrawal <ArrowRight size={16} aria-hidden /></a>
      </div>
      <Recipient {...recipient} />
      <Pilot {...pilot} />
      <details className={styles.followup}>
        <summary id="technical-options">Technical evidence</summary>
        <ScopeCheck rows={rows} key={rows.map(row => row.plan + row.granted).join("/")} />
        <nav className={styles.more} aria-label="Request evidence">
          {rows.map(row => <a key={row.id} href={caseLink(row.purpose, row.granted, "fields", "selected", false, row.plan) + "/appendix"}>
            Technical details for {row.team} <ArrowRight aria-hidden size={15} /></a>)}
        </nav>
        <button type="button" onClick={() => focusSection("business-choice")}>Back to my decision</button>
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

export function IncidentTimeline({ complete, setComplete, reply, setReply, file, setFile, review, distribution }: ReturnType<typeof useDecisionRoom>["review"]) {
  const record = observations[file];
  const visible = complete ? record : record.slice(-1);
  const assessment = assessObservations(shift, visible);
  const report = reply && assessment;
  function changeView(all: boolean, selected: FileId = "d") {
    setFile(selected);
    review.clear();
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
            <button type="button" aria-pressed={!complete} onClick={() => changeView(false)}>Latest check{file !== "d" ? " in file D" : ""}</button>
            <button id="full-shift" type="button" aria-pressed={complete} onClick={() => changeView(true, file)}>Show full shift</button>
          </div>
        </div>
        <p className={styles.scope}>Study team / Anna Mueller · File {file.toUpperCase()}</p>
        <ol className={styles.timeline} aria-label="Event timeline">
          {assessment.checks.filter(check => check.at <= shift.withdrawn).map(check => <li key={check.at}>
            <b>{clock(check.at)}</b><strong>Earlier refusal</strong><span>Before Anna’s change</span>
          </li>)}
          <li><b>{clock(shift.withdrawn)}</b><strong>Permission withdrawn</strong><span>Exchange records her choice</span></li>
          {!complete && <li className={styles.gap}><CircleDashed aria-hidden />
            <strong>Earlier requests hidden</strong><span>Only the latest check is visible</span></li>}
          {!record.length && <li className={styles.gap}><CircleDashed aria-hidden /><strong>No response</strong><span>Access unknown</span></li>}
          {assessment.checks.filter(check => check.at > shift.withdrawn).map(check => <li key={check.at} data-kind={check.kind}>
            <b>{clock(check.at)}</b><strong>{check.kind === "access" ? "Access allowed" : check.kind === "denial" ? "Request denied" : "Unrelated refusal"}</strong>
            <span>{check.kind === "denial" ? "Records service refused access" : check.kind === "access" ? check.fields + " details released" :
              check.team !== shift.team ? "Different team" : "Regional rule, unrelated to permission"}</span>
          </li>)}
          <li><b>{clock(shift.cutoff)}</b><strong>Briefing due</strong><span>Privacy team waiting</span></li>
        </ol>
        <div className={styles.reply}>
          <h2 id="business-choice" tabIndex={-1}>What would you report?</h2>
          <div role="group" aria-label="Your report">
            {replies.map(([key, label]) => <button type="button" key={key} aria-pressed={reply === key} onClick={() => setReply(key)}>{label}</button>)}
          </div>
        </div>
        <div className={styles.message} role="status" aria-atomic>
          {report && complete && report.access && report.denied ? <>
            <strong>{reply === report.action ? "Open an investigation" : "Report the earlier release"}</strong>
            <p>At {clock(report.access.at)} the records service released {report.access.fields} details from Anna’s record. The refusal at {clock(report.denied.at)} came too late to undo that release. Keep Anna’s case open. The service owner needs to trace which permission allowed the release. Ask each office separately about earlier copies.</p>
          </> : complete && report && report.denied ? <>
            <strong>{reply === "confirm" ? "Confirm one refusal" : "Narrow your report"}</strong>
            <p>Tell Anna that the service refused this study team’s {clock(report.denied.at)} request because it lacked permission. That answer covers only this request. Earlier copies still need review.</p>
          </> : complete && report ? <>
            <strong>{reply === "verify" ? "Ask the service owner to check" : "We cannot say whether access stopped"}</strong>
            <p>{record.length ? "The refusals concern an earlier time, another team or a regional rule." : "Silence tells us nothing about whether the team saw Anna’s record."} Ask for a response about Anna, the same study team and the same purpose after 09:00.</p>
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
          </> : <p><FileSearch size={21} aria-hidden />{file !== "d" ? "What can you tell Anna about this history? Check who asked, when and why the service responded." : complete ? "Compare the two requests. Refusing a later request cannot take back information already released." : "Anna changed her mind. Can you tell her that her information stayed private after 09:00?"}</p>}
        </div>
        <div className={styles.variants}>
          <p><strong>Compare another history</strong> · Keep the same rule and withdrawal. Change only the responses. Choosing a file shows the full shift and clears your draft.</p>
          <div className={styles.choices} role="group" aria-label="Access history">
            {operatorFiles.map(id => <button type="button" key={id} aria-pressed={file === id && complete}
              onClick={() => changeView(true, id)}>File {id.toUpperCase()} · {{ a: "Silence", b: "One reply", c: "Three refusals", d: "Original shift" }[id]}</button>)}
          </div>
        </div>
        <div className={styles.story}>
          <a href="https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/policy.md" target="_blank" rel="noopener noreferrer">
            SafetyMP · What can we tell Anna about those eight minutes? ↗
          </a>
        </div>
      </section>
      <Briefing file={file} review={review} />
      <Distribution {...distribution} />
      <details className={styles.followup}>
        <summary id="technical-options">Technical evidence</summary>
        <EvidenceCheck key={file} file={file} />
        <nav className={styles.more} aria-label="Access evidence">
          <a href={`#operator-guide/${file}/${complete && reply ? reply : "open"}/gateway/appendix`}>See technical evidence <ArrowRight size={16} aria-hidden /></a>
          <a href={`#operator-guide/${file}/${complete && reply ? reply : "open"}/mirror/appendix`}>Inspect the published rule <ArrowRight size={16} aria-hidden /></a>
        </nav>
        <button type="button" onClick={() => focusSection("business-choice")}>Back to my decision</button>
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
