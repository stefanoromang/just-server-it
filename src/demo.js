// Browser preview only. The desktop app never substitutes sample data for a failed connection.
export const demoProviders = [
  ['sftp', 'SFTP / SSH', 'terminal', 'green'], ['ftp', 'FTP / FTPS', 'server', 'orange'], ['webdav', 'WebDAV', 'globe', 'blue'], ['s3', 'Amazon S3', 'box', 'orange'], ['drive', 'Google Drive', 'triangle', 'blue'], ['dropbox', 'Dropbox', 'boxes', 'blue'], ['onedrive', 'Microsoft OneDrive', 'cloud', 'blue'], ['b2', 'Backblaze B2', 'archive', 'red'], ['azureblob', 'Microsoft Azure', 'layers', 'blue'], ['swift', 'OpenStack Swift', 'cloud', 'red'], ['r2', 'Cloudflare R2', 'cloud', 'orange'], ['wasabi', 'Wasabi', 'box', 'green'], ['smb', 'SMB / Windows share', 'network', 'purple'], ['local', 'Local folder', 'folder', 'green']
].map(([id, name, icon, color]) => ({ id, name, icon, color, fields: [{ key: 'host', label: 'Server address / IP', type: 'text', placeholder: 'Preview only — do not enter credentials' }] }));
const now = '2026-11-12T09:30:00.000Z';
const file = (name, size = 0, isDirectory = false, modified = now) => ({ name, size, isDirectory, modified });
const remoteFiles = [file('Brand assets', 0, true), file('Client projects', 0, true), file('Website', 0, true), file('Archive', 0, true), file('Brand guidelines.pdf', 2540000), file('Homepage design.fig', 18400000), file('Project proposal.pdf', 843000), file('README.md', 2400), file('Summer campaign.zip', 42800000)];
const localFiles = [file('Design', 0, true), file('Documents', 0, true), file('Downloads', 0, true), file('Pictures', 0, true), file('Brand guidelines.pdf', 2540000), file('Launch checklist.md', 4800), file('Product photography.zip', 24600000), file('Q4 presentation.pdf', 6340000), file('Website copy.docx', 128000)];
const folders = new Map([['remote:', remoteFiles], ['local:/Users/stefano', localFiles]]);
let accounts = [{ id: 'demo-s3', name: 'Studio storage', provider: 's3', protocol: 'Amazon S3', host: 's3.eu-west-1.amazonaws.com', username: 'stefano', root: 'studio-workspace', remembered: false }, { id: 'demo-sftp', name: 'Production server', provider: 'sftp', protocol: 'SFTP / SSH', host: '192.0.2.10', username: 'stefano', root: '', remembered: false }, { id: 'demo-drive', name: 'Personal drive', provider: 'drive', protocol: 'Google Drive', host: '', username: '', root: '', remembered: false }];
let jobs = [], paused = false;
const listeners = [];
const key = location => `${location.side}:${location.path || ''}`;
const emit = () => listeners.forEach(fn => fn({ jobs: structuredClone(jobs), paused }));
export const demoApi = {
  onTransfers(callback) { listeners.push(callback); return () => listeners.splice(listeners.indexOf(callback), 1); },
  pathForFile() { return ''; },
  async invoke(method, payload) {
    try {
      let data;
      if (method === 'bootstrap') data = { providers: demoProviders, accounts: structuredClone(accounts), home: '/Users/stefano', localPath: '/Users/stefano', quickPlaces: [{ name: 'Home', path: '/Users/stefano' }, { name: 'Documents', path: '/Users/stefano/Documents' }, { name: 'Downloads', path: '/Users/stefano/Downloads' }, { name: 'Desktop', path: '/Users/stefano/Desktop' }], platform: 'darwin', secureStorage: false, engine: 'Interactive preview', transfers: { jobs: structuredClone(jobs), paused }, mounts: [], version: '0.3.1' };
      else if (method === 'copyText') { await navigator.clipboard.writeText(payload); data = true; }
      else if (method === 'testConnection') data = { items: remoteFiles.length, milliseconds: 0, checkedAt: new Date().toISOString() };
      else if (method === 'connect') { data = accounts.find(a => a.id === payload); if (!data) throw new Error('The bookmark’s connection is unavailable. Add that connection again.'); }
      else if (method === 'renameAccount') { const account = accounts.find(item => item.id === payload.id); if (!account) throw new Error('Connection not found.'); const name = payload.name.trim(); if (!name || name.length > 80) throw new Error('Use a name between 1 and 80 characters.'); account.name = name; data = structuredClone(account); }
      else if (method === 'preview') { const entry = (folders.get(key(payload.location)) || []).find(item => item.name === payload.name); if (!entry || entry.isDirectory) throw new Error('Choose a text file.'); data = { content: `# ${entry.name}\n\nThis is sample content in the browser preview.\nNo production file was opened.`, bytes: 120, truncated: false }; }
      else if (method === 'exportActivity') { const blob = new Blob([JSON.stringify({ application: 'JUST SERVER SERVICE', sampleData: true, transfers: jobs.map(({ name, state, bytes, total }) => ({ name, state, bytes, total })) }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = 'JUST-SERVER-SERVICE-sample-activity.json'; link.click(); URL.revokeObjectURL(url); data = true; }
      else if (method === 'list') {
        if (!folders.has(key(payload))) folders.set(key(payload), [file('Project notes.md', 3200), file('Assets', 0, true), file('Reference.jpg', 1240000)]);
        data = structuredClone(folders.get(key(payload)));
      }
      else if (method === 'rename' || method === 'delete') {
        const entries = folders.get(key(payload.location)) || [], entry = entries.find(f => f.name === payload.name);
        if (!entry) throw new Error('This item no longer exists. Refresh the folder.');
        if (method === 'rename') {
          const name = payload.newName;
          if (typeof name !== 'string' || !name.trim() || name.length > 255 || /[\0\r\n<>:"/\\|?*]/.test(name) || /[. ]$/.test(name) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(name)) throw new Error('Use a file name without slashes or reserved characters.');
          if (name !== entry.name && entries.some(f => f.name.toLowerCase() === name.toLowerCase())) throw new Error('An item with this name already exists. Nothing has been overwritten.');
        }
        const oldKey = key({ ...payload.location, path: `${payload.location.path || ''}/${entry.name}`.replace(/^\//, payload.location.side === 'remote' ? '' : '/') });
        for (const [folderKey, contents] of [...folders]) if (folderKey === oldKey || folderKey.startsWith(`${oldKey}/`)) {
          if (method === 'rename') folders.set(oldKey.slice(0, -entry.name.length) + payload.newName + folderKey.slice(oldKey.length), contents);
          if (method === 'delete' || payload.newName !== entry.name) folders.delete(folderKey);
        }
        if (method === 'rename') entry.name = payload.newName;
        else entries.splice(entries.indexOf(entry), 1);
        data = true;
      }
      else if (method === 'transfer') {
        const destination = key(payload.destination);
        if (!folders.has(destination)) folders.set(destination, []);
        for (const entry of payload.files) {
          const job = { id: crypto.randomUUID(), name: entry.name, state: 'completed', bytes: entry.size, total: entry.size, speed: 0, source: payload.source, destination: payload.destination };
          if (folders.get(destination).some(f => f.name === entry.name)) { job.state = 'failed'; job.error = 'A file with this name already exists. Existing files are never overwritten.'; }
          else folders.get(destination).push(structuredClone(entry));
          jobs.unshift(job);
        }
        emit(); data = true;
      } else if (method === 'transferControl') {
        if (payload.action === 'clear') jobs = [];
        if (payload.action === 'pause') paused = true;
        if (payload.action === 'resume') paused = false;
        if (payload.action === 'cancel-waiting') jobs.forEach(job => { if (job.state === 'queued') job.state = 'cancelled'; });
        if (payload.action === 'prioritize') { const index = jobs.findIndex(job => job.id === payload.id && job.state === 'queued'); if (index < 0) throw new Error('Only waiting transfers can be prioritized.'); jobs.unshift(...jobs.splice(index, 1)); }
        if (payload.action === 'retry-failed') for (const job of jobs) if (job.state === 'failed') { const destination = folders.get(key(job.destination)) || []; if (!destination.some(item => item.name === job.name)) { const source = (folders.get(key(job.source)) || []).find(item => item.name === job.name); if (source) { destination.push(structuredClone(source)); job.state = 'completed'; job.error = null; } } }
        emit(); data = { jobs, paused };
      } else if (method === 'mkdir') {
        if (!folders.has(key(payload.location))) folders.set(key(payload.location), []);
        folders.get(key(payload.location)).push(file(payload.name, 0, true));
        data = true;
      } else if (method === 'removeAccount') { accounts = accounts.filter(a => a.id !== payload); data = true; }
      else if (method === 'chooseFolder') data = '/Users/stefano/Documents';
      else throw new Error('This is a browser preview. Open the desktop app for secure connections, saved credentials and drive mounting.');
      return { ok: true, data };
    } catch (error) { return { ok: false, error: error.message }; }
  }
};
