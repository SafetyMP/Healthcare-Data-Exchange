"use client";

import { useState } from "react";
import { DEMO_PATIENTS, previewPatient } from "@/lib/demo";
import { exchangeFeatures, policyFeatures, type Project } from "./feature-guide";
import { Source } from "./source-trace";
import styles from "./feature-explorer.module.css";

function Preview() {
  const [patient, setPatient] = useState(DEMO_PATIENTS[0].id);
  const [purpose, setPurpose] = useState("derivative");
  const [granted, setGranted] = useState(true);
  const result = previewPatient(patient, purpose, "us-clinician", granted);
  return <>
    <label>Synthetic patient
      <select value={patient} onChange={e => setPatient(e.target.value)}>
        {DEMO_PATIENTS.map(item => <option key={item.id} value={item.id}>{item.region} · {item.name}</option>)}
      </select>
    </label>
    <label>Purpose for US clinician
      <select value={purpose} onChange={e => setPurpose(e.target.value)}>
        <option value="derivative">Derivative</option>
        <option value="treatment">Treatment</option>
        <option value="research">Research</option>
      </select>
    </label>
    <label className={styles.consent}>
      <input type="checkbox" checked={granted} onChange={e => setGranted(e.target.checked)} />
      Grant this purpose
    </label>
    <div aria-live="polite" className={styles.answer}>
      {result.status} · {result.ok ? Object.keys(result.data.patient as object).join(", ") : result.error}
    </div>
  </>;
}

const baseline = { "authz.rego": "A" };
const samples: Record<string, Record<string, string>> = {
  "Original file": baseline,
  "Extra empty file": { ...baseline, "extra.rego": "" },
  "Renamed file": { "rules.rego": "A" },
  "Changed contents": { "authz.rego": "B" },
};

function Inventory() {
  const [change, setChange] = useState("Extra empty file");
  const files = samples[change];
  const names = Object.keys(files).sort();
  const sameBytes = names.map(name => files[name]).join("") === baseline["authz.rego"];
  const sameInventory = names.length === 1 && files["authz.rego"] === baseline["authz.rego"];
  return <>
    <label>Compare against authz.rego = “A”
      <select value={change} onChange={e => setChange(e.target.value)}>
        {Object.keys(samples).map(name => <option key={name}>{name}</option>)}
      </select>
    </label>
    <div aria-live="polite" className={styles.answer}>
      {names.map(name => <div key={name}>{name} = “{files[name]}”</div>)}
      <strong>Byte stream {sameBytes ? "matches" : "differs"} · Named files {sameInventory ? "match" : "differ"}</strong>
    </div>
  </>;
}

export function ExploreButton({ project }: { project: Project }) {
  const features = project === "policy" ? policyFeatures : exchangeFeatures;
  return <button type="button" onClick={() => {
    const section = document.getElementById(project + "-explorer");
    section?.querySelector("select")?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: "start" });
  }}>
    Browse {features.length} {project === "policy" ? "policy mirror" : "exchange"} areas ↓
  </button>;
}

export function FeatureExplorer({ project }: { project: Project }) {
  const features = project === "policy" ? policyFeatures : exchangeFeatures;
  const [index, setIndex] = useState(0);
  const feature = features[index];
  const title = project === "policy" ? "Policy mirror explorer" : "Exchange explorer";
  return <section className={styles.explorer} aria-label={title} data-explorer={project} id={project + "-explorer"}>
    <div className={styles.top}>
      <h2>{title}</h2>
      <label>Explore {features.length} areas
        <select value={index} onChange={e => setIndex(Number(e.target.value))}>
          {features.map((item, i) => <option key={item.name} value={i}>{item.name}</option>)}
        </select>
      </label>
    </div>
    <div className={styles.body}>
      <div>
        <div aria-live="polite">
          <h3>{feature.scope}</h3>
          <p>{feature.behavior}</p>
        </div>
        {feature.lab && <div className={styles.lab}>{feature.lab === "preview" ? <Preview /> : <Inventory />}</div>}
        <p><strong>Verify separately. </strong>{feature.check}</p>
      </div>
      <div className={styles.files}>
        <h3>Source and checks · GitHub</h3>
        {feature.links.map(([label, file, owner = project]) =>
          <Source key={owner + file} project={owner} file={file} label={label} />)}
      </div>
    </div>
  </section>;
}
