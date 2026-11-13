const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { providers } = require('./providers.cjs');

function text(value, label, max = 4096) {
  if (typeof value !== 'string' || value.length > max || /[\0\r\n]/.test(value)) throw new Error(`Invalid ${label}.`);
  return value;
}
function validateAccount(input) {
  if (!input || typeof input !== 'object') throw new Error('Invalid connection.');
  const provider = providers.find(p => p.id === input.provider);
  if (!provider) throw new Error('Choose a supported service.');
  const name = text(input.name, 'connection name', 80).trim();
  if (!name) throw new Error('Give your connection a name.');
  const config = { ...provider.defaults };
  for (const f of provider.fields) {
    const value = input.config?.[f.key];
    if (f.type === 'checkbox') config[f.key] = value === true ? 'true' : 'false';
    else if (value !== undefined && value !== '') config[f.key] = text(value, f.label);
    if (f.required && !config[f.key]) throw new Error(`${f.label} is required.`);
    if (f.type === 'url' && config[f.key]) {
      const url = new URL(config[f.key]);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error(`${f.label} must be an HTTP(S) URL without embedded credentials.`);
    }
  }
  if (config.port && (!/^\d+$/.test(config.port) || +config.port < 1 || +config.port > 65535)) throw new Error('Port must be between 1 and 65535.');
  if (config.host && (/[\s/@?#]/.test(config.host) || config.host.startsWith('-'))) throw new Error('Enter a hostname or IP, not a URL or command option.');
  if (provider.id === 'onedrive' && !['personal', 'business', 'documentLibrary'].includes(config.drive_type)) throw new Error('Drive type must be personal, business or documentLibrary.');
  if (provider.id === 'azureblob' && !config.key && !config.sas_url) throw new Error('Provide an Azure account key or SAS URL.');
  const rootInput = input.root || '';
  const root = provider.id === 'local' ? localPath(config.root) : `${['sftp', 'ftp'].includes(provider.id) && rootInput.startsWith('/') ? '/' : ''}${remotePath(rootInput)}`;
  return { name, provider: provider.id, config, root, remember: input.remember !== false };
}
function remotePath(value) {
  text(value, 'remote path');
  if (value.includes('\\') || value.split('/').some(p => p === '..' || p === '.') || value.startsWith('-') || value.includes(':')) throw new Error('Use a relative remote path without .. or colons.');
  return value.replace(/^\/+|\/+$/g, '');
}
function localPath(value) {
  text(value, 'local path');
  if (value === '~' || value.startsWith('~/')) value = path.join(os.homedir(), value.slice(2));
  if (!path.isAbsolute(value)) throw new Error('Choose an absolute local folder path.');
  return path.normalize(value);
}
function filename(value) {
  text(value, 'file name', 255);
  if (!value.trim() || value === '.' || value === '..' || /[<>:"/\\|?*]/.test(value) || /[. ]$/.test(value) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(value)) throw new Error('Use a file name without slashes or reserved characters.');
  return value;
}
async function withinRoot(root, relative, allowMissing = false) {
  const base = await fs.realpath(localPath(root));
  const target = path.join(base, remotePath(relative));
  let resolved;
  try { resolved = await fs.realpath(target); }
  catch (error) {
    if (!allowMissing || error.code !== 'ENOENT') throw error;
    resolved = path.join(await fs.realpath(path.dirname(target)), path.basename(target));
  }
  if (resolved !== base && !resolved.startsWith(base + path.sep)) throw new Error('This path leaves the connected folder.');
  return resolved;
}
function compareListings(source, destination) {
  const targets = new Map(destination.map(f => [f.name, f]));
  return source.map(file => {
    const other = targets.get(file.name);
    return { ...file, comparison: !other ? 'Only here' : file.isDirectory !== other.isDirectory ? 'Type conflict' : file.isDirectory ? 'Folder' : file.size !== other.size ? 'Different size' : 'Same size' };
  });
}
function publicAccount(account) {
  const provider = providers.find(p => p.id === account.provider);
  return { id: account.id, name: account.name, provider: account.provider, root: account.root, host: account.config.host || account.config.endpoint || account.config.url || account.config.account || '', username: account.config.user || '', protocol: provider.name, remembered: account.remember, lastUsed: account.lastUsed || null };
}
module.exports = { text, validateAccount, remotePath, localPath, filename, withinRoot, compareListings, publicAccount };
