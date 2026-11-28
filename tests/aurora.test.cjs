const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Transfers } = require('../desktop/transfers.cjs');

test('advanced search supports extensions, bounds, exclusions and combined words', async () => {
  const { matchesSearch } = await import('../src/workspace.mjs');
  const file = { name: 'Project final.PDF', size: 2e6 };
  assert.equal(matchesSearch(file, 'project ext:pdf min:1mb max:3mb -draft'), true);
  for (const query of ['ext:png', 'min:3mb', 'max:1mb', '-final', 'not-here']) assert.equal(matchesSearch(file, query), false);
  assert.equal(matchesSearch({ name: 'Folder', size: 3e6, isDirectory: true }, 'min:1mb'), false);
});
test('glob selection escapes regex syntax and matches only full names', async () => {
  const { matchesGlob } = await import('../src/workspace.mjs');
  assert.equal(matchesGlob('hello.PDF', '*.pdf'), true);
  assert.equal(matchesGlob('file-01.txt', 'file-??.txt'), true);
  assert.equal(matchesGlob('a+b.txt', 'a+b.txt'), true);
  assert.equal(matchesGlob('ab.txt', 'a+b.txt'), false);
  assert.equal(matchesGlob('file-001.txt', 'file-??.txt'), false);
  assert.equal(matchesGlob('test', '*'.repeat(151)), false);
});
test('differences and ETA never claim same-size content equality', async () => {
  const { isDifferent, estimateTime, readPins } = await import('../src/workspace.mjs');
  assert.equal(isDifferent({ name: 'x', size: 5 }, [{ name: 'x', size: 5 }]), false);
  assert.equal(isDifferent({ name: 'x', size: 5 }, []), true);
  assert.equal(estimateTime({ state: 'running', speed: 10, bytes: 10, total: 110 }), '10s remaining');
  assert.equal(estimateTime({ state: 'queued', speed: 10, bytes: 0, total: 100 }), '');
  assert.deepEqual(readPins('{}'), []); assert.deepEqual(readPins('["ok",null,3]'), ['ok']);
});
test('cancel waiting leaves running transfers intact; prioritization rejects active jobs', () => {
  const queue = new Transfers({}, () => [], () => {}); queue.paused = true;
  queue.jobs = [{ id: 'active', state: 'running' }, { id: 'a', state: 'queued' }, { id: 'b', state: 'queued' }];
  queue.control('prioritize', 'b'); assert.equal(queue.jobs[0].id, 'b');
  assert.throws(() => queue.control('prioritize', 'active'), /waiting/);
  queue.control('cancel-waiting');
  assert.equal(queue.jobs.find(job => job.id === 'active').state, 'running');
  assert.equal(queue.jobs.filter(job => job.state === 'cancelled').length, 2);
});
