const { test } = require('node:test');
const assert = require('node:assert/strict');
const workspace = import('../src/workspace.mjs');
const files = [{ name: 'Folder', size: 9999, isDirectory: true }, { name: 'b.txt', size: 20 }, { name: 'a.pdf', size: 10 }, { name: '.hidden.txt', size: 30 }];
test('type filters and independent sort order keep folders first without mutating source', async () => {
  const { filterFiles } = await workspace;
  assert.deepEqual(filterFiles(files, { key: 'size', direction: -1 }).map(f => f.name), ['Folder', 'b.txt', 'a.pdf']);
  assert.deepEqual(filterFiles(files, { type: 'code', query: 'TXT' }).map(f => f.name), ['b.txt']);
  assert.equal(filterFiles(files, { type: 'code', hidden: true }).length, 2);
  assert.equal(files[0].name, 'Folder');
});
test('selection totals exclude folder metadata sizes', async () => {
  assert.deepEqual((await workspace).selectionSummary(files, new Set(['Folder', 'b.txt'])), { count: 2, folders: 1, bytes: 20 });
});
test('history replaces the forward branch and is bounded', async () => {
  const { visit } = await workspace;
  let history = { entries: ['/', '/a', '/a/b'], index: 1 };
  history = visit(history, '/c');
  assert.deepEqual(history, { entries: ['/', '/a', '/c'], index: 2 });
  assert.equal(visit(history, '/c'), history);
  for (let i = 0; i < 100; i++) history = visit(history, '/' + i);
  assert.equal(history.entries.length, 50); assert.equal(history.index, 49);
});
test('damaged bookmark storage recovers and invalid entries are ignored', async () => {
  const { readBookmarks } = await workspace;
  assert.deepEqual(readBookmarks('bad'), []);
  assert.deepEqual(readBookmarks('{}'), []);
  const valid = { id: '1', name: 'Work', side: 'local', path: '/work' };
  assert.deepEqual(readBookmarks(JSON.stringify([valid, null, { ...valid, path: '\0' }, { ...valid, name: '' }])), [valid]);
});
test('transfer review spots case-insensitive conflicts and symlinks', async () => {
  const rows = (await workspace).transferReview([{ name: 'TEST.txt' }, { name: 'link', isSymlink: true }], [{ name: 'test.txt' }]);
  assert.equal(rows[0].conflict, true); assert.equal(rows[1].unsupported, true);
});
