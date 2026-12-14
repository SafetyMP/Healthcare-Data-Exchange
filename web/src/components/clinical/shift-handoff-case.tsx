"use client";

import { ArrowRightLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { clock } from "./operator-model";
import { briefAt, handoffTimes, type HandoffTime } from "./shift-handoff";
import base from "./pilot-case.module.css";
import styles from "./shift-handoff.module.css";

export function ShiftHandoffCase() {
  const [cutoff, setCutoff] = useState<HandoffTime>(550);
  const [attempt, setAttempt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);
  return <div className={base.casePage}>
    <header className={base.masthead}>
      <span><ArrowRightLeft aria-hidden="true" /> Healthcare Data Exchange</span>
      <nav aria-label="Related exercises"><a href="#operator">Back to access review</a><a href="#research-request">Privacy desk</a><a href="#operator/d">Operator file D</a></nav>
    </header>
    <div className={base.caseBody}>
      <header className={styles.intro}>
        <div>
          <p className={styles.eyebrow}>Privacy lead · Fictional shift W-17</p>
          <h1 tabIndex={-1} ref={heading}>Did access stop at 09:00?</h1>
          <p>Anna withdrew research permission. Before the roster meeting, brief the next shift on new reads and two copies already sent. Choose one action for each record, then check your briefing.</p>
        </div>
        <div className={styles.clock}>
          <p>Review cutoff · <strong>UTC</strong></p>
          <div role="group" aria-label="Evidence cutoff">
            {handoffTimes.map(time => <button type="button" key={time} aria-pressed={cutoff === time} onClick={() => setCutoff(time)}>{clock(time)}</button>)}
          </div>
          <small>Changing time starts a fresh review.</small>
        </div>
      </header>
      <Review key={cutoff + "-" + attempt} cutoff={cutoff} restart={() => {
        setAttempt(attempt + 1);
        heading.current?.focus();
      }} />
      <aside className={styles.related}>
        <strong>Explore each role separately</strong>
        <p>This fixed simulation uses the gateway responses from <a href="#operator/d">file D</a>. The <a href="#research-request">disclosure desk</a> and <a href="#recipient-followup">other recipient examples</a> are independent. Nothing is sent.</p>
      </aside>
    </div>
  </div>;
}

function Review({ cutoff, restart }: { cutoff: HandoffTime; restart: () => void }) {
  const [index, setIndex] = useState(0);
  const [choices, setChoices] = useState<Record<number, string>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const prior = useRef(0);
  const { items, title, limit } = briefAt(cutoff);
  const item = items[index];
  useEffect(() => {
    if (prior.current !== index) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.closest("section")?.scrollIntoView({ block: "start" });
      prior.current = index;
    }
  }, [index]);

  if (!item) return <section className={styles.report} aria-labelledby="brief-title">
    <p className={styles.eyebrow}>Fictional case {title}</p>
    <h2 id="brief-title" tabIndex={-1} ref={heading}>Three actions for the next shift</h2>
    {items.map((row, i) => <article key={row.title}>
      <h3>{row.title}</h3>
      <div>
        {choices[i] !== row.expected && <p className={styles.correction}>Revise your choice “{Object.entries(row.options).find(([id]) => id === choices[i])?.[1]}”</p>}
        <strong>{row.action}</strong>
        <p>{row.note}</p>
        <details><summary>Show evidence</summary><Timeline item={row} /></details>
      </div>
    </article>)}
    <p>{limit}</p>
    <NextShift cutoff={cutoff} />
    <div className={styles.tools}>
      <button type="button" onClick={restart}>Start over</button>
    </div>
  </section>;

  return <section aria-label="Shift review" className={styles.review}>
    <ol aria-label="Review progress" className={styles.steps}>
      {items.map((row, i) => <li key={row.title} aria-current={index === i ? "step" : undefined}>
        <span>{i + 1}</span> <b>{row.title}</b>
      </li>)}
    </ol>
    <div className={styles.work}>
      <div>
        <h2 ref={heading} tabIndex={-1}>{item.title}</h2>
        <Timeline item={item} />
      </div>
      <form onSubmit={event => {
        event.preventDefault();
        if (choices[index]) setIndex(index + 1);
      }}>
        <fieldset>
          <legend>{item.question}</legend>
          {Object.entries(item.options).map(([id, label]) => <label key={id}>
            <input type="radio" name="action" checked={choices[index] === id} value={id}
              onChange={() => setChoices({ ...choices, [index]: id })} />
            {label}
          </label>)}
        </fieldset>
        <div className={styles.tools}>
          {index > 0 && <button type="button" onClick={() => setIndex(index - 1)}>Back</button>}
          <button type="submit" disabled={!choices[index]} className={styles.next}>
            {index === items.length - 1 ? "Check my briefing" : "Next record"}<ArrowRight aria-hidden="true" size={18}/>
          </button>
        </div>
      </form>
    </div>
  </section>;
}

function Timeline({ item }: { item: ReturnType<typeof briefAt>["items"][number] }) {
  return <>
    <ol className={styles.timeline}>
      {item.events.map(event => <li key={event.at}>
        <time>{clock(event.at)}</time> <span>{event.text}</span>
      </li>)}
    </ol>
    {item.empty && <p>{item.empty}</p>}
  </>;
}

function NextShift({ cutoff }: { cutoff: HandoffTime }) {
  const [selected, setSelected] = useState<number | null>(null);
  const { items } = briefAt(cutoff);
  const questions = [
    cutoff === 550 ? "Which permission did the service use at 09:04? Trace the response with the privacy lead." :
      "Has the service checked the same team and purpose since 09:00? Ask for the response.",
    "When did North last use N-24? Ask its coordinator for a handling report.",
    cutoff === 550 ? "Which work continued on S-31? Compare the analyst’s account with the coordinator’s." :
      "Where does South still keep S-31? Confirm what its restriction covers.",
  ];
  return <>
    <h3>Who will you brief first?</h3>
    <div className={styles.tools}>
      {["Service owner", "North coordinator", "South privacy lead"].map((name, i) =>
        <button type="button" key={name} aria-pressed={selected === i}
          className={selected === i ? styles.next : undefined} onClick={() => setSelected(i)}>{name}</button>)}
    </div>
    <div aria-live="polite">
      {selected !== null && <section aria-label="Next shift briefing">
        <strong>{items[selected].title} · {items[selected].action}</strong>
        <p>{questions[selected]}</p>
        <p>Still open · {items.filter((_, i) => i !== selected).map(item => item.title).join(" and ")}. No message was sent.</p>
      </section>}
    </div>
  </>;
}
