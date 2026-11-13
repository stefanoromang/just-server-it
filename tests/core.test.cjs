const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateAccount, remotePath, filename, compareListings } = require('../desktop/core.cjs');

test('pass 1: validates all connection boundaries and protocol defaults', () => {
  const account = validateAccount({ name: 'My server', provider: 'sftp', config: { host: '192.168.1.4', user: 'stefano' } });
  assert.equal(account.config.port, '22');
  assert.equal(validateAccount({ name: 'Absolute path', provider: 'sftp', root: '/var/www', config: { host: 'example.com', user: 'me' } }).root, '/var/www');
  assert.throws(() => validateAccount({ name: 'Bad', provider: 'sftp', config: { host: 'x\npassword', user: 'a' } }));
  assert.throws(() => validateAccount({ name: 'Bad', provider: 'sftp', config: { host: 'x', user: 'a', port: '65536' } }));
  assert.throws(() => validateAccount({ name: 'Bad', provider: 'webdav', config: { url: 'https://user:pass@example.com', user: 'a' } }));
  assert.throws(() => validateAccount({ name: 'Bad', provider: 'unknown', config: {} }));
  assert.throws(() => validateAccount({ name: 'Bad', provider: 'azureblob', config: { account: 'x' } }));
});
test('pass 1: untrusted file paths cannot become commands or escape roots', () => {
  for (const p of ['../secret', 'foo/../../etc', 'a\\b', ':remote:', '-flag', './foo']) assert.throws(() => remotePath(p));
  assert.equal(remotePath('/photos/holiday/'), 'photos/holiday');
  for (const name of ['../file', 'a/b', 'CON', 'a:stream', 'trailing.']) assert.throws(() => filename(name));
  assert.equal(filename('Photo 01.jpg'), 'Photo 01.jpg');
});
test('pass 5: folder comparison distinguishes missing, size and type differences without claiming content equality', () => {
  const files = [{ name: 'same.txt', size: 10 }, { name: 'changed.txt', size: 20 }, { name: 'new.txt', size: 3 }, { name: 'folder', isDirectory: true }];
  const destination = [{ name: 'same.txt', size: 10 }, { name: 'changed.txt', size: 10 }, { name: 'folder', isDirectory: false }];
  assert.deepEqual(compareListings(files, destination).map(f => f.comparison), ['Same size', 'Different size', 'Only here', 'Type conflict']);
});
