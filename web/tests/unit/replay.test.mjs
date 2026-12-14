import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const replay = JSON.parse(read("../../src/lib/rule-replay.generated.json"));

test("replayed publication is pinned to the exchange's published rule and revision", () => {
  const stamp = read("../../../.harness/policy-sync-stamp");
  assert.equal(replay.source, read("../../../policy/authz.rego"));
  assert.equal(createHash("sha256").update(replay.source).digest("hex"), replay.digest);
  assert.ok(stamp.includes("published_bundle_hash: " + replay.digest));
  assert.ok(stamp.includes("published_commit: " + replay.revision));
});

test("all 450 consent cases distinguish a refusal from an ordinary or exceptional response", () => {
  let checked = 0;
  for (const [row, cases] of Object.entries(replay.matrix)) {
    const [purpose, grant, home, requester, exception] = row.split("/");
    const cross = home.slice(0, 2) !== requester.slice(0, 2);
    for (const xp of ["missing", "", "T-TREAT", "T-IAS", "T-HCO", "unrecognized"]) {
      const actual = replay.outcomes[cases[xp]];
      const reason = grant !== "granted" ? "consent_required" : xp === "unrecognized" ? "xp_denied"
        : !cross ? "ordinary" : exception === "true" && purpose === "derivative" ? "cross_bloc_derivative" : "residency_denied";
      const fields = reason === "ordinary" ? ["id", "resourceType", "name", "birthDate", "gender"]
        : reason === "cross_bloc_derivative" ? ["id", "resourceType"] : [];
      assert.deepEqual(actual, { reason, fields, allow: !!fields.length });
      checked++;
    }
  }
  assert.equal(checked, 450);
});
