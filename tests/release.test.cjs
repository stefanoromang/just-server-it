const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { generateKeyPairSync } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { verifyManifest } = require('../desktop/update-policy.cjs');
const { tempRoot } = require('./paths.cjs');
test('release: actual signing script normalizes AppImage names and signs all platforms', async () => {
  const directory = await fs.mkdtemp(path.join(tempRoot, 'jsi-release-test-'));
  try {
    const version = require('../package.json').version;
    const { publicKey, privateKey } = generateKeyPairSync('ed25519', { publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
    for (const suffix of ['linux-x86_64.AppImage', 'mac-arm64.zip', 'win-x64.exe']) await fs.writeFile(path.join(directory, `JUST-SERVER-IT-${version}-${suffix}`), 'synthetic release fixture');
    execFileSync(process.execPath, ['scripts/sign-release.mjs', directory], { env: { ...process.env, JSI_RELEASE_SIGNING_KEY: privateKey } });
    const manifest = verifyManifest(JSON.parse(await fs.readFile(path.join(directory, 'update-manifest.json'), 'utf8')), publicKey);
    assert.equal(manifest.assets.length, 3);
    assert.ok(manifest.assets.some(asset => asset.name === `JUST-SERVER-IT-${version}-linux-x64.AppImage`));
  } finally { await fs.rm(directory, { recursive: true, force: true }); }
});
