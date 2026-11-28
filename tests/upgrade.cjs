const { _electron: electron } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { tempRoot } = require('./paths.cjs');

(async () => {
  assert.ok(process.env.JSS_OLD_EXECUTABLE && process.env.JSS_EXECUTABLE, 'Set old and new executable paths.');
  const data = await fs.mkdtemp(path.join(tempRoot, 'jss-upgrade-'));
  const remote = path.join(data, 'remote'); await fs.mkdir(remote); await fs.writeFile(path.join(remote, 'keep.txt'), 'KEEP');
  let app;
  try {
    const options = { args: [], cwd: process.cwd(), env: { ...process.env, JSS_TEST_DATA: data } };
    app = await electron.launch({ ...options, executablePath: process.env.JSS_OLD_EXECUTABLE });
    const oldPage = await app.firstWindow(); await oldPage.locator('[data-pane="local"]').waitFor();
    const before = await oldPage.evaluate(async remote => {
      const bootstrap = await window.serverIt.invoke('bootstrap');
      const account = await window.serverIt.invoke('saveAccount', { provider: 'local', name: 'Upgrade account', config: { root: remote }, root: '', remember: bootstrap.data.secureStorage });
      if (!account.ok) throw new Error(account.error);
      localStorage.setItem('jsi-theme', 'dark'); localStorage.setItem('jsi-color-theme', 'violet');
      return { account: account.data, secure: bootstrap.data.secureStorage };
    }, remote);
    const cipher = await app.evaluate(({ safeStorage }) => safeStorage.isEncryptionAvailable() ? safeStorage.encryptString('upgrade-test-secret').toString('base64') : null);
    await app.close(); app = null;
    app = await electron.launch({ ...options, executablePath: process.env.JSS_EXECUTABLE });
    const next = await app.firstWindow(); await next.locator('.sidebar').waitFor();
    assert.equal(await next.locator('html').getAttribute('data-theme'), 'dark');
    assert.equal(await next.locator('html').getAttribute('data-color'), 'violet');
    const after = await next.evaluate(() => window.serverIt.invoke('bootstrap'));
    assert.equal(after.data.version, require('../package.json').version);
    if (before.secure) {
      assert.equal(after.data.accounts[0].id, before.account.id);
      assert.equal(after.data.accounts[0].name, 'Upgrade account');
      await next.getByRole('heading', { name: 'Where shall we connect?' }).waitFor();
      await next.locator('#modal-root').getByRole('button', { name: /Upgrade account/ }).click();
      await next.locator('[data-pane="remote"]').getByRole('button', { name: 'keep.txt', exact: true }).waitFor();
    } else console.log('LIMIT: secure storage unavailable; no persisted-account assertion.');
    if (cipher) assert.equal(await app.evaluate(({ safeStorage }, value) => safeStorage.decryptString(Buffer.from(value, 'base64')), cipher), 'upgrade-test-secret');
    assert.equal(await fs.readFile(path.join(remote, 'keep.txt'), 'utf8'), 'KEEP');
    console.log('PASS: previous package → current package preserves appearance, account identity, encrypted data and files');
  } finally { if (app) await app.close(); await fs.rm(data, { recursive: true, force: true }); }
})().catch(error => { console.error(error); process.exitCode = 1; });
