const { app, BrowserWindow, ipcMain, safeStorage, dialog, shell, Menu, clipboard } = require('electron');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs/promises');
const { randomUUID, randomBytes, createHash } = require('node:crypto');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { Engine } = require('./engine.cjs');
const { Vault } = require('./vault.cjs');
const { Transfers } = require('./transfers.cjs');
const { providers } = require('./providers.cjs');
const { importProfile } = require('./profiles.cjs');
const { activityReport } = require('./activity.cjs');
const { text, validateAccount, publicAccount, localPath, remotePath } = require('./core.cjs');

// A separate identity keeps the original app's accounts and Keychain entry untouched.
app.setPath('userData', process.env.JSS_TEST_DATA || path.join(app.getPath('appData'), 'JUST SERVER SERVICE'));
// Electron initializes Keychain/Secret Service using this name before ready.
app.setName('JUST SERVER SERVICE');
let window, vault, engine, queue, accounts = [], vaultError = null, changingFile = false, pendingTransfers = 0;
let accountChanges = Promise.resolve();
const exec = promisify(execFile);
const pendingHosts = new Map();
const mounts = new Map();
const dataDirectory = () => app.getPath('userData');
const platformName = process.platform === 'darwin' ? 'mac' : process.platform === 'win32' ? 'win' : 'linux';
const binary = path.join(app.isPackaged ? path.join(process.resourcesPath, 'engine') : path.join(__dirname, '..', 'engine', `${platformName}-${process.arch}`), process.platform === 'win32' ? 'rclone.exe' : 'rclone');
const testMode = Boolean(process.env.JSS_TEST_DATA);

async function saveAccounts(next) {
  if (vaultError) throw new Error(vaultError);
  if (next.some(a => a.remember) || accounts.some(a => a.remember)) await vault.save(next);
  accounts = next;
}
function activeAccount(id) { const account = accounts.find(a => a.id === id); if (!account) throw new Error('Connection not found.'); return account; }
function activeTransfers(id) { return queue.running || pendingTransfers || queue.jobs.some(j => (j.child || ['queued', 'running'].includes(j.state)) && (j.source.accountId === id || j.destination.accountId === id)); }

async function route(method, payload) {
  switch (method) {
    case 'bootstrap': {
      let version = null;
      try { version = (await engine.run(['version'])).split('\n')[0]; } catch {}
      return { providers, accounts: accounts.map(publicAccount), home: app.getPath('home'), localPath: testMode ? process.env.JSS_TEST_DATA : app.getPath('home'), quickPlaces: ['home', 'documents', 'downloads', 'desktop'].map(key => ({ name: key[0].toUpperCase() + key.slice(1), path: testMode ? process.env.JSS_TEST_DATA : app.getPath(key) })), platform: process.platform, secureStorage: vault.available(), vaultError, engine: version, transfers: queue.snapshot(), mounts: [...mounts.keys()], version: app.getVersion() };
    }
    case 'saveAccount': {
      const account = { ...validateAccount(payload), id: randomUUID() };
      if (account.provider === 'local') await fs.access(account.root);
      if (providers.find(p => p.id === account.provider).oauth) {
        if (!payload.token) throw new Error('Authorize in your browser first.');
        const token = JSON.parse(text(payload.token, 'OAuth token', 32000));
        if (!token.access_token || typeof token.access_token !== 'string') throw new Error('Invalid OAuth token.');
        account.config.token = JSON.stringify(token);
        account.engineKey = randomBytes(32).toString('hex');
      }
      if (account.provider === 'sftp') await fs.access(path.join(dataDirectory(), 'known_hosts')).catch(() => { throw new Error('Verify and trust the SSH host fingerprint first.'); });
      try {
        await engine.list({ side: 'remote', accountId: account.id, path: '' }, [account]);
        await saveAccounts([...accounts, account]);
      } catch (error) { await fs.rm(path.join(dataDirectory(), 'oauth', `${account.id}.conf`), { force: true }); throw error; }
      return publicAccount(account);
    }
    case 'connect': {
      const account = activeAccount(text(payload, 'account id', 100));
      await engine.list({ side: 'remote', accountId: account.id, path: '' }, accounts);
      const next = accounts.map(a => a.id === account.id ? { ...a, lastUsed: new Date().toISOString() } : a);
      await saveAccounts(next);
      return publicAccount(next.find(a => a.id === account.id));
    }
    case 'removeAccount': {
      const id = text(payload, 'account id', 100); activeAccount(id);
      if (activeTransfers(id) || mounts.has(id)) throw new Error('Finish transfers and unmount this connection before removing it.');
      await saveAccounts(accounts.filter(a => a.id !== id));
      await fs.rm(path.join(dataDirectory(), 'oauth', `${id}.conf`), { force: true });
      return true;
    }
    case 'renameAccount': {
      const id = text(payload?.id, 'account id', 100);
      activeAccount(id);
      const name = text(payload?.name, 'connection name', 80).trim();
      if (!name) throw new Error('Give your connection a name.');
      await saveAccounts(accounts.map(account => account.id === id ? { ...account, name } : account));
      return publicAccount(activeAccount(id));
    }
    case 'testConnection': {
      const account = activeAccount(text(payload, 'account id', 100));
      const start = Date.now();
      const entries = await engine.list({ side: 'remote', path: '', accountId: account.id }, accounts);
      return { items: entries.length, milliseconds: Date.now() - start, checkedAt: new Date().toISOString() };
    }
    case 'copyText': {
      if (typeof payload !== 'string' || payload.length > 1024 * 1024 || payload.includes('\0')) throw new Error('Invalid clipboard text.');
      clipboard.writeText(payload); return true;
    }
    case 'preview': return engine.preview(payload?.location, payload?.name, accounts);
    case 'exportActivity': {
      const report = activityReport(queue.snapshot().jobs, app.getVersion());
      const result = await dialog.showSaveDialog(window, { title: 'Export session activity', defaultPath: 'JUST-SERVER-SERVICE-activity.json', filters: [{ name: 'JSON report', extensions: ['json'] }] });
      if (result.canceled || !result.filePath) return null;
      await fs.writeFile(result.filePath, report, { mode: 0o600 });
      return true;
    }
    case 'list': return engine.list(payload, accounts);
    case 'chooseFolder': {
      const result = await dialog.showOpenDialog(window, { properties: ['openDirectory', 'createDirectory'], title: 'Choose a local folder' });
      return result.canceled ? null : result.filePaths[0];
    }
    case 'importProfile': {
      const result = await dialog.showOpenDialog(window, { title: 'Import Cyberduck profile or bookmark', properties: ['openFile'], filters: [{ name: 'Cyberduck settings', extensions: ['cyberduckprofile', 'duck'] }] });
      if (result.canceled) return null;
      const file = result.filePaths[0];
      if ((await fs.stat(file)).size > 1024 * 1024) throw new Error('Connection profiles must be smaller than 1 MB.');
      return importProfile(await fs.readFile(file, 'utf8'));
    }
    case 'mkdir': return engine.mkdir(payload.location, payload.name, accounts);
    case 'rename':
    case 'delete': {
      if (changingFile || pendingTransfers || queue.running || queue.jobs.some(j => ['queued', 'running'].includes(j.state)) || mounts.size) throw new Error('Finish transfers and unmount drives before renaming or deleting items.');
      changingFile = true;
      try { return await engine.changeFile(method, payload?.location, payload?.name, payload?.newName, accounts); }
      finally { changingFile = false; }
    }
    case 'transfer': {
      if (changingFile) throw new Error('Wait for the file change to finish before starting a transfer.');
      pendingTransfers++;
      try { return await queue.add(payload); }
      finally { pendingTransfers--; }
    }
    case 'transferControl': {
      if (changingFile) throw new Error('Wait for the file change to finish before changing transfers.');
      return queue.control(text(payload.action, 'action', 20), payload.id);
    }
    case 'reveal': {
      const target = localPath(payload);
      shell.showItemInFolder(target);
      return true;
    }
    case 'scanHost': {
      const account = validateAccount({ ...payload, remember: false });
      if (account.provider !== 'sftp') throw new Error('Only SSH servers have host keys.');
      const { stdout } = await exec('ssh-keyscan', ['-T', '8', '-p', account.config.port, account.config.host], { timeout: 15000, maxBuffer: 1024 * 1024 });
      const lines = stdout.split('\n').filter(line => line && !line.startsWith('#'));
      if (!lines.length) throw new Error('No SSH host keys received. Check the address and port.');
      const fingerprints = lines.map(line => { const parts = line.split(/\s+/); return `${parts[1]} SHA256:${createHash('sha256').update(Buffer.from(parts[2], 'base64')).digest('base64').replace(/=+$/, '')}`; });
      const id = randomUUID(); pendingHosts.set(id, { lines, host: account.config.host, port: account.config.port, expires: Date.now() + 300000 });
      return { id, host: account.config.host, port: account.config.port, fingerprints };
    }
    case 'trustHost': {
      const scan = pendingHosts.get(text(payload, 'host scan id', 100));
      if (!scan || Date.now() > scan.expires) throw new Error('Host verification expired. Scan again.');
      const file = path.join(dataDirectory(), 'known_hosts');
      await fs.mkdir(dataDirectory(), { recursive: true, mode: 0o700 });
      const previous = await fs.readFile(file, 'utf8').catch(error => { if (error.code === 'ENOENT') return ''; throw error; });
      const hostKey = scan.port === '22' ? scan.host : `[${scan.host}]:${scan.port}`;
      const existing = previous.split('\n').filter(line => line.split(' ')[0] === hostKey);
      if (existing.length && scan.lines.some(line => !existing.includes(line))) throw new Error('The host key has changed. Do not connect until the server owner verifies the change.');
      await fs.writeFile(file, previous + '\n' + scan.lines.join('\n') + '\n', { mode: 0o600 });
      pendingHosts.delete(payload);
      return true;
    }
    case 'authorize': {
      const provider = providers.find(p => p.id === payload?.provider && p.oauth);
      if (!provider) throw new Error('This service does not use browser authorization.');
      const values = validateAccount({ ...payload, remember: false });
      const args = ['authorize', provider.type];
      const oauthEnv = {};
      if (values.config.client_id) { oauthEnv[`RCLONE_${provider.type.toUpperCase()}_CLIENT_ID`] = values.config.client_id; oauthEnv[`RCLONE_${provider.type.toUpperCase()}_CLIENT_SECRET`] = values.config.client_secret || ''; }
      // rclone owns the loopback OAuth callback and opens the system browser.
      const output = await engine.run(args, null, { timeout: 240000, env: oauthEnv });
      const match = output.match(/\{[^\n]*"access_token"[^\n]*\}/);
      if (!match) throw new Error('Authorization did not return a token. Retry with your own OAuth client credentials.');
      return match[0];
    }
    case 'mount': {
      if (changingFile) throw new Error('Wait for the file change to finish before mounting a drive.');
      const account = activeAccount(payload.accountId);
      if (account.provider === 'local') throw new Error('Local folders are already available in your file manager.');
      if (mounts.has(account.id)) throw new Error('This connection is already mounted.');
      const result = await dialog.showOpenDialog(window, { title: 'Select an empty folder to mount into', properties: ['openDirectory', 'createDirectory'] });
      if (result.canceled) return null;
      const mountPath = result.filePaths[0];
      if ((await fs.readdir(mountPath)).length) throw new Error('Choose an empty folder so existing files are not hidden.');
      const target = await engine.target(account, remotePath(payload.path || ''));
      const child = await engine.start(['mount', target, mountPath, '--vfs-cache-mode', 'full', '--cache-dir', path.join(dataDirectory(), 'mount-cache', account.id), '--vfs-cache-max-size', '2G', '--vfs-cache-max-age', '24h'], account);
      let error = '';
      child.stdout.resume(); child.stderr.on('data', chunk => { error = (error + chunk).slice(-3000); });
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, 2000);
        child.once('error', err => { clearTimeout(timer); reject(err); });
        child.once('close', () => { clearTimeout(timer); reject(new Error(engine.safeError(error, account) + '\nMounting requires macFUSE on macOS, WinFsp on Windows, or FUSE3 on Debian.')); });
      });
      mounts.set(account.id, { child, path: mountPath });
      child.once('close', () => { mounts.delete(account.id); if (window && !window.isDestroyed()) window.webContents.send('mounts', [...mounts.keys()]); });
      return { path: mountPath, message: 'Mount process started. Check your file manager before using the volume.' };
    }
    case 'unmount': {
      const mounted = mounts.get(text(payload, 'account id', 100));
      if (!mounted) throw new Error('This account is not mounted.');
      if (process.platform === 'darwin') await exec('/usr/sbin/diskutil', ['unmount', mounted.path], { timeout: 30000 });
      else if (process.platform === 'linux') await exec('fusermount3', ['-u', mounted.path], { timeout: 30000 });
      else mounted.child.kill('SIGINT');
      return true;
    }
    case 'help': await shell.openExternal('https://rclone.org/docs/'); return true;
    default: throw new Error('Unknown operation.');
  }
}

app.whenReady().then(async () => {
  app.setName('JUST SERVER SERVICE');
  vault = new Vault(dataDirectory(), safeStorage);
  try { accounts = await vault.load(); } catch (error) { vaultError = error.message; }
  engine = new Engine(binary, dataDirectory());
  queue = new Transfers(engine, () => accounts, data => { if (window && !window.isDestroyed()) window.webContents.send('transfers', data); });
  ipcMain.handle('server-it', async (event, method, payload) => {
    if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) throw new Error('Untrusted app window.');
    try {
      text(method, 'operation', 40);
      if (['saveAccount', 'connect', 'renameAccount', 'removeAccount'].includes(method)) {
        const work = accountChanges.catch(() => {}).then(() => route(method, payload));
        accountChanges = work;
        return { ok: true, data: await work };
      }
      return { ok: true, data: await route(method, payload) };
    }
    catch (error) { return { ok: false, error: error.message }; }
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ label: app.name, submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'quit' }] }] : []),
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] }
  ]));
  window = new BrowserWindow({ width: 1480, height: 960, minWidth: 960, minHeight: 660, title: 'JUST SERVER SERVICE', icon: path.join(__dirname, '../assets/brand/app-icon.png'), backgroundColor: '#11182b', webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false } });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', event => event.preventDefault());
  window.webContents.session.setPermissionRequestHandler((_, __, callback) => callback(false));
  await window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  window.on('close', event => {
      if (changingFile || pendingTransfers || queue.running || queue.jobs.some(j => ['queued', 'running'].includes(j.state)) || mounts.size) {
      const choice = dialog.showMessageBoxSync(window, { type: 'warning', title: 'Work is still in progress', message: 'File changes, transfers or mounted drives are still active.', detail: 'Keep the app open to finish work and unmount drives safely. Closing may interrupt file changes, uploads or pending writes.', buttons: ['Keep open', 'Close anyway'], defaultId: 0, cancelId: 0 });
      if (choice === 0) event.preventDefault();
    }
  });
});
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => {
  engine?.stop();
  for (const account of accounts.filter(a => !a.remember && a.engineKey)) {
    try { require('node:fs').rmSync(path.join(dataDirectory(), 'oauth', `${account.id}.conf`), { force: true }); } catch {}
  }
});
