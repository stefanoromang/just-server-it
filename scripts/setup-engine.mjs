import { mkdir, writeFile, chmod, rm, mkdtemp, copyFile, access } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const platform = process.argv[2] || process.platform;
const architecture = process.argv[3] || process.arch;
const systems = { darwin: 'osx', win32: 'windows', linux: 'linux' };
const arches = { arm64: 'arm64', x64: 'amd64' };
if (!systems[platform] || !arches[architecture]) throw new Error('Supported targets: darwin, win32, linux; x64 or arm64.');
// Pin the engine version in each installation; do not silently self-update at runtime.
const version = 'v1.73.0';
const archive = `rclone-${version}-${systems[platform]}-${arches[architecture]}.zip`;
const url = `https://downloads.rclone.org/${version}/`;
const directory = path.join(root, 'engine', `${platform === 'win32' ? 'win' : platform === 'darwin' ? 'mac' : platform}-${architecture}`);
const tempRoot = '/private/var/folders/sc/gbz1866d7b30rzfgf283fcj00000gn/T/opencode';
const preferredTemp = await access(tempRoot).then(() => tempRoot, () => (process.env.TMPDIR || process.env.TEMP || (process.platform === 'win32' ? process.cwd() : '/tmp')));
const scratch = await mkdtemp(path.join(process.env.OPENCODE_TMP_DIR || preferredTemp, 'jsi-engine-'));
async function download(name) {
  const response = await fetch(url + name, { signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error(`Download failed: ${response.status} ${name}`);
  return Buffer.from(await response.arrayBuffer());
}
try {
  console.log(`Downloading ${archive} from the official rclone distribution…`);
  const [bytes, checksums] = await Promise.all([download(archive), download('SHA256SUMS')]);
  const expected = checksums.toString().split('\n').find(line => line.trim().endsWith(archive))?.trim().split(/\s+/)[0];
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  if (!expected || expected.toLowerCase() !== sha256) throw new Error('SHA-256 verification failed. Nothing installed.');
  const zip = path.join(scratch, archive);
  await writeFile(zip, bytes);
  if (process.platform === 'win32') execFileSync('powershell.exe', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${zip.replaceAll("'", "''")}' -DestinationPath '${scratch.replaceAll("'", "''")}'`]);
  else execFileSync('/usr/bin/unzip', ['-q', zip, '-d', scratch]);
  const extracted = path.join(scratch, archive.slice(0, -4));
  await mkdir(directory, { recursive: true });
  const executable = platform === 'win32' ? 'rclone.exe' : 'rclone';
  await copyFile(path.join(extracted, executable), path.join(directory, executable));
  await chmod(path.join(directory, executable), 0o755);
  const license = await fetch(`https://raw.githubusercontent.com/rclone/rclone/${version}/COPYING`, { signal: AbortSignal.timeout(30000) });
  if (!license.ok) throw new Error('Could not retrieve the engine license.');
  await writeFile(path.join(directory, 'COPYING'), await license.text());
  await writeFile(path.join(directory, 'manifest.json'), JSON.stringify({ version, archive, sha256, source: url + archive }, null, 2));
  console.log(`Verified and installed inside the project: ${directory}`);
} finally { await rm(scratch, { recursive: true, force: true }); }
