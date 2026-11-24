const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { Engine } = require('../desktop/engine.cjs');
const { Transfers } = require('../desktop/transfers.cjs');
const { activityReport } = require('../desktop/activity.cjs');
const { tempRoot, binary } = require('./paths.cjs');

test('bounded text previews never follow symlinks or execute markup', async () => {
  const dir = await fs.mkdtemp(path.join(tempRoot, 'jss-preview-'));
  const engine = new Engine(binary, dir), location = { side: 'local', path: dir };
  try {
    await fs.writeFile(path.join(dir, 'test.html'), '<script>alert("not executed")</script>');
    assert.equal((await engine.preview(location, 'test.html', [])).content, '<script>alert("not executed")</script>');
    await fs.writeFile(path.join(dir, 'large.txt'), 'é'.repeat(70000));
    const result = await engine.preview(location, 'large.txt', []);
    assert.equal(result.truncated, true); assert.equal(result.bytes, 65536);
    await fs.writeFile(path.join(dir, 'binary.txt'), Buffer.from([1, 0, 3]));
    await assert.rejects(engine.preview(location, 'binary.txt', []), /binary/);
    await fs.symlink(path.join(dir, 'test.html'), path.join(dir, 'link.txt'));
    await assert.rejects(engine.preview(location, 'link.txt', []), /symbolic link/);
    await assert.rejects(engine.preview(location, '../test.html', []), /file name/);
    await fs.writeFile(path.join(dir, 'bad.txt'), Buffer.from([0xff, 0xfe]));
    await assert.rejects(engine.preview(location, 'bad.txt', []), /UTF-8/);
  } finally { engine.stop(); await fs.rm(dir, { recursive: true, force: true }); }
});

test('activity export includes only an explicit safe field list', () => {
  const report = activityReport([{ name: 'file.txt', state: 'failed', bytes: 0, total: 2, created: 'now', error: 'password=secret', source: { path: '/private', accountId: 'hidden' }, destination: { host: 'sensitive.example' }, token: 'ACCESS-TOKEN' }], '0.2.0');
  for (const secret of ['password', '/private', 'sensitive.example', 'ACCESS-TOKEN', 'hidden']) assert.equal(report.includes(secret), false);
  assert.equal(JSON.parse(report).transfers[0].name, 'file.txt');
});

test('cancelled jobs cannot retry while their old child exists; retry-all selects failed jobs only', () => {
  const queue = new Transfers({}, () => [], () => {}); queue.paused = true;
  queue.jobs = [{ id: 'cancel', state: 'cancelled', child: {} }, { id: 'failed', state: 'failed', error: 'oops', bytes: 4 }, { id: 'done', state: 'completed' }];
  assert.throws(() => queue.control('retry', 'cancel'), /cannot be changed/);
  queue.control('retry-failed');
  assert.equal(queue.jobs[0].state, 'cancelled'); assert.equal(queue.jobs[1].state, 'queued'); assert.equal(queue.jobs[1].bytes, 0); assert.equal(queue.jobs[2].state, 'completed');
  queue.control('clear'); assert.equal(queue.jobs.length, 2);
  delete queue.jobs[0].child; queue.activeId = 'cancel';
  assert.throws(() => queue.control('retry', 'cancel'), /cannot be changed/);
  queue.control('clear'); assert.equal(queue.jobs.length, 2);
});

test('queue takes type metadata from the filesystem, not the renderer', async () => {
  const dir = await fs.mkdtemp(path.join(tempRoot, 'jss-queue-'));
  const engine = new Engine(binary, dir);
  try {
    await fs.mkdir(path.join(dir, 'source')); await fs.mkdir(path.join(dir, 'destination'));
    await fs.mkdir(path.join(dir, 'source', 'folder'));
    const account = { id: 'test', provider: 'local', root: path.join(dir, 'destination'), config: {} };
    const queue = new Transfers(engine, () => [account], () => {}); queue.paused = true;
    await queue.add({ source: { side: 'local', path: path.join(dir, 'source') }, destination: { side: 'remote', path: '', accountId: 'test' }, files: [{ name: 'folder', isDirectory: false, size: 9999 }] });
    assert.equal(queue.jobs[0].directory, true); assert.equal(queue.jobs[0].total, 0);
  } finally { engine.stop(); await fs.rm(dir, { recursive: true, force: true }); }
});

test('preview never blocks on a FIFO disguised as a text file', { skip: process.platform === 'win32' }, async () => {
  const dir = await fs.mkdtemp(path.join(tempRoot, 'jss-fifo-'));
  const engine = new Engine(binary, dir);
  try {
    require('node:child_process').execFileSync('mkfifo', [path.join(dir, 'pipe.txt')]);
    await assert.rejects(engine.preview({ side: 'local', path: dir }, 'pipe.txt', []), /regular text file/);
  } finally { engine.stop(); await fs.rm(dir, { recursive: true, force: true }); }
});
