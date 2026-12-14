"use client";

import { useEffect, useState } from "react";
import fixture from "@/lib/rule-replay.generated.json";
import { Source } from "./source-trace";
import styles from "./practice.module.css";

const matrix: Record<string, Record<string, number>> = fixture.matrix;

function publication(variant: string) {
  const roots = variant === "roots" ? ["chex", "consent"] : ["chex"];
  const revision = variant === "short" ? fixture.revision.slice(0, 7)
    : variant === "unknown" ? "f".repeat(40) : fixture.revision;
  const files: Record<string, string> = { [variant === "rename" ? "moved.rego" : "authz.rego"]:
    fixture.source + (variant === "bytes" ? "\n" : "") };
  if (variant === "extra") files["extra.rego"] = "";
  const names = Object.keys(files).sort();
  const bytes = names.map(name => files[name]).join("");
  return { roots, revision, files, names, bytes };
}

function RuleReplay({ enabled }: { enabled: boolean }) {
  const [purpose, setPurpose] = useState("derivative");
  const [route, setRoute] = useState("eu-home/us-visiting/false");
  const [consent, setConsent] = useState("granted");
  const [xp, setXp] = useState("T-HCO");
  const row = matrix[[purpose, consent, route].join("/")];
  const result = fixture.outcomes[row[xp]];
  return <div className={styles.log}>
    <h3>2 · Replay a request</h3>
    <p>Keep consent granted. Under Home → requester, permit the exception. Then change the purpose. What can leave the EU?</p>
    <div className={styles.pair}>
      <label>Request purpose
        <select disabled={!enabled} value={purpose} onChange={e => setPurpose(e.target.value)}>
          <option value="derivative">Derivative</option>
          <option value="treatment">Treatment</option>
          <option value="research">Research</option>
        </select>
      </label>
      <label>Consent data
        <select disabled={!enabled} value={consent} onChange={e => setConsent(e.target.value)}>
          <option value="granted">Granted · true</option>
          <option value="revoked">Revoked · false</option>
          <option value="string">Text “true”</option>
          <option value="no-purpose">Missing purpose</option>
          <option value="no-subject">Missing subject</option>
        </select>
      </label>
      <label>Exchange code (XP)
        <select disabled={!enabled} value={xp} onChange={e => setXp(e.target.value)}>
          {["T-HCO", "T-TREAT", "T-IAS", "unrecognized", "missing", ""].map(code =>
            <option key={code} value={code}>{code || "empty"}</option>)}
        </select>
      </label>
      <label>Home → requester
        <select disabled={!enabled} value={route} onChange={e => setRoute(e.target.value)}>
          <option value="eu-home/eu-home/false">EU → same office</option>
          <option value="eu-home/eu-visiting/false">EU → EU</option>
          <option value="us-home/us-visiting/false">US → US</option>
          <option value="eu-home/us-visiting/false">EU → US · standard</option>
          <option value="eu-home/us-visiting/true">EU → US · exception</option>
        </select>
      </label>
    </div>
    <div className={styles.result} aria-live="polite">
      {enabled ? <>
        {result.allow ? "Allow" : "Refuse"} · {result.reason}
        <code>{result.fields.length} fields · {result.fields.join(", ") || "nothing returned"}</code>
      </> : "Replay paused. Restore the pinned publication to test its rule."}
    </div>
    <p className={styles.small}>Recorded outputs from 450 OPA cases. XP checks the code list only. Missing and empty codes pass. A grant must be the boolean true.</p>
  </div>;
}

export function PolicyPractice() {
  const [variant, setVariant] = useState("clean");
  const [run, setRun] = useState(0);
  const [hash, setHash] = useState({ bytes: "", digest: "" });
  const { roots, revision, files, names, bytes } = publication(variant);
  useEffect(() => {
    let active = true;
    async function check() {
      let digest = "";
      try {
        const data = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(bytes));
        digest = Array.from(new Uint8Array(data), b => b.toString(16).padStart(2, "0")).join("");
      } catch { /* Leave the replay closed without Web Crypto. */ }
      if (active) setHash({ bytes, digest });
    }
    void check();
    return () => { active = false; };
  }, [bytes]);
  const local = roots.length !== 1 || roots[0] !== "chex" ? "Only the chex root belongs in the bundle."
    : !files["authz.rego"] ? "Missing authz.rego."
    : !/^[a-f0-9]{40}$/.test(revision) ? "Expected a 40-character revision."
    : hash.bytes !== bytes ? "Checking SHA-256…"
    : !hash.digest ? "Web Crypto unavailable. Use HTTPS or localhost."
    : hash.digest !== fixture.digest ? "SHA-256 differs." : "";
  const compare = local ? "Waiting for local checks."
    : revision !== fixture.revision ? "Revision outside this snapshot."
    : names.length !== 1 || files["authz.rego"] !== fixture.source ? "File inventory differs despite matching bytes." : "";
  return <section data-practice="policy" aria-label="Policy practice" className={styles.practice}>
    <div className={styles.title}>
      <h2>Would you trust this copy of the rule?</h2>
      <button type="button" onClick={() => { setVariant("clean"); setRun(run + 1); }}>Reset policy practice</button>
    </div>
    <p>Try adding an empty file. The digest still matches. Check the filenames before relying on a decision from this publication.</p>
    <div className={styles.grid}>
      <div>
        <h3>1 · Check a publication</h3>
        <label>Bundle variant
          <select value={variant} onChange={e => setVariant(e.target.value)}>
            <option value="clean">Pinned exchange publication</option>
            <option value="extra">Add an empty rule file</option>
            <option value="rename">Rename the required file</option>
            <option value="bytes">Add one newline</option>
            <option value="roots">Add consent to manifest roots</option>
            <option value="short">Shorten the revision</option>
            <option value="unknown">Use another full revision</option>
          </select>
        </label>
        <p className={styles.readout}>{names.join(" + ")} · roots {JSON.stringify(roots)} · {revision.slice(0, 10)}</p>
        <div aria-live="polite" className={styles.gates}>
          <div><strong>Local check · </strong>{local || "Pass. Layout, revision format and SHA-256 match."}</div>
          <div><strong>Pinned comparison · </strong>{compare || "Pass. Revision, names and contents match."}</div>
        </div>
        <p className={styles.small}>This browser checks a bundled snapshot. Run <code>verify.sh --compare</code> with a trusted checkout for Git ancestry and blob checks. Neither proves a receiving office installed the rule.</p>
      </div>
      <RuleReplay key={run} enabled={!compare} />
    </div>
    <div className={styles.links}>
      <Source project="policy" file="authz.rego" label="Published rule" />
      <Source project="policy" file="scripts/verify.sh" label="Mirror CLI" />
      <Source project="policy" file="scripts/test-canonical-publication.sh" label="Rejection tests" />
      <Source project="policy" file="scripts/test-verify-cli.sh" label="CLI tests" />
      <Source file="web/scripts/check-policy-replay.mjs" label="OPA replay generator" />
      <Source file="web/tests/e2e/practice.spec.ts" label="Workflow tests" />
    </div>
  </section>;
}
