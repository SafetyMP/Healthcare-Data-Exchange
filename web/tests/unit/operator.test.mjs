import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assessObservations, decisions, observations, operatorHref, operatorResult, parseOperatorRoute, shift,
} from '../../src/components/clinical/operator-model.ts';

const [denial] = observations.b;
const [access] = observations.d;
const action = (...rows) => assessObservations(shift, rows).action;

test('shift files retain the same conclusion across choices and guide reloads', () => {
  for (const [packet, expected] of Object.entries({ a: 'verify', b: 'confirm', c: 'verify', d: 'escalate' })) {
    for (const choice of Object.keys(decisions)) {
      const route = { guide: true, packet, choice, stage: 'gateway' };
      assert.deepEqual(parseOperatorRoute(operatorHref(route)), route);
      assert.equal(operatorResult(packet, choice).action, expected);
    }
  }
  assert.equal(parseOperatorRoute('#operator/other/unknown').choice, null);
});

test('the checked window excludes the withdrawal minute and includes the cutoff', () => {
  for (const row of [denial, access]) {
    for (const at of [shift.withdrawn, shift.cutoff + 1, 540.5, NaN, Infinity]) {
      assert.equal(action({ ...row, at }), 'verify');
    }
    for (const at of [shift.withdrawn + 1, shift.cutoff]) {
      assert.equal(action({ ...row, at }), action(row));
    }
    for (const key of ['gateway', 'team', 'patient', 'purpose']) {
      assert.equal(action({ ...row, [key]: 'another' }), 'verify');
      assert.equal(assessObservations({ ...shift, [key]: '' }, [{ ...row, [key]: '' }]).action, 'verify');
    }
  }
});

test('only a matching consent denial with zero returned fields supports confirmation', () => {
  for (const patch of [{ status: 401 }, { reason: 'jurisdiction_mismatch' }, { fields: undefined }]) {
    assert.equal(action({ ...denial, ...patch }), 'verify');
  }
  assert.equal(action(...observations.c, denial), 'confirm');
  assert.equal(action(denial, { ...access, patient: 'another' }), 'confirm');
  assert.equal(action({ ...denial, fields: 1 }), 'escalate');
  assert.equal(action({ ...access, fields: 0 }), 'escalate');
});

test('a later denial cannot erase access and reversed or repeated rows keep both observations', () => {
  for (const rows of [[access, denial], [denial, access], [access, denial, denial]]) {
    const result = assessObservations(shift, rows);
    assert.equal(result.action, 'escalate');
    assert.equal(result.denied.at, denial.at);
    assert.equal(result.access.at, access.at);
  }
});
