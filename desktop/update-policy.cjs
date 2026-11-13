const { verify } = require('node:crypto');
const path = require('node:path');
const REPOSITORY = 'stefanoromang/just-server-it';
const MAX_ASSET_BYTES = 1024 * 1024 * 1024;

function versionParts(version) {
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid release version.');
  const parts = version.split('.').map(Number);
  if (parts.some(n => !Number.isSafeInteger(n))) throw new Error('Invalid release version.');
  return parts;
}
function newer(candidate, current) {
  const a = versionParts(candidate), b = versionParts(current);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}
function verifyManifest(envelope, publicKey) {
  if (!envelope || typeof envelope.manifest !== 'string' || envelope.manifest.length > 100000 || typeof envelope.signature !== 'string') throw new Error('Invalid signed update manifest.');
  const bytes = Buffer.from(envelope.manifest, 'base64');
  if (!verify(null, bytes, publicKey, Buffer.from(envelope.signature, 'base64'))) throw new Error('Release signature is invalid. The update has been blocked.');
  const manifest = JSON.parse(bytes);
  versionParts(manifest.version);
  if (manifest.repository !== REPOSITORY || manifest.schema !== 1 || !Array.isArray(manifest.assets) || manifest.assets.length > 20) throw new Error('This update does not belong to JUST SERVER IT.');
  const seen = new Set();
  for (const asset of manifest.assets) {
    const extension = { darwin: 'zip', win32: 'exe', linux: 'AppImage' }[asset.platform];
    const os = { darwin: 'mac', win32: 'win', linux: 'linux' }[asset.platform];
    if (!extension || !['arm64', 'x64'].includes(asset.arch) || asset.name !== `JUST-SERVER-IT-${manifest.version}-${os}-${asset.arch}.${extension}` || !/^[a-f0-9]{64}$/.test(asset.sha256) || !Number.isSafeInteger(asset.size) || asset.size <= 0 || asset.size > MAX_ASSET_BYTES || seen.has(asset.name)) throw new Error('Invalid release asset.');
    seen.add(asset.name);
  }
  return manifest;
}
function assetUrl(version, name) { versionParts(version); return `https://github.com/${REPOSITORY}/releases/download/v${version}/${encodeURIComponent(name)}`; }
function scheduleSlot(now = new Date()) {
  const slot = new Date(now);
  slot.setUTCHours(0, 0, 0, 0);
  while (![1, 4].includes(slot.getUTCDay())) slot.setUTCDate(slot.getUTCDate() - 1);
  return slot.toISOString().slice(0, 10);
}
function nextCheck(now = new Date()) {
  const next = new Date(now); next.setUTCHours(0, 0, 0, 0); next.setUTCDate(next.getUTCDate() + 1);
  while (![1, 4].includes(next.getUTCDay())) next.setUTCDate(next.getUTCDate() + 1);
  return next;
}
function userOwnedLocation(target, home) {
  const relative = path.relative(home, target);
  return relative !== '' && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}
module.exports = { REPOSITORY, MAX_ASSET_BYTES, versionParts, newer, verifyManifest, assetUrl, scheduleSlot, nextCheck, userOwnedLocation };
