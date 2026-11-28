const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { providers } = require('./providers.cjs');
const { remotePath, localPath, withinRoot, filename } = require('./core.cjs');
const { encryptedConfig } = require('./oauth-config.cjs');

class Engine {
  constructor(binary, dataDirectory) { this.binary = binary; this.dataDirectory = dataDirectory; this.children = new Set(); }
  async environment(account) {
    const env = { ...process.env, RCLONE_CONFIG: os.devNull };
    // Do not inherit unrelated rclone overrides from the parent process.
    for (const key of Object.keys(env)) if (key.startsWith('RCLONE_') && key !== 'RCLONE_CONFIG') delete env[key];
    if (!account || account.provider === 'local') return env;
    const provider = providers.find(p => p.id === account.provider);
    if (provider.oauth) {
      if (!account.engineKey || !/^[a-f0-9-]+$/.test(account.id)) throw new Error('This cloud account must be reauthorized.');
      const directory = path.join(this.dataDirectory, 'oauth');
      const file = path.join(directory, `${account.id}.conf`);
      await fs.mkdir(directory, { recursive: true, mode: 0o700 });
      try { await fs.writeFile(file, encryptedConfig({ type: provider.type, ...account.config }, account.engineKey), { flag: 'wx', mode: 0o600 }); }
      catch (error) { if (error.code !== 'EEXIST') throw error; }
      // Keep refreshed tokens in the encrypted engine file instead of overwriting them with an old token.
      env.RCLONE_CONFIG = file;
      env.RCLONE_CONFIG_PASS = account.engineKey;
      return env;
    }
    const config = { ...account.config };
    for (const key of provider.secrets || []) if (config[key]) config[key] = (await this.run(['obscure', '-'], null, { input: config[key] })).trim();
    if (account.provider === 'sftp') { config.known_hosts_file = path.join(this.dataDirectory, 'known_hosts'); config.skip_links = 'true'; }
    env.RCLONE_CONFIG_JSI_TYPE = provider.type;
    for (const [key, value] of Object.entries(config)) if (key !== 'root' && value !== '') env[`RCLONE_CONFIG_JSI_${key.toUpperCase()}`] = String(value);
    return env;
  }
  async target(account, relative = '', missing = false) {
    relative = remotePath(relative);
    if (!account) return localPath(relative);
    if (account.provider === 'local') return withinRoot(account.root, relative, missing);
    return `jsi:${[account.root, relative].filter(Boolean).join('/')}`;
  }
  async resolve(location, accounts, missing = false) {
    if (!location || typeof location !== 'object') throw new Error('Invalid file location.');
    if (location.side === 'local') return { target: localPath(location.path), account: null };
    if (location.side !== 'remote') throw new Error('Invalid file pane.');
    const account = accounts.find(a => a.id === location.accountId);
    if (!account) throw new Error('Select a saved connection first.');
    return { target: await this.target(account, location.path || '', missing), account };
  }
  async start(args, account = null, options = {}) {
    const env = await this.environment(account);
    Object.assign(env, options.env || {});
    const child = spawn(this.binary, [...args, '--config', env.RCLONE_CONFIG, '--ask-password=false'], { env, shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    this.children.add(child);
    child.once('close', () => this.children.delete(child));
    if (options.input !== undefined) child.stdin.end(options.input);
    else child.stdin.end();
    child.stdin.on('error', () => {});
    return child;
  }
  async run(args, account = null, options = {}) {
    const child = await this.start(args, account, options);
    options.onChild?.(child);
    return new Promise((resolve, reject) => {
      let chunks = [], outputBytes = 0, stderr = '', settled = false;
      const timer = setTimeout(() => { child.kill('SIGTERM'); finish(new Error('The server did not respond in time. Check the address and try again.')); }, options.timeout || 45000);
      const finish = (error, value) => { if (settled) return; settled = true; clearTimeout(timer); error ? reject(error) : resolve(value); };
      child.stdout.on('data', chunk => {
        outputBytes += chunk.length;
        if (outputBytes > (options.maxBytes || 32 * 1024 * 1024)) { child.kill(); finish(new Error('The response is too large. Open a smaller file or folder.')); }
        else chunks.push(chunk);
      });
      child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-16000); });
      child.once('error', error => finish(new Error(error.code === 'ENOENT' ? 'Transfer engine is missing. Run npm run setup:engine, then reopen the app.' : error.message)));
      child.once('close', code => { const output = Buffer.concat(chunks); finish(code === 0 ? null : new Error(this.safeError(stderr, account)), options.raw ? output : output.toString('utf8')); });
    });
  }
  safeError(message, account) {
    let result = message || 'The operation was interrupted.';
    for (const value of Object.values(account?.config || {})) if (typeof value === 'string' && value.length > 3) result = result.replaceAll(value, '[redacted]');
    if (account?.config.token) {
      try { for (const value of Object.values(JSON.parse(account.config.token))) if (typeof value === 'string' && value.length > 3) result = result.replaceAll(value, '[redacted]'); } catch {}
    }
    return result.replace(/((?:access_token|refresh_token|token|password|secret|authorization))\s*["']?\s*[:=]\s*["']?[^\s,}"']+/gi, '$1=[redacted]').slice(-1800);
  }
  async list(location, accounts) {
    const { target, account } = await this.resolve(location, accounts);
    if (!account || account.provider === 'local') {
      const entries = await fs.readdir(target, { withFileTypes: true });
      const files = await Promise.all(entries.map(async entry => {
        try {
          const stat = await fs.lstat(path.join(target, entry.name));
          return { name: entry.name, isDirectory: stat.isDirectory(), isSymlink: stat.isSymbolicLink(), size: stat.size, modified: stat.mtime.toISOString(), mime: '' };
        } catch { return null; }
      }));
      return files.filter(Boolean);
    }
    const data = JSON.parse(await this.run(['lsjson', target, '--max-depth', '1', '--no-mimetype'], account));
    return data.map(f => ({ name: f.Name, isDirectory: f.IsDir, size: f.Size, modified: f.ModTime, mime: f.MimeType || '' }));
  }
  async mkdir(location, name, accounts) {
    filename(name);
    const child = { ...location, path: location.side === 'local' ? path.join(localPath(location.path), name) : [remotePath(location.path || ''), name].filter(Boolean).join('/') };
    const { target, account } = await this.resolve(child, accounts, true);
    if (!account || account.provider === 'local') await fs.mkdir(target);
    else await this.run(['mkdir', target], account);
  }
  async preview(location, name, accounts) {
    filename(name);
    if (!/\.(txt|md|csv|json|log|xml|ya?ml|ini|conf|js|mjs|cjs|ts|tsx|jsx|css|html|sh|py|sql)$/i.test(name)) throw new Error('Preview supports UTF-8 text and code files only.');
    const entry = (await this.list(location, accounts)).find(f => f.name === name);
    if (!entry || entry.isDirectory || entry.isSymlink) throw new Error('Choose a regular text file, not a folder or symbolic link.');
    const { target, account } = await this.resolve(location, accounts);
    const limit = 64 * 1024;
    let bytes;
    if (!account || account.provider === 'local') {
      const flags = require('node:fs').constants;
      const handle = await fs.open(path.join(target, name), flags.O_RDONLY | flags.O_NOFOLLOW | flags.O_NONBLOCK);
      try {
        if (!(await handle.stat()).isFile()) throw new Error('Choose a regular text file.');
        const buffer = Buffer.alloc(limit + 1);
        const result = await handle.read(buffer, 0, buffer.length, 0);
        bytes = buffer.subarray(0, result.bytesRead);
      } finally { await handle.close(); }
    } else bytes = await this.run(['cat', `${target.replace(/\/$/, '')}/${name}`, '--head', String(limit + 1)], account, { raw: true, maxBytes: limit + 1 });
    if (bytes.includes(0)) throw new Error('This file contains binary data and cannot be previewed as text.');
    const truncated = bytes.length > limit;
    let content;
    try { content = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, limit), { stream: truncated }); }
    catch { throw new Error('This file is not valid UTF-8 text. Download it to use another viewer.'); }
    return { content, truncated, bytes: Math.min(bytes.length, limit) };
  }
  async changeFile(operation, location, name, newName, accounts) {
    if (typeof name !== 'string' || !name || name.length > 4096 || name.includes('\0') || name === '.' || name === '..' || name.includes('/') || (process.platform === 'win32' && name.includes('\\'))) throw new Error('Choose a file inside the current folder.');
    if (!['rename', 'delete'].includes(operation)) throw new Error('Invalid file operation.');
    if (operation === 'rename') filename(newName);
    const { target, account } = await this.resolve(location, accounts);
    const local = !account || account.provider === 'local';
    const source = local ? path.join(target, name) : `${target.replace(/\/$/, '')}/${name}`;
    const siblings = local ? await fs.readdir(target) : await this.list(location, accounts);
    if (!siblings.some(f => (local ? f : f.name) === name)) throw new Error('This item no longer exists. Refresh the folder.');
    // Resolve the parent, not the entry: changing a symlink must never change its target.
    const entry = local ? await fs.lstat(source) : siblings.find(f => f.name === name);
    if (operation === 'delete') {
      const directory = local ? entry.isDirectory() : entry.isDirectory;
      if (local) await fs.rm(source, { recursive: directory });
      else await this.run([directory ? 'purge' : 'deletefile', source], account);
      return true;
    }
    if (name === newName) return true;
    if (siblings.some(f => (local ? f : f.name).toLowerCase() === newName.toLowerCase())) throw new Error('An item with this name already exists. Nothing has been overwritten.');
    const destination = local ? path.join(target, newName) : `${target.replace(/\/$/, '')}/${newName}`;
    if (local) {
      const existing = await fs.lstat(destination).catch(error => { if (error.code !== 'ENOENT') throw error; return null; });
      if (existing) throw new Error('An item with this name already exists. Nothing has been overwritten.');
      // shortcut: no cross-process atomic no-clobber rename for folders; revisit with native filesystem support.
      await fs.rename(source, destination);
    } else {
      await this.run(['moveto', source, destination, '--immutable', '--ignore-existing'], account);
    }
    return true;
  }
  stop() { for (const child of this.children) child.kill('SIGTERM'); }
}
module.exports = { Engine };
