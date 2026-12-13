import assert from "node:assert/strict";
import test from "node:test";
import { briefAt } from "../../src/components/clinical/shift-handoff.ts";

test("the early handoff cannot use a future reply or gateway check", () => {
  const early = briefAt(543);
  assert.deepEqual(early.items.map(row => row.expected), ["verify", "request-disposition", "review-retention"]);
  assert.doesNotMatch(early.text, /09:0[4-9]|still in use|conflicting|permitted read/);
  assert.match(early.text, /No matching gateway response/);
  assert.match(early.text, /Deletion remains unverified/);
});

test("later evidence changes the gateway and South decisions independently", () => {
  const late = briefAt(550);
  assert.deepEqual(late.items.map(row => row.expected), ["escalate", "request-disposition", "reconcile-use"]);
  assert.deepEqual(late.items[1], briefAt(543).items[1]);
  assert.match(late.text, /09:04.*3 fields[\s\S]*09:08.*denied/);
  assert.match(late.text, /S-31[\s\S]*09:03.*stopped[\s\S]*09:07.*still in use/);
  assert.match(late.text, /W-17/);
  for (const row of late.items) assert.equal(row.options[row.expected], row.action);
});
