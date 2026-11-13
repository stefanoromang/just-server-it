const { app, safeStorage } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { verifyManifest } = require('../desktop/update-policy.cjs');
app.setName('JUST SERVER IT');
app.whenReady().then(async () => {
  try {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Unlock OS secure storage before signing a release.');
    const vault = path.join(app.getPath('userData'), 'release-signing-key.vault');
    process.env.JSI_RELEASE_SIGNING_KEY = safeStorage.decryptString(await fs.readFile(vault));
    process.argv[2] = process.argv[2] || 'release-assets';
    await import(pathToFileURL(path.resolve('scripts/sign-release.mjs')).href);
    delete process.env.JSI_RELEASE_SIGNING_KEY;
    verifyManifest(JSON.parse(await fs.readFile(path.join(process.argv[2], 'update-manifest.json'), 'utf8')), await fs.readFile('desktop/update-public-key.pem'));
    console.log('Release manifest signature independently verified against the pinned application public key.');
  } catch (error) { delete process.env.JSI_RELEASE_SIGNING_KEY; console.error(error.message); process.exitCode = 1; }
  finally { app.quit(); }
});
