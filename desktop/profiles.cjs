const plist = require('plist');
const { providers } = require('./providers.cjs');
const { text, remotePath } = require('./core.cjs');

function importProfile(xml) {
  if (typeof xml !== 'string' || Buffer.byteLength(xml) > 1024 * 1024) throw new Error('Profiles must be XML property lists smaller than 1 MB.');
  // External entities and embedded declarations never belong in connection settings.
  if (/<!ENTITY|<!DOCTYPE[^>]*\[/i.test(xml)) throw new Error('Profiles with custom XML entities are not accepted.');
  const data = plist.parse(xml);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid connection profile.');
  const protocol = text(data.Protocol || '', 'profile protocol', 40).toLowerCase();
  let provider = ({ sftp: 'sftp', ftp: 'ftp', ftps: 'ftp', webdav: 'webdav', dav: 'webdav', davs: 'webdav', s3: 's3', b2: 'b2', azure: 'azureblob', azureblob: 'azureblob', swift: 'swift', onedrive: 'onedrive', googledrive: 'drive', drive: 'drive', dropbox: 'dropbox', smb: 'smb' })[protocol];
  if (!provider) throw new Error(`The profile protocol “${protocol}” is not supported yet.`);
  const host = text(data.Hostname || data['Default Hostname'] || '', 'profile hostname');
  if (provider === 's3' && (data.Vendor === 's3-cloudflare-r2' || /r2\.cloudflarestorage\.com$/.test(host))) provider = 'r2';
  const config = {};
  if (['sftp', 'ftp', 'smb'].includes(provider) && host) config.host = host;
  if (['s3', 'r2'].includes(provider) && host) config.endpoint = `https://${host}`;
  if (provider === 'webdav' && host) config.url = `${data.Scheme === 'http' ? 'http' : 'https'}://${host}${data.Port ? `:${text(String(data.Port), 'profile port', 5)}` : ''}${data.Path || '/'}`;
  const username = data.Username || data['Default Username'];
  if (username && ['sftp', 'ftp', 'webdav', 'smb'].includes(provider)) config.user = text(username, 'profile username');
  const port = data.Port || data['Default Port'];
  if (port && ['sftp', 'ftp'].includes(provider)) config.port = text(String(port), 'profile port', 5);
  if (provider === 'ftp' && (protocol === 'ftps' || data.Scheme === 'ftps')) config.explicit_tls = true;
  if (provider === 's3' && data.Region) config.region = text(data.Region, 'profile region', 80);
  const rootValue = data.Path || data['Default Path'] || '';
  const root = ['sftp', 'ftp', 'smb', 's3', 'r2'].includes(provider) ? `${['sftp', 'ftp'].includes(provider) && rootValue.startsWith('/') ? '/' : ''}${remotePath(rootValue)}` : '';
  const name = text(data.Nickname || data.Description || host || providers.find(p => p.id === provider).name, 'profile name', 80);
  return { provider, name, config, root, notice: 'Imported connection settings only. Passwords, OAuth tokens, scripts and vendor-specific properties were not imported. Check every field before connecting.' };
}
module.exports = { importProfile };
