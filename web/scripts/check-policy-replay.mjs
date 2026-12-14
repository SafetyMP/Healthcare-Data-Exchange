// Reproduce the browser's bounded replay from the real OPA decision and Lean cases.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../../", import.meta.url));
const target = new URL("../src/lib/rule-replay.generated.json", import.meta.url);
const run = (cmd, args, input) => execFileSync(cmd, args, { cwd, input, encoding: "utf8" });
const source = readFileSync(new URL("../../policy/authz.rego", import.meta.url), "utf8");
const stamp = readFileSync(new URL("../../.harness/policy-sync-stamp", import.meta.url), "utf8");
const revision = stamp.match(/^published_commit: ([a-f0-9]{40})$/m)?.[1];
const digest = createHash("sha256").update(source).digest("hex");
assert.ok(revision && stamp.includes("published_bundle_hash: " + digest));
const cases = JSON.parse(run("lean", ["-DwarningAsError=true", "--run", "scripts/formal/Consent.lean"]));
const query = "[r | c := input[_]; req := c.request; flags := c.consent; r := data.chex.authz with input as req with data.consent as flags]";
const decisions = JSON.parse(run(".tools/bin/opa",
  ["eval", "--fail", "--format", "raw", "--stdin-input", "--data", "policy/authz.rego", query],
  JSON.stringify(cases)));
assert.equal(cases.length, 450);
assert.equal(decisions.length, cases.length);
const outcomes = [];
const matrix = {};
for (const [i, trial] of cases.entries()) {
  const actual = decisions[i];
  assert.equal(actual.allow, trial.allow);
  assert.deepEqual(actual.min_necessary_fields, trial.fields);
  // The exception can have a residual residency deny_reason even when allowed.
  const result = { allow: actual.allow, fields: actual.min_necessary_fields,
    reason: actual.allow ? actual.exception_label || "ordinary" : actual.deny_reason };
  let idx = outcomes.findIndex(item => JSON.stringify(item) === JSON.stringify(result));
  if (idx === -1) idx = outcomes.push(result) - 1;
  const r = trial.request;
  const [purpose, grant] = trial.name.split("/");
  const route = [r.home_jurisdiction, r.requester_jurisdiction, r.cross_bloc_permitted].join("/");
  const row = [purpose, grant, route].join("/");
  const cell = r.tefca_xp ?? "missing";
  matrix[row] ??= {};
  assert.ok(!Object.hasOwn(matrix[row], cell));
  matrix[row][cell] = idx;
}
const snapshot = JSON.stringify({ revision, digest, source, outcomes, matrix }) + "\n";
if (process.argv[2] === "--write") writeFileSync(target, snapshot);
else assert.equal(readFileSync(target, "utf8"), snapshot, "Replay is out of date. Review the published rule and regenerate.");
console.log("Verified 450 published-rule decisions against OPA and the Lean consent cases.");
