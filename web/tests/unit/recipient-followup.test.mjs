import assert from 'node:assert/strict';
import test from 'node:test';
import { assessRecipientFollowup } from '../../src/lib/recipient-followup.ts';

const notice = { revision: 'W-02', purpose: 'research', effectiveAt: 20 };
const delivery = { recipient: 'org-a', packet: 'PACK-1', purpose: 'research', deliveredAt: 10 };
const address = { ...delivery, revision: notice.revision, recordedAt: 25 };

test('a blocked read and acknowledged notice leave earlier recipient use unresolved', () => {
  const result = assessRecipientFollowup(notice, [delivery], [{ ...address, kind: 'notice-received' }]);
  assert.equal(result[0].status, 'acknowledged');
  assert.equal(result[0].next, 'request-disposition');
  assert.equal(Object.hasOwn(result[0], 'deleted'), false);
});

test('a positive reply must match the withdrawal, packet, purpose, recipient and observation time', () => {
  const report = { ...address, kind: 'restriction-reported' };
  const mismatches = [
    { ...report, revision: 'W-01' }, { ...report, packet: 'PACK-2' },
    { ...report, purpose: 'treatment' }, { ...report, recipient: 'org-b' },
    { ...report, recordedAt: 19 }, { ...report, recordedAt: NaN },
  ];
  assert.equal(assessRecipientFollowup(notice, [delivery], mismatches)[0].status, 'unobserved');
  const rows = assessRecipientFollowup(notice, [delivery, { ...delivery, recipient: 'org-b' }], [report]);
  assert.equal(rows[0].next, 'review-retention');
  assert.equal(rows[1].next, 'request-disposition');
});

test('conflicting reports are not resolved by input order or duplicates', () => {
  const report = { ...address, kind: 'restriction-reported' };
  const active = { ...address, kind: 'still-in-use' };
  for (const replies of [[report, active, report], [active, report]]) {
    const result = assessRecipientFollowup(notice, [delivery], replies)[0];
    assert.equal(result.status, 'conflicting');
    assert.equal(result.next, 'reconcile-use');
  }
  assert.equal(assessRecipientFollowup(notice, [delivery], [active])[0].status, 'still-in-use');
});

test('counts only known earlier deliveries for the affected purpose', () => {
  assert.deepEqual(assessRecipientFollowup(notice, [
    { ...delivery, deliveredAt: 20 }, { ...delivery, purpose: 'treatment' },
  ], [{ ...address, kind: 'restriction-reported' }]), []);
});
