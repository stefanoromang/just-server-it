const { randomUUID } = require('node:crypto');
const path = require('node:path');
const { filename, localPath, remotePath } = require('./core.cjs');

class Transfers {
  constructor(engine, accounts, changed) { this.engine = engine; this.accounts = accounts; this.changed = changed; this.jobs = []; this.paused = false; this.running = false; }
  snapshot() { return { paused: this.paused, jobs: this.jobs.map(({ child, ...job }) => job) }; }
  emit() { this.changed(this.snapshot()); }
  async add(input) {
    if (!input || !Array.isArray(input.files) || !input.files.length || input.files.length > 500) throw new Error('Select between 1 and 500 files.');
    if (input.source?.side === input.destination?.side) throw new Error('Transfer between the remote and local panes.');
    const source = await this.engine.resolve(input.source, this.accounts());
    const destination = await this.engine.resolve(input.destination, this.accounts());
    if (source.account && destination.account) throw new Error('Remote-to-remote copying is not enabled.');
    const additions = [];
    const actualFiles = new Map((await this.engine.list(input.source, this.accounts())).map(file => [file.name, file]));
    for (const file of input.files) {
      filename(file.name);
      const actual = actualFiles.get(file.name);
      if (!actual) throw new Error('A selected file no longer exists. Refresh and try again.');
      if (actual.isSymlink) throw new Error('Symbolic links are not transferred. Select the original file instead.');
      const sourceLocation = { ...input.source, path: input.source.side === 'local' ? path.join(localPath(input.source.path), file.name) : [remotePath(input.source.path || ''), file.name].filter(Boolean).join('/') };
      const targetLocation = { ...input.destination, path: input.destination.side === 'local' ? path.join(localPath(input.destination.path), file.name) : [remotePath(input.destination.path || ''), file.name].filter(Boolean).join('/') };
      const from = await this.engine.resolve(sourceLocation, this.accounts());
      const to = await this.engine.resolve(targetLocation, this.accounts(), true);
      if (from.target === to.target) throw new Error('Source and destination are the same.');
      if (actual.isDirectory && !from.target.startsWith('jsi:') && !to.target.startsWith('jsi:') && to.target.startsWith(from.target + path.sep)) throw new Error('A folder cannot be copied into itself.');
      additions.push({ id: randomUUID(), name: file.name, directory: actual.isDirectory === true, source: sourceLocation, destination: targetLocation, state: 'queued', bytes: 0, total: !actual.isDirectory && actual.size > 0 ? actual.size : 0, speed: 0, error: null, created: new Date().toISOString() });
    }
    this.jobs.push(...additions);
    this.emit();
    this.pump();
    return additions.map(j => j.id);
  }
  async pump() {
    if (this.paused || this.running) return;
    const job = this.jobs.find(j => j.state === 'queued');
    if (!job) return;
    this.running = true;
    this.activeId = job.id;
    job.state = 'running'; this.emit();
    try {
      const from = await this.engine.resolve(job.source, this.accounts());
      const to = await this.engine.resolve(job.destination, this.accounts(), true);
      const sourceParent = job.source.side === 'local' ? path.dirname(job.source.path) : job.source.path.split('/').slice(0, -1).join('/');
      const actual = (await this.engine.list({ ...job.source, path: sourceParent }, this.accounts())).find(file => file.name === job.name);
      if (!actual || actual.isSymlink || actual.isDirectory !== job.directory) throw new Error('The source changed after queuing. Refresh and select it again.');
      const siblings = await this.engine.list(job.destination.side === 'local' ? { ...job.destination, path: path.dirname(job.destination.path) } : { ...job.destination, path: job.destination.path.split('/').slice(0, -1).join('/') }, this.accounts());
      if (siblings.some(file => file.name.toLowerCase() === job.name.toLowerCase())) throw new Error('An item with this name already exists. Rename it or choose another folder; nothing has been overwritten.');
      const account = from.account || to.account;
      const args = [job.directory ? 'copy' : 'copyto', from.target, to.target, '--immutable', '--ignore-existing', '--transfers', '4', '--checkers', '4', '--retries', '2', '--low-level-retries', '3', '--contimeout', '15s', '--timeout', '2m', '--stats', '250ms', '--stats-log-level', 'NOTICE', '--use-json-log', '--skip-links'];
      if (job.directory) args.push('--create-empty-src-dirs');
      if (job.state === 'cancelled') return;
      const child = await this.engine.start(args, account);
      job.child = child;
      if (job.state === 'cancelled') child.kill('SIGTERM');
      await new Promise((resolve, reject) => {
        let buffered = '', errors = '';
        child.stdout.resume();
        child.stderr.on('data', chunk => {
          buffered += chunk;
          const lines = buffered.split('\n'); buffered = lines.pop().slice(-32000);
          for (const line of lines) {
            try {
              const event = JSON.parse(line);
              if (event.stats) { job.bytes = event.stats.bytes || 0; job.total = event.stats.totalBytes || job.total; job.speed = event.stats.speed || 0; this.emit(); }
              if (event.level === 'error' || event.level === 'fatal') errors = `${errors}\n${event.msg}`.slice(-3000);
            } catch { errors = (errors + line).slice(-3000); }
          }
        });
        child.once('error', reject);
        child.once('close', code => code === 0 ? resolve() : reject(new Error(this.engine.safeError(errors || buffered, account))));
      });
      if (job.state !== 'cancelled') { job.state = 'completed'; job.bytes = Math.max(job.bytes, job.total); }
    } catch (error) { if (job.state !== 'cancelled') { job.state = 'failed'; job.error = error.message; } }
    finally { delete job.child; job.speed = 0; this.running = false; this.activeId = null; this.emit(); this.pump(); }
  }
  control(action, id) {
    if (action === 'pause') this.paused = true;
    else if (action === 'resume') { this.paused = false; this.pump(); }
    else if (action === 'clear') this.jobs = this.jobs.filter(j => j.id === this.activeId || j.child || ['running', 'queued'].includes(j.state));
    else if (action === 'cancel-waiting') { for (const job of this.jobs) if (job.state === 'queued') job.state = 'cancelled'; }
    else if (action === 'prioritize') {
      const index = this.jobs.findIndex(job => job.id === id && job.state === 'queued');
      if (index < 0) throw new Error('Only waiting transfers can be moved to the front.');
      const [job] = this.jobs.splice(index, 1);
      this.jobs.unshift(job);
    }
    else if (action === 'retry-failed') {
      for (const job of this.jobs) if (job.state === 'failed' && !job.child) { job.state = 'queued'; job.bytes = 0; job.error = null; }
      this.pump();
    }
    else {
      const job = this.jobs.find(j => j.id === id);
      if (!job) throw new Error('Transfer not found.');
      if (action === 'cancel' && ['running', 'queued'].includes(job.state)) { job.state = 'cancelled'; job.child?.kill('SIGTERM'); }
      else if (action === 'retry' && job.id !== this.activeId && !job.child && ['failed', 'cancelled'].includes(job.state)) { job.state = 'queued'; job.bytes = 0; job.error = null; this.pump(); }
      else throw new Error('This transfer cannot be changed right now.');
    }
    this.emit();
    return this.snapshot();
  }
}
module.exports = { Transfers };
