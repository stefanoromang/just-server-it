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
test('rename and delete work on local and connected folders without clobbering files or following links', () => fixture(async ({ dir, engine, local, remote, account }) => {
  for (const location of [{ side: 'local', path: local }, { side: 'remote', path: '', accountId: account.id }]) {
    const root = location.side === 'local' ? local : remote;
    await fs.writeFile(path.join(root, 'original.txt'), 'KEEP');
    await fs.writeFile(path.join(root, 'occupied.txt'), 'OTHER');
    await assert.rejects(engine.changeFile('rename', location, 'original.txt', 'occupied.txt', [account]), /already exists/);
    await assert.rejects(engine.changeFile('rename', location, 'original.txt', 'OCCUPIED.txt', [account]), /already exists/);
    await assert.rejects(engine.changeFile('rename', location, 'original.txt', '../escape.txt', [account]), /file name/);
    await assert.rejects(engine.changeFile('delete', location, '..', null, [account]), /current folder/);
    await assert.rejects(engine.changeFile('delete', location, '../private.txt', null, [account]), /current folder/);
    await engine.changeFile('rename', location, 'original.txt', 'renamed.txt', [account]);
    assert.equal(await fs.readFile(path.join(root, 'renamed.txt'), 'utf8'), 'KEEP');
    assert.equal(await fs.readFile(path.join(root, 'occupied.txt'), 'utf8'), 'OTHER');
    await engine.changeFile('delete', location, 'renamed.txt', null, [account]);
    await assert.rejects(fs.lstat(path.join(root, 'renamed.txt')), { code: 'ENOENT' });
    await assert.rejects(engine.changeFile('delete', location, 'renamed.txt', null, [account]), /no longer exists/);
    await fs.mkdir(path.join(root, 'Folder', 'Nested'), { recursive: true });
    await fs.writeFile(path.join(root, 'Folder', 'Nested', 'inside.txt'), 'INSIDE');
    await engine.changeFile('rename', location, 'Folder', 'Renamed folder', [account]);
    assert.equal(await fs.readFile(path.join(root, 'Renamed folder', 'Nested', 'inside.txt'), 'utf8'), 'INSIDE');
    await engine.changeFile('delete', location, 'Renamed folder', null, [account]);
    await assert.rejects(fs.lstat(path.join(root, 'Renamed folder')), { code: 'ENOENT' });
    if (process.platform !== 'win32') {
      const outside = path.join(dir, 'outside.txt');
      await fs.writeFile(outside, 'PRIVATE');
      await fs.symlink(outside, path.join(root, 'link'));
      await engine.changeFile('rename', location, 'link', 'renamed-link', [account]);
      assert.ok((await fs.lstat(path.join(root, 'renamed-link'))).isSymbolicLink());
      await engine.changeFile('delete', location, 'renamed-link', null, [account]);
      assert.equal(await fs.readFile(outside, 'utf8'), 'PRIVATE');
      await fs.symlink(path.join(dir, 'missing'), path.join(root, 'broken-link'));
      await engine.changeFile('delete', location, 'broken-link', null, [account]);
      for (const name of ['unusual:name?.txt', 'line\nbreak.txt', 'back\\slash.txt', '.hidden']) {
        await fs.writeFile(path.join(root, name), 'UNUSUAL');
        await engine.changeFile('rename', location, name, 'portable.txt', [account]);
        await engine.changeFile('delete', location, 'portable.txt', null, [account]);
        await fs.writeFile(path.join(root, name), 'UNUSUAL');
        await engine.changeFile('delete', location, name, null, [account]);
      }
    }
  }
  await fs.symlink(dir, path.join(remote, 'escape-parent'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(engine.changeFile('delete', { side: 'remote', path: 'escape-parent', accountId: account.id }, 'outside.txt', null, [account]), /leaves the connected folder/);
}));
module.exports = { fixture, waitQueue };
