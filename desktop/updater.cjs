const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createHash, randomUUID } = require('node:crypto');
const { REPOSITORY, newer, verifyManifest, assetUrl, scheduleSlot, nextCheck, userOwnedLocation } = require('./update-policy.cjs');

class Updater {
  constructor(app, idle, notify) {
    this.app = app; this.idle = idle; this.notify = notify;
    this.directory = path.join(app.getPath('userData'), 'updates');
    this.state = { status: 'idle', message: 'Checks automatically every Monday and Thursday while the app is open.', lastChecked: null, nextCheck: nextCheck().toISOString() };
    this.pending = null; this.busy = false; this.installing = false;
  }
  emit(status, message) { Object.assign(this.state, { status, message }); this.notify({ ...this.state }); }
  async load() {
    await fs.mkdir(this.directory, { recursive: true, mode: 0o700 });
    try { this.state.lastSlot = JSON.parse(await fs.readFile(path.join(this.directory, 'schedule.json'), 'utf8')).lastSlot; } catch (error) { if (error.code !== 'ENOENT') this.state.message = 'Update schedule was unreadable. A new check will run.'; }
    // A pending download from a previous session is always revalidated before execution.
    try {
      const saved = JSON.parse(await fs.readFile(path.join(this.directory, 'pending.json'), 'utf8'));
      const manifest = verifyManifest(saved.envelope, await fs.readFile(path.join(__dirname, 'update-public-key.pem')));
      const asset = manifest.assets.find(a => a.platform === process.platform && a.arch === process.arch);
      if (asset && newer(manifest.version, this.app.getVersion())) {
        const file = path.join(this.directory, asset.name);
        await this.verifyFile(file, asset);
        this.pending = { file, asset, version: manifest.version };
        this.emit('ready', `Version ${manifest.version} is verified and will install automatically when you quit with no active transfers or mounts.`);
      } else await this.clearPending(saved);
    } catch (error) { if (error.code !== 'ENOENT') this.emit('error', `Pending update blocked: ${error.message}`); }
    this.timer = setTimeout(() => this.scheduled(), 10000); this.timer.unref();
  }
  async scheduled() {
    if (!this.app.isPackaged || this.installing) return;
    if (this.state.lastSlot !== scheduleSlot() && !this.pending) await this.check().catch(() => {});
    const delay = Math.min(2147483647, nextCheck().getTime() - Date.now() + 1000);
    this.timer = setTimeout(() => this.scheduled(), delay); this.timer.unref();
  }
  async check() {
    if (!this.app.isPackaged) throw new Error('Automatic updates are available in the installed app, not development mode.');
    if (this.busy || this.pending) return { ...this.state };
    this.busy = true;
    this.emit('checking', 'Checking the official GitHub release…');
    try {
      const response = await fetch(`https://api.github.com/repos/${REPOSITORY}/releases/latest`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'JUST-SERVER-IT' }, signal: AbortSignal.timeout(30000) });
      if (response.status === 404) { this.emit('current', 'No published update is available yet.'); return this.state; }
      if (!response.ok) throw new Error(`GitHub update check failed (${response.status}).`);
      const release = await this.readJson(response, 1024 * 1024);
      if (!/^v\d+\.\d+\.\d+$/.test(release.tag_name) || release.draft || release.prerelease) throw new Error('Invalid stable release metadata.');
      if (!newer(release.tag_name.slice(1), this.app.getVersion())) { this.emit('current', 'You have the latest version.'); return this.state; }
      const version = release.tag_name.slice(1);
      const signed = await fetch(assetUrl(version, 'update-manifest.json'), { signal: AbortSignal.timeout(30000) });
      if (!signed.ok) throw new Error('A signed update manifest is not available. Nothing will be installed.');
      const envelope = await this.readJson(signed, 150000);
      const manifest = verifyManifest(envelope, await fs.readFile(path.join(__dirname, 'update-public-key.pem')));
      if (manifest.version !== version) throw new Error('Release and signed manifest versions do not match.');
      const asset = manifest.assets.find(a => a.platform === process.platform && a.arch === process.arch);
      if (!asset) throw new Error('No update has been published for this platform and processor yet.');
      await this.installLocation();
      this.emit('downloading', `Downloading version ${version} securely…`);
      const file = await this.download(assetUrl(version, asset.name), asset);
      const pending = { envelope };
      await fs.writeFile(path.join(this.directory, 'pending.json.tmp'), JSON.stringify(pending), { mode: 0o600 });
      await fs.rename(path.join(this.directory, 'pending.json.tmp'), path.join(this.directory, 'pending.json'));
      this.pending = { file, asset, version };
      this.emit('ready', `Version ${version} is verified. It will install automatically on your next safe quit. No administrator access is needed.`);
    } catch (error) { this.emit('error', error.message); throw error; }
    finally {
      this.busy = false; this.state.lastChecked = new Date().toISOString(); this.state.lastSlot = scheduleSlot(); this.state.nextCheck = nextCheck().toISOString();
      await fs.writeFile(path.join(this.directory, 'schedule.json'), JSON.stringify({ lastSlot: this.state.lastSlot }), { mode: 0o600 });
    }
    return { ...this.state };
  }
  async readJson(response, limit) {
    const reader = response.body.getReader(); let size = 0; const chunks = [];
    try { while (true) { const { value, done } = await reader.read(); if (done) break; size += value.length; if (size > limit) throw new Error('Update metadata exceeded its size limit.'); chunks.push(value); } }
    finally { await reader.cancel(); }
    return JSON.parse(Buffer.concat(chunks).toString());
  }
  async download(url, asset) {
    const file = path.join(this.directory, asset.name), partial = file + '.' + randomUUID() + '.part';
    const response = await fetch(url, { signal: AbortSignal.timeout(20 * 60 * 1000) });
    if (!response.ok || !response.body) throw new Error('The update could not be downloaded.');
    const handle = await fs.open(partial, 'wx', 0o600); const hash = createHash('sha256'); let size = 0;
    try {
      for await (const chunk of response.body) { size += chunk.length; if (size > asset.size) throw new Error('Update size does not match its signature.'); hash.update(chunk); await handle.writeFile(chunk); }
      if (size !== asset.size || hash.digest('hex') !== asset.sha256) throw new Error('Update integrity check failed. The download has been blocked.');
      await handle.sync(); await handle.close(); await fs.rename(partial, file); return file;
    } catch (error) { await handle.close().catch(() => {}); await fs.rm(partial, { force: true }); throw error; }
  }
  async verifyFile(file, asset) {
    const info = await fs.lstat(file); if (!info.isFile() || info.isSymbolicLink() || info.size !== asset.size) throw new Error('Update file is invalid.');
    const hash = createHash('sha256'); const stream = require('node:fs').createReadStream(file);
    for await (const chunk of stream) hash.update(chunk);
    if (hash.digest('hex') !== asset.sha256) throw new Error('Update checksum does not match its signature.');
  }
  async installLocation() {
    if (process.getuid?.() === 0) throw new Error('Updates never run as root. Run the app as your normal user.');
    const home = await fs.realpath(this.app.getPath('home'));
    const executable = process.platform === 'linux' ? process.env.APPIMAGE : this.app.getPath('exe');
    if (!executable) throw new Error('Install the AppImage in your home folder for per-user automatic updates.');
    const real = await fs.realpath(executable);
    const target = process.platform === 'darwin' ? real.slice(0, real.lastIndexOf('.app/Contents/') + 4) : real;
    if (!userOwnedLocation(target, home)) throw new Error('Automatic updates require a per-user installation. Install in your home folder, not /Applications, Program Files or /opt.');
    if (process.platform === 'darwin' && !target.endsWith('.app')) throw new Error('Invalid macOS app bundle path.');
    await fs.access(target, require('node:fs').constants.W_OK); await fs.access(path.dirname(target), require('node:fs').constants.W_OK);
    return target;
  }
  async clearPending() { await fs.rm(path.join(this.directory, 'pending.json'), { force: true }); }
  async install() {
    if (!this.pending || this.installing) return false;
    if (!this.idle()) throw new Error('Finish transfers and unmount all drives before installing an update.');
    const target = await this.installLocation(); await this.verifyFile(this.pending.file, this.pending.asset);
    this.installing = true;
    const log = path.join(this.directory, 'install.log');
    let child;
    if (process.platform === 'win32') {
      const quote = value => `'${value.replaceAll("'", "''")}'`;
      const script = `$ErrorActionPreference='Stop'\nWait-Process -Id ${process.pid} -Timeout 180 -ErrorAction SilentlyContinue\nif (Get-Process -Id ${process.pid} -ErrorAction SilentlyContinue) { exit 1 }\n$installer = Start-Process -FilePath ${quote(this.pending.file)} -ArgumentList '/S' -Wait -PassThru\nif ($installer.ExitCode -ne 0) { exit $installer.ExitCode }\nRemove-Item -LiteralPath ${quote(path.join(this.directory, 'pending.json'))} -ErrorAction SilentlyContinue\nRemove-Item -LiteralPath ${quote(this.pending.file)} -ErrorAction SilentlyContinue\n`;
      const helper = path.join(this.directory, 'install-update.ps1'); await fs.writeFile(helper, script, { mode: 0o600 });
      child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', helper], { detached: true, stdio: 'ignore', windowsHide: true });
    } else {
      const quote = value => `'${value.replaceAll("'", "'\\''")}'`;
      const staging = target + '.update-' + randomUUID();
      const backup = target + '.previous-' + randomUUID();
      const install = process.platform === 'darwin' ? `mkdir -m 700 ${quote(staging)}\n/usr/bin/ditto -x -k ${quote(this.pending.file)} ${quote(staging)}\ntest -d ${quote(path.join(staging, 'JUST SERVER IT.app'))}\nmv ${quote(target)} ${quote(backup)}\nif mv ${quote(path.join(staging, 'JUST SERVER IT.app'))} ${quote(target)}; then\n  /bin/rm -rf ${quote(backup)}\n  rmdir ${quote(staging)}\nelse\n  mv ${quote(backup)} ${quote(target)}\n  exit 1\nfi\n/usr/bin/open ${quote(target)}` : `cp ${quote(this.pending.file)} ${quote(staging)}\nchmod 755 ${quote(staging)}\nmv ${quote(staging)} ${quote(target)}\n${quote(target)} >/dev/null 2>&1 &`;
      const script = `#!/bin/sh\nset -eu\nexec >>${quote(log)} 2>&1\ni=0\nwhile kill -0 ${process.pid} 2>/dev/null; do\n  i=$((i+1))\n  [ "$i" -lt 180 ] || exit 1\n  sleep 1\ndone\n${install}\nrm -f ${quote(path.join(this.directory, 'pending.json'))} ${quote(this.pending.file)}\n`;
      const helper = path.join(this.directory, 'install-update.sh'); await fs.writeFile(helper, script, { mode: 0o700 });
      child = spawn('/bin/sh', [helper], { detached: true, stdio: 'ignore' });
    }
    await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); }); child.unref();
    return true;
  }
  stop() { clearTimeout(this.timer); }
}
module.exports = { Updater };
