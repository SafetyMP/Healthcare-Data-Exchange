import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import fc from "fast-check";
import ts from "typescript";
import { consentHistory, invalidConsent as malformedConsent, invalidRequester } from "./demo-arbitraries.js";

const source = readFileSync(new URL("../../src/lib/demo.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

// Run the real demo module in isolation. Previews and invalid consent edits
// must neither change browser storage nor dispatch activity or make requests.
function demoFixture({ onWrite, onEvent, onFetch }) {
  const demo = {};
  vm.runInNewContext(compiled, {
    exports: demo,
    process: { env: { NEXT_PUBLIC_DEMO_MODE: "true" } },
    window: {
      sessionStorage: { getItem: () => null, setItem: onWrite },
      dispatchEvent: onEvent,
    },
    Event,
    fetch: onFetch,
  });
  return demo;
}

function previewFixture(t) {
  let sideEffects = 0;
  const unexpected = () => { sideEffects += 1; };
  t.after(() => assert.equal(sideEffects, 0, "Unexpected side effect in demo preview"));
  return demoFixture({ onWrite: unexpected, onEvent: unexpected, onFetch: unexpected });
}

const purposes = ["treatment", "research", "derivative"];
const localTeams = { EU: ["eu-home", "eu-visiting"], US: ["us-home", "us-clinician"] };
const teams = [...localTeams.EU, ...localTeams.US];

test("malformed demo inputs neither grant access nor mutate consent or activity", (t) => {
  const demo = previewFixture(t);
  fc.assert(fc.property(
    fc.constantFrom(...demo.DEMO_PATIENTS),
    fc.constantFrom(...purposes),
    invalidRequester(teams),
    malformedConsent,
    ({ id, region }, purpose, requester, value) => {
      const before = demo.getDemoConsent(id, purpose);
      const denied = demo.previewPatient(id, purpose, requester, true);
      assert.equal(denied.status, 401);
      assert.equal(denied.data, undefined);
      const preview = demo.previewPatient(id, purpose, localTeams[region][0], value);
      assert.equal(preview.status, 403);
      assert.equal(preview.data, undefined);
      assert.equal(demo.simulateConsent(id, purpose, value).status, 400);
      assert.equal(demo.getDemoConsent(id, purpose), before);
      assert.equal(demo.getDemoActivity().length, 0);
    },
  ), { seed: 20261213, numRuns: 256 });
});

test("a sequence of consent edits changes only the selected patient and purpose", () => {
  const demo = demoFixture({
    onWrite: () => {},
    onEvent: () => {},
    onFetch: () => assert.fail("Demo consent must stay local"),
  });
  const ids = Array.from(demo.DEMO_PATIENTS, ({ id }) => id);
  const pairs = ids.flatMap((id) => purposes.map((purpose) => [id, purpose]));
  const snapshot = () => pairs.map(([id, purpose]) => demo.getDemoConsent(id, purpose));
  const initial = snapshot();
  fc.assert(fc.property(consentHistory(ids, purposes), (history) => {
    // Every generated history and every shrinking attempt starts from the same state.
    demo.resetDemo();
    assert.deepEqual(snapshot(), initial);
    const expected = [...initial];
    for (const { id, purpose, granted } of history) {
      assert.equal(demo.simulateConsent(id, purpose, granted).status, 200);
      expected[pairs.findIndex(([i, p]) => i === id && p === purpose)] = granted;
      assert.deepEqual(snapshot(), expected);
    }
    assert.equal(demo.getDemoActivity().length, Math.min(history.length, 30));
  }), { seed: 20261214, numRuns: 200 });
});

test("every synthetic preview honors explicit consent and limits the cross-region derivative", (t) => {
  const demo = previewFixture(t);
  assert.equal(demo.DEMO_PATIENTS.length, 4);
  for (const { id, region } of demo.DEMO_PATIENTS) {
    for (const purpose of purposes) {
      for (const team of teams) {
        const local = localTeams[region].includes(team);
        const limited = region === "EU" && team === "us-clinician" && purpose === "derivative";
        for (const granted of [false, true]) {
          const result = demo.previewPatient(id, purpose, team, granted);
          const label = [id, purpose, team, granted].join(" / ");
          if (!granted || !(local || limited)) {
            assert.equal(result.status, 403, label);
            assert.equal(result.body.reason, granted ? "residency_denied" : "consent_required", label);
            assert.equal(result.data, undefined, label);
            continue;
          }
          assert.equal(result.status, 200, label);
          assert.equal(result.data.patient.id, id, label);
          const fields = limited
            ? ["id", "resourceType"]
            : ["birthDate", "gender", "id", "name", "resourceType"];
          assert.deepEqual(Object.keys(result.data.patient).sort(), fields, label);
          assert.deepEqual([...result.data.min_necessary_fields].sort(), fields, label);
        }
      }
    }
  }
  assert.equal(demo.getDemoActivity().length, 0);
});

test("near-miss requester labels and nonboolean consent leave all synthetic records unchanged", (t) => {
  const demo = previewFixture(t);
  const invalidTeams = teams.flatMap((team) => [team.toUpperCase(), " " + team, team + " ", [team]]);
  const invalidConsent = [null, undefined, 0, 1, "true", "false", [true], { granted: true }];
  for (const { id, region } of demo.DEMO_PATIENTS) {
    for (const purpose of purposes) {
      const prior = demo.getDemoConsent(id, purpose);
      for (const team of invalidTeams) {
        const result = demo.previewPatient(id, purpose, team, true);
        assert.equal(result.status, 401);
        assert.equal(result.body.reason, "invalid_credential");
        assert.equal(result.data, undefined);
      }
      for (const value of invalidConsent) {
        const preview = demo.previewPatient(id, purpose, localTeams[region][0], value);
        assert.equal(preview.status, 403);
        assert.equal(preview.body.reason, "consent_required");
        assert.equal(preview.data, undefined);
        const edit = demo.simulateConsent(id, purpose, value);
        assert.equal(edit.status, 400);
        assert.equal(edit.body.reason, "invalid_consent");
        assert.equal(demo.getDemoConsent(id, purpose), prior);
      }
    }
  }
  assert.equal(demo.getDemoActivity().length, 0);
});
