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
      if (method === 'bootstrap') data = { providers: demoProviders, accounts: structuredClone(accounts), home: '/Users/stefano', localPath: '/Users/stefano', platform: 'darwin', secureStorage: false, engine: 'Interactive preview', transfers: { jobs: structuredClone(jobs), paused }, mounts: [] };
      else if (method === 'connect') data = accounts.find(a => a.id === payload);
      else if (method === 'list') data = structuredClone(folders.get(key(payload)) || [file('Project notes.md', 3200), file('Assets', 0, true), file('Reference.jpg', 1240000)]);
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
