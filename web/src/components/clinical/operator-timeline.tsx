"use client";

import { ArrowRight, CircleDashed, FileSearch, RadioTower } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { assessObservations, clock, decisions, observations, operatorFiles, shift } from "./operator-model";
import { EvidenceCheck, type FileId } from "./decision-checks";
import { useDistribution, Distribution } from "./decision-pilots";
import { useBriefing, Briefing } from "./decision-followup";
import { PolicyPractice } from "./policy-practice";
import styles from "./decision-room.module.css";
import desk from "./operator-rollout.module.css";

function focusSection(id: string) {
  const element = document.getElementById(id);
  if (element?.parentElement instanceof HTMLDetailsElement) element.parentElement.open = true;
  element?.focus({ preventScroll: true });
  element?.scrollIntoView({ block: "start" });
}

type Method = "local" | "shared";
type Review = "open" | "announced" | "checked" | "premature" | "repaired" | "complete";

function useRollout() {
  const [method, setMethod] = useState<Method>("local");
  const [review, setReview] = useState<Review>("open");
  function replay(next: Method) {
    setMethod(next);
    setReview("open");
  }
  return { method, replay, review, setReview };
}

export function useOperatorTimeline() {
  const [complete, setComplete] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [file, setFile] = useState<FileId>("d");
  return { complete, setComplete, reply, setReply, file, setFile,
    review: useBriefing(), distribution: useDistribution(), rollout: useRollout() };
}

function PolicyDesk({ method, replay, review, setReview }: ReturnType<typeof useRollout>) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);
  const shared = method === "shared";
  const fixed = review === "repaired" || review === "complete";
  const inspected = review === "checked" || review === "premature" || fixed;
  const announce = useRef<HTMLButtonElement>(null);

  return <>
    <header className={styles.bar}>
      <span><RadioTower aria-hidden />healthcare-policy</span>
      <nav aria-label="Case roles">
        <a href="#disclosure">Sharing requests</a>
        <a aria-current="page" href="#operator">Access review</a>
        <button type="button" className={styles.jump} onClick={() => focusSection("technical-options")}>Technical</button>
      </nav>
    </header>
    <section className={desk.desk} aria-label="Rule rollout">
      <div className={desk.lead}>
        <p className={styles.label}>01 / Privacy director · Fictional rehearsal</p>
        <h1 ref={title} tabIndex={-1}>Did the change reach every team?</h1>
        <p>Monday’s study can start only when both offices use the new rule for checking patient permission. Today each office waits for its next software update. With healthcare-policy you can publish one rule for both. When can staff start?</p>
        <div role="group" aria-label="Rollout method">
          <button type="button" aria-pressed={!shared} onClick={() => replay("local")}>Update separately</button>
          <button type="button" aria-pressed={shared} onClick={() => replay("shared")}>Publish once</button>
        </div>
      </div>
      <div className={desk.logbook}>
        <div className={desk.board} aria-live="polite">
          <div className={desk.dispatch}>
            <strong>{shared ? "One shared rule published" : "Two software updates scheduled"}</strong>
            <span>{fixed && !shared ? "Friday" : "Monday"} · 08:00</span>
          </div>
          <div className={desk.offices}>
            <div><h2>East office</h2>
              <p>{inspected ? "New rule confirmed" : "Awaiting check"}</p></div>
            <div data-late={inspected && !fixed}><h2>West office</h2>
              <p>{fixed ? "New rule confirmed" : inspected ? "Old rule still in use" : "Awaiting check"}</p></div>
          </div>
        </div>
        <div className={desk.actions} role="group" aria-label="Rollout decision">
          <button ref={announce} type="button" aria-pressed={review === "announced" || review === "premature" || review === "complete"}
            onClick={() => setReview(fixed ? "complete" : inspected ? "premature" : "announced")}>Announce completion</button>
          <button type="button" onClick={() => setReview(fixed ? "open" : "checked")}>{fixed ? "Replay this plan" : "Check both offices"}</button>
        </div>
        <div aria-live="polite" className={desk.finding}>
          {review === "open" && <p>{shared
            ? "Both offices can collect the rule today. No local software update is required. What would you check before sending the notice?"
            : "Each office has its own release calendar. Staff are waiting for your notice before starting the study."}</p>}
          {review === "announced" && <p><strong>Correct the notice.</strong> Staff at West could start work under yesterday’s restrictions. You have no confirmation from either office. Verify both before making that promise.</p>}
          {inspected && !fixed && <><p><strong>{review === "premature" ? "Retract the notice. " : ""}1 of 2 confirmed.</strong> {shared
            ? "West missed the update. Ask its manager to fetch the rule again and confirm the change today."
            : "West’s next software release is Friday. Its manager must wait four days or arrange an extra release."}</p>
            <button type="button" onClick={() => {
              setReview("repaired");
              announce.current?.focus();
            }}>{shared ? "Retry and verify West" : "Wait for Friday and verify"}</button></>}
          {fixed && <p><strong>2 of 2 confirmed · {shared ? "Monday" : "Friday"}.</strong> {review === "complete" ? "Staff can begin checking individual requests." : "Both managers confirm the new rule."} {shared ? "You avoided the four-day wait and still needed both checks and a retry." : "The study waited four days. Try publishing once to see which work remains."}</p>}
        </div>
      </div>
    </section>
    <div className={desk.bridge}>
      <button type="button" className={styles.jump} onClick={() => focusSection("anna")}>Follow Anna’s withdrawal ↓</button>
      <button type="button" className={styles.jump} onClick={() => focusSection("business-choice")}>Make a report ↓</button>
      <button type="button" className={styles.jump} onClick={() => {
        const summary = document.getElementById("pilot-time")?.querySelector("summary");
        if (summary?.parentElement instanceof HTMLDetailsElement) summary.parentElement.open = true;
        summary?.focus();
      }}>Compare staff time ↓</button>
    </div>
  </>;
}

type Reply = keyof typeof decisions;
const replies: [Reply, string][] = [
  ["confirm", "Report the denial"],
  ["verify", "Request another check"],
  ["escalate", "Report that access was allowed"],
];

export function IncidentTimeline({ complete, setComplete, reply, setReply, file, setFile, review, distribution, rollout }: ReturnType<typeof useOperatorTimeline>) {
  const [practiceOpen, setPracticeOpen] = useState(false);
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
      <PolicyDesk {...rollout} />
      <div className={desk.withdrawal}>
        <div>
          <p className={styles.label}>02 / Patient inquiry · 09:10 briefing</p>
          <h2 id="anna" tabIndex={-1}>“I withdrew at nine. Could the study still see my record?”</h2>
        </div>
        <p>Anna’s personal permission travels separately from the rule. Even if both systems have the right rule, you need the service’s replies to answer Anna. Then ask the study offices about earlier copies.</p>
      </div>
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
            <p>At {clock(report.access.at)} the records service released {report.access.fields} details from Anna’s record. The refusal at {clock(report.denied.at)} came too late to undo that release. Keep Anna’s case open. The service owner must investigate why. These replies alone cannot tell you which rule or permission the service used. Ask each office separately about earlier copies.</p>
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
      <section className={desk.budget} id="pilot-time" aria-label="Operating cost">
        <p className={styles.label}>03 / Funding decision · Illustrative estimates</p>
        <h2>How much work did the shared rule remove?</h2>
        <p>{rollout.method === "shared" && (rollout.review === "repaired" || rollout.review === "complete")
          ? "West caught up on Monday. Count the manager’s retry as extra work."
          : "A shorter wait for West could move the study forward without saving staff time."} Compare routine work below. Include delays and recovery separately before deciding.</p>
        <Distribution {...distribution} />
      </section>
      <details className={styles.followup} onToggle={e => setPracticeOpen(e.currentTarget.open)}>
        <summary id="technical-options">Technical evidence</summary>
        {practiceOpen && <PolicyPractice />}
        <EvidenceCheck key={file} file={file} />
        <nav className={styles.more} aria-label="Access evidence">
          <a href={`#operator-guide/${file}/${complete && reply ? reply : "open"}/gateway/appendix`}>See technical evidence <ArrowRight size={16} aria-hidden /></a>
          <a href={`#operator-guide/${file}/${complete && reply ? reply : "open"}/mirror/appendix`}>Inspect the published rule <ArrowRight size={16} aria-hidden /></a>
        </nav>
        <button type="button" onClick={event => {
          const details = event.currentTarget.closest("details");
          if (details) details.open = false;
          focusSection("business-choice");
        }}>Back to my decision</button>
      </details>
      <p className={styles.note}>These events are fictional. A written rule tells you what should happen. The access history shows what the system actually did. You still need to find out how the study team used the information.</p>
    </div>
  </div>;
}
