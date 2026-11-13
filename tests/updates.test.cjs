const { test } = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync, sign } = require('node:crypto');
const path = require('node:path');
const { newer, verifyManifest, scheduleSlot, nextCheck, userOwnedLocation, assetUrl } = require('../desktop/update-policy.cjs');
const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const envelope = value => { const bytes = Buffer.from(JSON.stringify(value)); return { manifest: bytes.toString('base64'), signature: sign(null, bytes, privateKey).toString('base64') }; };
const manifest = { schema: 1, repository: 'stefanoromang/just-server-it', version: '0.2.0', assets: [{ platform: 'linux', arch: 'x64', name: 'JUST-SERVER-IT-0.2.0-linux-x64.AppImage', sha256: 'a'.repeat(64), size: 100 }] };

test('updates: checks Monday/Thursday slots and catches up on a later launch', () => {
  assert.equal(scheduleSlot(new Date('2026-11-09T09:00:00Z')), '2026-11-09');
  assert.equal(scheduleSlot(new Date('2026-11-11T09:00:00Z')), '2026-11-09');
  assert.equal(scheduleSlot(new Date('2026-11-12T09:00:00Z')), '2026-11-12');
  assert.equal(nextCheck(new Date('2026-11-12T09:00:00Z')).toISOString(), '2026-11-16T00:00:00.000Z');
});
test('updates: versions never downgrade or accept executable metadata', () => {
  assert.ok(newer('1.10.0', '1.9.9')); assert.equal(newer('0.1.0', '0.1.0'), false); assert.equal(newer('0.0.9', '0.1.0'), false);
  for (const value of ['v1.2.3', '1.2.3;rm', '../1.2.3', '1.2']) assert.throws(() => newer(value, '1.0.0'));
});
test('updates: signatures and every asset field are validated before download', () => {
  assert.deepEqual(verifyManifest(envelope(manifest), publicKey), manifest);
  const tampered = envelope(manifest); tampered.manifest = Buffer.from('changed').toString('base64');
  assert.throws(() => verifyManifest(tampered, publicKey), /signature/);
  for (const patch of [{ name: '../evil.AppImage' }, { sha256: 'wrong' }, { size: -1 }, { size: 2 ** 40 }, { platform: 'other' }]) assert.throws(() => verifyManifest(envelope({ ...manifest, assets: [{ ...manifest.assets[0], ...patch }] }), publicKey));
  assert.throws(() => verifyManifest(envelope({ ...manifest, repository: 'attacker/repo' }), publicKey));
  assert.match(assetUrl('0.2.0', manifest.assets[0].name), /^https:\/\/github.com\/stefanoromang\/just-server-it\/releases\/download\/v0.2.0\//);
});
test('updates: per-user boundary rejects sibling prefixes and system installations', () => {
  const home = path.resolve('/Users/example');
  assert.equal(userOwnedLocation(path.join(home, 'Applications', 'JUST SERVER IT.app'), home), true);
  assert.equal(userOwnedLocation(path.resolve('/Applications/JUST SERVER IT.app'), home), false);
  assert.equal(userOwnedLocation(home + '-other/app', home), false);
  assert.equal(userOwnedLocation(home, home), false);
});
test('installers: no elevation, per-user Windows and portable Linux artifacts', () => {
  const { build } = require('../package.json');
  assert.equal(build.nsis.perMachine, false); assert.equal(build.nsis.allowElevation, false);
  assert.deepEqual(build.linux.target, ['AppImage']); assert.deepEqual(build.mac.target, ['zip']);
});
