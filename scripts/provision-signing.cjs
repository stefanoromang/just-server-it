const { app, safeStorage } = require('electron');
const { generateKeyPairSync } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
app.setName('JUST SERVER IT');
app.whenReady().then(async () => {
  try {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('OS secure storage is required to preserve the release signing key.');
    const backup = path.join(app.getPath('userData'), 'release-signing-key.vault');
    let privateKey;
    try { privateKey = safeStorage.decryptString(await fs.readFile(backup)); }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      const keys = generateKeyPairSync('ed25519', { publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
      privateKey = keys.privateKey;
      await fs.mkdir(path.dirname(backup), { recursive: true, mode: 0o700 });
      await fs.writeFile(backup, safeStorage.encryptString(privateKey), { flag: 'wx', mode: 0o600 });
    }
    const { createPublicKey } = require('node:crypto');
    const publicKey = createPublicKey(privateKey).export({ type: 'spki', format: 'pem' });
    const output = path.resolve('desktop/update-public-key.pem');
    try { if ((await fs.readFile(output, 'utf8')) !== publicKey) throw new Error('Existing public key differs. Refusing to rotate trust silently.'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; await fs.writeFile(output, publicKey, { flag: 'wx' }); }
    execFileSync('gh', ['secret', 'set', 'JSI_RELEASE_SIGNING_KEY', '--repo', 'stefanoromang/just-server-it'], { input: privateKey, stdio: ['pipe', 'inherit', 'inherit'] });
    console.log('Release key provisioned: public key in project, private key encrypted by OS secure storage and stored in the repository Actions secret.');
  } catch (error) { console.error(error.message); process.exitCode = 1; }
  finally { app.quit(); }
});
