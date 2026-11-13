import { readdir, readFile, writeFile, stat, rename, access } from 'node:fs/promises';
import { createHash, sign } from 'node:crypto';
import path from 'node:path';
const directory = process.argv[2] || 'release-assets';
const version = JSON.parse(await readFile('package.json', 'utf8')).version;
if (!process.env.JSI_RELEASE_SIGNING_KEY) throw new Error('Release signing key is required; refusing an unsigned update.');
const assets = [];
// AppImage's builder expands x64 to x86_64; the update protocol uses one architecture spelling.
for (const name of await readdir(directory)) {
  if (!/^JUST-SERVER-IT-\d+\.\d+\.\d+-linux-x86_64\.AppImage$/.test(name)) continue;
  const destination = path.join(directory, name.replace('-linux-x86_64.', '-linux-x64.'));
  if (await access(destination).then(() => true, () => false)) throw new Error('Duplicate Linux release asset; refusing to overwrite it.');
  await rename(path.join(directory, name), destination);
}
for (const name of (await readdir(directory)).sort()) {
  const match = name.match(/^JUST-SERVER-IT-(\d+\.\d+\.\d+)-(mac|win|linux)-(arm64|x64)\.(zip|exe|AppImage)$/);
  if (!match || match[1] !== version) continue;
  const file = path.join(directory, name), hash = createHash('sha256');
  for await (const chunk of (await import('node:fs')).createReadStream(file)) hash.update(chunk);
  assets.push({ platform: { mac: 'darwin', win: 'win32', linux: 'linux' }[match[2]], arch: match[3], name, size: (await stat(file)).size, sha256: hash.digest('hex') });
}
if (!['darwin', 'win32', 'linux'].every(platform => assets.some(a => a.platform === platform))) throw new Error('All three operating-system artifacts are required before signing a release.');
const manifest = Buffer.from(JSON.stringify({ schema: 1, repository: 'stefanoromang/just-server-it', version, assets }));
const envelope = { manifest: manifest.toString('base64'), signature: sign(null, manifest, process.env.JSI_RELEASE_SIGNING_KEY).toString('base64') };
await writeFile(path.join(directory, 'update-manifest.json'), JSON.stringify(envelope, null, 2));
console.log(`Signed ${assets.length} release artifacts for v${version}.`);
