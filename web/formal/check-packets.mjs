import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { projectFields } from '../src/lib/packet-projection.ts';

const root = new URL('../', import.meta.url);
const run = (...args) => execFileSync('lean', ['-DwarningAsError=true', '--run', 'formal/Packet.lean', ...args],
  { cwd: root, encoding: 'utf8' });
assert.equal(run(), readFileSync(new URL('src/lib/packet-plans.json', root), 'utf8'),
  'Regenerate the browser plans using lean --run formal/Packet.lean');
const vectors = JSON.parse(run('--vectors'));
for (const [proposed, allowed, expected] of vectors) {
  assert.deepEqual(projectFields(proposed, allowed), expected,
    JSON.stringify({ proposed, allowed }));
}
console.log(`Verified ${vectors.length} field proposals against the Lean projection.`);
