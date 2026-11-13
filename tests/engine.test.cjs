const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { once } = require('node:events');
const { Engine } = require('../desktop/engine.cjs');
const { Transfers } = require('../desktop/transfers.cjs');
const { withinRoot } = require('../desktop/core.cjs');
const { tempRoot, binary } = require('./paths.cjs');
async function fixture(fn) {
  const dir = await fs.mkdtemp(path.join(tempRoot, 'jsi-engine-test-'));
  const engine = new Engine(binary, dir);
  const remote = path.join(dir, 'remote'), local = path.join(dir, 'local');
  await fs.mkdir(remote); await fs.mkdir(local);
  const account = { id: 'test', name: 'Test remote', provider: 'local', root: remote, config: { root: remote }, remember: false };
  try { await fn({ dir, engine, remote, local, account }); }
  finally { engine.stop(); await Promise.all([...engine.children].map(c => once(c, 'close').catch(() => {}))); await fs.rm(dir, { recursive: true, force: true }); }
}
async function waitQueue(queue) {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { clearInterval(poll); reject(new Error('Transfer queue timed out')); }, 20000);
    const poll = setInterval(() => { if (!queue.running && !queue.jobs.some(j => j.state === 'queued')) { clearTimeout(timer); clearInterval(poll); resolve(); } }, 15);
  });
}
test('pass 3: real engine copies both directions, nested folders and empty folders without deleting originals', () => fixture(async ({ engine, remote, local, account }) => {
  await fs.writeFile(path.join(local, 'hello.txt'), 'Hello, Stefano!');
  await fs.mkdir(path.join(local, 'Project', 'Empty'), { recursive: true });
  await fs.writeFile(path.join(local, 'Project', 'readme.md'), '# Hello');
  const queue = new Transfers(engine, () => [account], () => {});
  const localLocation = { side: 'local', path: local }, remoteLocation = { side: 'remote', accountId: account.id, path: '' };
  const files = await engine.list(localLocation, [account]);
  await queue.add({ source: localLocation, destination: remoteLocation, files });
  await waitQueue(queue);
  assert.ok(queue.jobs.every(j => j.state === 'completed'), JSON.stringify(queue.snapshot()));
  assert.equal(await fs.readFile(path.join(remote, 'hello.txt'), 'utf8'), 'Hello, Stefano!');
  assert.equal(await fs.readFile(path.join(remote, 'Project', 'readme.md'), 'utf8'), '# Hello');
  assert.ok((await fs.stat(path.join(remote, 'Project', 'Empty'))).isDirectory());
  assert.equal(await fs.readFile(path.join(local, 'hello.txt'), 'utf8'), 'Hello, Stefano!');
  await fs.writeFile(path.join(remote, 'download.txt'), 'Remote to local');
  await queue.add({ source: remoteLocation, destination: localLocation, files: [{ name: 'download.txt', size: 15, isDirectory: false }] });
  await waitQueue(queue);
  assert.equal(await fs.readFile(path.join(local, 'download.txt'), 'utf8'), 'Remote to local');
}));
test('pass 3: existing different files survive; failed transfer can be retried', () => fixture(async ({ engine, remote, local, account }) => {
  await fs.writeFile(path.join(local, 'conflict.txt'), 'NEW CONTENT LONGER');
  await fs.writeFile(path.join(remote, 'conflict.txt'), 'KEEP ORIGINAL');
  const queue = new Transfers(engine, () => [account], () => {});
  await queue.add({ source: { side: 'local', path: local }, destination: { side: 'remote', accountId: account.id, path: '' }, files: [{ name: 'conflict.txt', size: 18 }] });
  await waitQueue(queue);
  assert.equal(queue.jobs[0].state, 'failed');
  assert.equal(await fs.readFile(path.join(remote, 'conflict.txt'), 'utf8'), 'KEEP ORIGINAL');
  await fs.rename(path.join(remote, 'conflict.txt'), path.join(remote, 'backup.txt'));
  queue.control('retry', queue.jobs[0].id);
  await waitQueue(queue);
  assert.equal(queue.jobs[0].state, 'completed');
}));
test('pass 3: queue pause, cancel and resume have real state transitions', () => fixture(async ({ engine, remote, local, account }) => {
  await fs.writeFile(path.join(local, 'a.txt'), 'Hello');
  const queue = new Transfers(engine, () => [account], () => {});
  queue.control('pause');
  await queue.add({ source: { side: 'local', path: local }, destination: { side: 'remote', accountId: account.id, path: '' }, files: [{ name: 'a.txt', size: 5 }] });
  assert.equal(queue.jobs[0].state, 'queued');
  queue.control('cancel', queue.jobs[0].id);
  assert.equal(queue.jobs[0].state, 'cancelled');
  queue.control('retry', queue.jobs[0].id);
  queue.control('resume'); await waitQueue(queue);
  assert.equal(queue.jobs[0].state, 'completed');
  assert.equal(await fs.readFile(path.join(remote, 'a.txt'), 'utf8'), 'Hello');
}));
test('pass 3: symlinks cannot escape a connected local root', () => fixture(async ({ dir, remote }) => {
  await fs.writeFile(path.join(dir, 'private.txt'), 'Private');
  await fs.symlink(path.join(dir, 'private.txt'), path.join(remote, 'escape'));
  await assert.rejects(withinRoot(remote, 'escape'), /leaves the connected folder/);
  await assert.rejects(withinRoot(remote, '../private.txt'), /relative remote path/);
}));
module.exports = { fixture, waitQueue };
