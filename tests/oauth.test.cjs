const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID, randomBytes } = require('node:crypto');
const { Engine } = require('../desktop/engine.cjs');
const { tempRoot, binary } = require('./paths.cjs');

test('pass 7: OAuth config is always encrypted and refreshed tokens survive a new engine process', async () => {
  const directory = await fs.mkdtemp(path.join(tempRoot, 'jsi-oauth-'));
  const account = { id: randomUUID(), provider: 'drive', config: { scope: 'drive', token: JSON.stringify({ access_token: 'initial-test-token', token_type: 'Bearer' }) }, engineKey: randomBytes(32).toString('hex') };
  try {
    const engine = new Engine(binary, directory);
    const initial = JSON.parse(await engine.run(['config', 'dump'], account));
    assert.equal(JSON.parse(initial.jsi.token).access_token, 'initial-test-token');
    const refreshedToken = JSON.stringify({ access_token: 'refreshed-test-token', token_type: 'Bearer', refresh_token: 'new-refresh-token' });
    await engine.run(['config', 'update', 'jsi', 'token', refreshedToken, '--non-interactive'], account);
    const bytes = await fs.readFile(path.join(directory, 'oauth', `${account.id}.conf`), 'utf8');
    assert.match(bytes, /RCLONE_ENCRYPT_V0/); assert.equal(bytes.includes('refreshed-test-token'), false);
    const restarted = new Engine(binary, directory);
    const updated = JSON.parse(await restarted.run(['config', 'dump'], account));
    assert.equal(JSON.parse(updated.jsi.token).access_token, 'refreshed-test-token');
  } finally { await fs.rm(directory, { recursive: true, force: true }); }
});
