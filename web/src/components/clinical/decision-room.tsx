"use client";

import { ArrowRight, Check, ClipboardList, Minus, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { caseLink, type PacketPlan } from "./case-evidence";
import { queue, reviewRequest, ScopeCheck } from "./decision-checks";
import { usePilot, Pilot } from "./decision-pilots";
import { useRecipient, Recipient } from "./decision-followup";
import { useOperatorTimeline } from "./operator-timeline";
import { AccessPractice } from "./access-practice";
import styles from "./decision-room.module.css";

export { IncidentTimeline } from "./operator-timeline";

const fieldNames: Record<string, string> = { id: "Record number", resourceType: "Record type", birthDate: "Birth date", gender: "Gender", name: "Name" };

function focusSection(id: string) {
  const element = document.getElementById(id);
  if (element?.parentElement instanceof HTMLDetailsElement) element.parentElement.open = true;
  element?.focus({ preventScroll: true });
  element?.scrollIntoView({ block: "start" });
}

function Masthead({ arrival }: { arrival: number }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (window.location.hash === "#disclosure") {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, []);
  return <>
    <header className={styles.bar}>
      <span><ClipboardList aria-hidden /> Healthcare Data Exchange</span>
      <nav aria-label="Case roles">
        <a aria-current="page" href="#disclosure">Sharing requests</a>
        <a href="#operator">Access review</a>
        <button type="button" className={styles.jump} onClick={() => focusSection("technical-options")}>Technical</button>
      </nav>
    </header>
    <div className={styles.intro}>
      <div>
        <p className={styles.label}>Exchange director · Fictional case</p>
        <h1 ref={heading} tabIndex={-1}>Will Anna make the noon review?</h1>
      </div>
      <div className={styles.invitation}>
        <div className={styles.clock} aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="48" fill="#fff" stroke="currentColor"/>
            <circle cx="50" cy="50" r="22" fill="none" stroke="#edd2ff" strokeWidth="44"
              pathLength="60" strokeDasharray={(60 - arrival) + " 60"} transform={"rotate(" + (arrival * 6 - 90) + " 50 50)"} />
            {Array.from({length: 12}, (_, i) => <path key={i} d="M50 5v5" stroke="currentColor" strokeWidth="2" transform={"rotate(" + (i * 30) + " 50 50)"} />)}
            <g stroke="currentColor" strokeLinecap="round">
              <path d="M50 50V14" strokeWidth="2" transform={"rotate(" + (arrival * 6) + " 50 50)"} />
              <path d="M50 50V27" strokeWidth="5" transform={"rotate(" + (330 + arrival / 2) + " 50 50)"} />
            </g>
            <circle cx="50" cy="50" r="3" fill="currentColor" />
          </svg>
        </div>
        <p><strong>{60 - arrival} minutes left</strong>
          Anna wants to join a European study. Miss the noon age check and she waits a month.
          Your desk holds her record for two US requests it cannot fill. Should she have to wait?</p>
      </div>
    </div>
  </>;
}

const routes = {
  hold: { name: "Hold all three", minutes: null, task: "Wait for both US requests to clear" },
  checklist: { name: "Try a checklist", minutes: 15, task: "Staff check each purpose by hand" },
  exchange: { name: "Use the exchange", minutes: 5, task: "Software checks each request for staff review" },
} as const;
type Route = keyof typeof routes;
type RosterAction = "confirm" | "return" | null;
type Study = ReturnType<typeof reviewRequest>;

// Timing assumptions belong only to this exercise. They cannot authorize a request.
export function useDecisionRoom() {
  const [route, setRoute] = useState<Route>("hold");
  const [arrival, setArrival] = useState(50);
  const [minutes, setMinutes] = useState<number>(routes.exchange.minutes);
  const [withdrawn, setWithdrawn] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [research, setResearch] = useState<PacketPlan>("requested");
  const [roster, setRoster] = useState<RosterAction>(null);
  return {
    sharing: { route, setRoute, arrival, setArrival, minutes, setMinutes, withdrawn, setWithdrawn, narrow, setNarrow,
      research, setResearch, roster, setRoster, pilot: usePilot(), recipient: useRecipient() },
    review: useOperatorTimeline(),
  };
}

function time(minute: number) {
  return (11 + Math.floor(minute / 60)) + ":" + String(minute % 60).padStart(2, "0");
}

function studyPreview(row: Study) {
  return row.packet.map((field, index) => {
    const value = row.preview[index];
    if (field === "id") return "Record ending " + value.slice(-3);
    if (field === "birthDate") {
      return "Born " + new Date(value).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
    }
    return value;
  }).join(" · ");
}

function rosterOutcome(row: Study, decision: RosterAction, onTime: boolean) {
  if (!row.granted) return "Research permission withdrawn. Keep Anna off the list.";
  if (!row.packet.length) return "No details to check. Ask the records desk for a separate review.";
  const birthDate = row.preview[row.packet.indexOf("birthDate")];
  if (decision === "return") return birthDate
    ? "This adds a second review. You already have the date needed to decide."
    : "The desk needs to supply a birth date. Anna could miss today’s review. Try including it in the original request.";
  if (decision === "confirm") {
    if (!birthDate) return "Row still open. You cannot confirm age without the birth date.";
    if (birthDate >= "1990-01-01") return "The date falls outside the study requirement. Keep Anna off the list.";
    return onTime ? "Age confirmed. Anna can go to today’s review. The study team still decides enrollment."
      : "Age confirmed after noon. The coordinator needs to arrange next month’s review.";
  }
  return birthDate ? "Can you confirm her age?" : "You can match the record. Can you finish the check?";
}

function comparison(study: Study, arrival: number, minutes: number, held: boolean) {
  if (!study.granted) return "Anna withdrew permission. Leaving her off the list is the right outcome at any speed.";
  if (held) return "Waiting for both US requests costs Anna today’s review. Try reviewing the requests separately.";
  if (study.plan === "hold") return "The desk has held the study request. Compare the details it can prepare before noon.";
  if (!study.ready) return "Neither method solves a missing birth date. Change what the study team receives.";
  const remaining = 60 - arrival;
  if (minutes > remaining && remaining >= routes.checklist.minutes) return "Only the checklist meets the deadline. Find out why the software review took longer before you expand it.";
  if (remaining >= routes.checklist.minutes) return "Both methods leave time to check age. A checklist could solve this delay without buying software.";
  if (remaining >= minutes) return "Only the exchange can meet noon here. Test how often requests arrive this late before investing.";
  return "Even the exchange would miss noon. Ask the study coordinator to move the request earlier.";
}

export function DisclosureQueue({ route, setRoute, arrival, setArrival, minutes, setMinutes, withdrawn, setWithdrawn, narrow, setNarrow,
  research, setResearch, roster, setRoster, pilot, recipient }: ReturnType<typeof useDecisionRoom>["sharing"]) {
  const [practiceOpen, setPracticeOpen] = useState(false);
  const held = route === "hold";
  const rows = queue.map(item => {
    const plan = item.purpose === "research" ? research : item.purpose === "derivative" && narrow ? "identifiers" : "requested";
    return reviewRequest(item, held ? "hold" : plan, item.purpose !== "research" || !withdrawn);
  });
  const study = rows[0];
  const total = rows.reduce((sum, row) => sum + row.packet.length, 0);
  const duration = route === "exchange" ? minutes : routes[route].minutes;
  const finish = duration === null ? null : arrival + duration;
  const onTime = finish !== null && finish <= 60;
  const confirmed = roster === "confirm" && study.ready && onTime;
  const verdict = withdrawn ? "Permission withdrawn" : held ? "Anna waits" :
    !study.ready ? "Age check blocked" : !onTime ? "Too late for today" :
    confirmed ? "Ready for review" : roster === "return" ? "Extra review requested" : "Time to check age";
  const lesson = comparison(study, arrival, minutes, held);
  const result = useRef<HTMLDivElement>(null);
  function changeRoute(next: Route) {
    result.current?.scrollIntoView({ block: "nearest" });
    if (next === route) return;
    setRoute(next);
    setRoster(null);
    if (next === "hold") { setResearch("requested"); setNarrow(false); }
  }
  return <div className={styles.paper} data-case-opening="exchange">
    <div className={styles.frame}>
      <Masthead arrival={arrival} />
      <section className={styles.file} aria-label="Sharing requests">
        <div className={styles.desk}>
          <div>
            <h2 id="business-choice" tabIndex={-1}>How should the desk handle Anna’s requests?</h2>
            <p>{withdrawn ? "Anna has withdrawn research permission." : "Anna agreed to all three uses."} The rules also depend on who asks and where they work.</p>
          </div>
          <div role="group" aria-label="Time the requests arrive">
            <strong>Requests arrive at</strong>
            <div className={styles.choices}>
              {[40, 45, 50, 57].map(min => <button type="button" key={min} aria-pressed={arrival === min}
                onClick={() => { if (arrival !== min) setRoster(null); setArrival(min); }}>{time(min)}</button>)}
            </div>
          </div>
        </div>
        <div className={styles.methods} role="group" aria-label="Review choices">
          {(Object.keys(routes) as Route[]).map(key => {
            const option = routes[key];
            const elapsed = key === "exchange" ? minutes : option.minutes;
            return <button type="button" key={key} aria-pressed={route === key} aria-label={option.name} aria-describedby={"time-" + key} onClick={() => changeRoute(key)}>
              <strong>{option.name}</strong><span>{option.task}</span>
              <b id={"time-" + key}>{elapsed ? elapsed + " min · " + time(arrival + elapsed) : "No reply by noon"}</b>
            </button>;
          })}
        </div>
        <div ref={result} className={styles.strip} role="status" aria-atomic>
          <strong>{verdict}</strong>
          <span>{total} details prepared · {withdrawn ? "Research off" : held ? "3 requests waiting" : "2 US tasks restricted"}</span>
          <p>{lesson}{narrow ? " Two extra details support no extra task." : ""}</p>
        </div>
        <div className={styles.assumption}>
          <p>Times include staff review. These estimates are fictional. No records are sent.</p>
          <label>Test exchange time
            <select value={minutes} onChange={e => {
              setMinutes(Number(e.target.value));
              if (route === "exchange") setRoster(null);
            }}>
              {[5, 10, 18].map(value => <option key={value} value={value}>{value} minutes</option>)}
            </select>
          </label>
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
              <strong>{row.granted ? row.outcome : "Consent withdrawn"}</strong>
              {row.purpose === "research" ? <span>{withdrawn ? "Respect Anna’s decision" : !row.ready ? "Records desk to review" : confirmed ? "Coordinator checked age" : onTime ? "Coordinator to confirm" : "Ask about the next review"}</span> :
                <span>{held ? "Awaiting the desk" : row.purpose === "treatment" ? "Care team to check local intake records" : "Clinician needs another way to verify names"}</span>}
            </div>
            {row.purpose === "research" && !held && <section className={styles.research} aria-label="Study coordinator">
              <div>
                <strong>What would you give the coordinator?</strong>
                <div role="group" aria-label="Study details" className={styles.choices}>
                  {([["hold", "Hold for review"], ["identifiers", "Number and type"], ["requested", "Include birth date"]] as const).map(([key, label]) =>
                    <button type="button" key={key} disabled={!row.granted} aria-pressed={row.plan === key} onClick={() => {
                      if (row.plan !== key) setRoster(null);
                      setResearch(key);
                    }}>{label}</button>)}
                </div>
                <p>Each choice restarts the check from {time(arrival)}.</p>
              </div>
              <div aria-label="Study preview" role="region">
                <strong>Take the coordinator’s seat</strong>
                <p>The study requires a birth date before 1990.</p>
                {row.packet.length > 0 && <p className={styles.preview}>{studyPreview(row)}</p>}
                <div role="group" aria-label="Roster decision" className={styles.choices}>
                  <button type="button" aria-pressed={roster === "confirm"} disabled={!row.granted} onClick={() => setRoster("confirm")}>Confirm age</button>
                  <button type="button" aria-pressed={roster === "return"} disabled={!row.granted} onClick={() => setRoster("return")}>Return to steward</button>
                </div>
                <p aria-live="polite">{rosterOutcome(row, roster, onTime)}</p>
              </div>
            </section>}
            {row.purpose === "derivative" && !held && <section className={styles.trim}>
              <button type="button" aria-pressed={narrow} onClick={() => setNarrow(!narrow)}>Leave out Anna’s name</button>
              <p aria-live="polite">{narrow ? "The clinician can compare record numbers. The list contains names only, so the extra details cannot identify Anna." :
                "The local rule allows a record number and type. Should the clinician get them if the job needs a name?"}</p>
            </section>}
          </li>)}
        </ul>
        <div className={styles.event}>
          <button type="button" aria-pressed={withdrawn} onClick={() => { setWithdrawn(!withdrawn); setRoster(null); }}>{withdrawn ? "Anna gives permission again" : "Anna withdraws permission"}</button>
          <p>Change Anna’s choice for research alone. {withdrawn ? "The study team must stop. The US requests keep their own restrictions." : "Anna currently allows research."}</p>
        </div>
        <div className={styles.story}>
          <a href="https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/exchange.md" target="_blank" rel="noopener noreferrer">
            SafetyMP · Would two more details help anyone finish? ↗
          </a>
        </div>
      </section>
      <Pilot {...pilot} lesson={lesson} />
      <Recipient {...recipient} />
      <div className={styles.nextStep}>
        <p>What if Anna changes her mind after sharing begins? Follow one withdrawal across the exchange and two study offices.</p>
        <a href="#operator">Investigate a withdrawal <ArrowRight size={16} aria-hidden /></a>
      </div>
      <details className={styles.followup} onToggle={e => setPracticeOpen(e.currentTarget.open)}>
        <summary id="technical-options">Technical evidence</summary>
        {practiceOpen && <AccessPractice />}
        <ScopeCheck rows={rows} key={rows.map(row => row.plan + row.granted).join("/")} />
        <nav className={styles.more} aria-label="Request evidence">
          {rows.map(row => <a key={row.id} href={caseLink(row.purpose, row.granted, "fields", "selected", false, row.plan) + "/appendix"}>
            Technical details for {row.team} <ArrowRight aria-hidden size={15} /></a>)}
        </nav>
        <button type="button" onClick={event => {
          const details = event.currentTarget.closest("details");
          if (details) details.open = false;
          focusSection("business-choice");
        }}>Back to my decision</button>
      </details>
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
