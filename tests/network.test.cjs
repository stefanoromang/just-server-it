const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const net = require('node:net');
const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const { Engine } = require('../desktop/engine.cjs');
const { Transfers } = require('../desktop/transfers.cjs');
const { tempRoot, binary } = require('./paths.cjs');

async function freePort() { const server = net.createServer(); server.listen(0, '127.0.0.1'); await once(server, 'listening'); const port = server.address().port; await new Promise(resolve => server.close(resolve)); return port; }
async function serve(protocol, directory, port, extras = []) {
  const child = spawn(binary, ['serve', protocol, directory, '--addr', `127.0.0.1:${port}`, ...(protocol === 's3' ? ['--auth-key', 'test-access,test-secret'] : ['--user', 'test-user', '--pass', 'test-password']), '--config', require('node:os').devNull, '--cache-dir', path.join(directory, '.cache'), ...extras], { stdio: ['ignore', 'ignore', 'pipe'] });
  let output = '';
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { child.kill(); reject(new Error(`Server startup timed out: ${output}`)); }, 15000);
    child.stderr.on('data', chunk => { output += chunk; if (/Serving|listening|Starting.*server|Server started/i.test(output)) { clearTimeout(timeout); resolve(); } });
    child.once('error', error => { clearTimeout(timeout); reject(error); });
    child.once('close', () => { clearTimeout(timeout); reject(new Error(output)); });
  });
  return child;
}
async function queueDone(queue) {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { clearInterval(poll); reject(new Error('Network transfer timed out')); }, 25000);
    const poll = setInterval(() => { if (!queue.running && !queue.jobs.some(j => j.state === 'queued')) { clearTimeout(timeout); clearInterval(poll); resolve(); } }, 20);
  });
  assert.ok(queue.jobs.every(j => j.state === 'completed'), JSON.stringify(queue.snapshot()));
}
for (const protocol of ['webdav', 'ftp', 'sftp', 's3']) test(`pass 5: real ${protocol.toUpperCase()} authentication, transfers, rename and delete`, { timeout: 90000 }, async () => {
  const directory = await fs.mkdtemp(path.join(tempRoot, `jsi-${protocol}-`));
  const remote = path.join(directory, 'remote'), local = path.join(directory, 'local');
  await fs.mkdir(remote); await fs.mkdir(local);
  const storage = protocol === 's3' ? path.join(remote, 'bucket') : remote;
  if (protocol === 's3') await fs.mkdir(storage);
  await fs.writeFile(path.join(storage, 'remote.txt'), `Hello from ${protocol}`);
  await fs.writeFile(path.join(local, 'local.txt'), `Upload using ${protocol}`);
  const port = await freePort();
  const engine = new Engine(binary, directory);
  let server;
  try {
    const config = protocol === 's3' ? { provider: 'Other', endpoint: `http://127.0.0.1:${port}`, access_key_id: 'test-access', secret_access_key: 'test-secret', region: 'us-east-1', force_path_style: 'true' } : protocol === 'webdav' ? { url: `http://127.0.0.1:${port}`, user: 'test-user', pass: 'test-password', vendor: 'other' } : { host: '127.0.0.1', port: String(port), user: 'test-user', pass: 'test-password' };
    const extras = [];
    if (protocol === 'sftp') {
      const key = path.join(directory, 'hostkey');
      execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', key]);
      const publicKey = (await fs.readFile(key + '.pub', 'utf8')).split(' ').slice(0, 2).join(' ');
      await fs.writeFile(path.join(directory, 'known_hosts'), `[127.0.0.1]:${port} ${publicKey}\n`);
      extras.push('--key', key);
    }
    server = await serve(protocol, remote, port, extras);
    const account = { id: 'network', provider: protocol, root: protocol === 's3' ? 'bucket' : '', config, name: 'Network test' };
    const remoteLocation = { side: 'remote', accountId: account.id, path: '' }, localLocation = { side: 'local', path: local };
    const listing = await engine.list(remoteLocation, [account]);
    assert.ok(listing.some(file => file.name === 'remote.txt'));
    assert.equal((await engine.preview(remoteLocation, 'remote.txt', [account])).content, `Hello from ${protocol}`);
    const queue = new Transfers(engine, () => [account], () => {});
    await queue.add({ source: localLocation, destination: remoteLocation, files: [{ name: 'local.txt', isDirectory: false, size: 10 }] });
    await queueDone(queue);
    assert.equal(await fs.readFile(path.join(storage, 'local.txt'), 'utf8'), `Upload using ${protocol}`);
    await queue.add({ source: remoteLocation, destination: localLocation, files: [listing.find(file => file.name === 'remote.txt')] });
    await queueDone(queue);
    assert.equal(await fs.readFile(path.join(local, 'remote.txt'), 'utf8'), `Hello from ${protocol}`);
    await assert.rejects(engine.changeFile('rename', remoteLocation, 'remote.txt', 'local.txt', [account]), /already exists/);
    await engine.changeFile('rename', remoteLocation, 'remote.txt', 'renamed.txt', [account]);
    assert.equal(await fs.readFile(path.join(storage, 'renamed.txt'), 'utf8'), `Hello from ${protocol}`);
    await assert.rejects(fs.lstat(path.join(storage, 'remote.txt')), { code: 'ENOENT' });
    await engine.changeFile('delete', remoteLocation, 'renamed.txt', null, [account]);
    await assert.rejects(fs.lstat(path.join(storage, 'renamed.txt')), { code: 'ENOENT' });
    await fs.mkdir(path.join(local, 'Folder', 'Nested'), { recursive: true });
    await fs.writeFile(path.join(local, 'Folder', 'Nested', 'inside.txt'), 'INSIDE');
    await queue.add({ source: localLocation, destination: remoteLocation, files: [{ name: 'Folder', isDirectory: true }] });
    await queueDone(queue);
    await engine.changeFile('rename', remoteLocation, 'Folder', 'Renamed folder', [account]);
    assert.equal(await fs.readFile(path.join(storage, 'Renamed folder', 'Nested', 'inside.txt'), 'utf8'), 'INSIDE');
    await engine.changeFile('delete', remoteLocation, 'Renamed folder', null, [account]);
    assert.ok(!(await engine.list(remoteLocation, [account])).some(f => f.name === 'Renamed folder'));
    if (protocol === 'sftp') {
      await fs.writeFile(path.join(directory, 'known_hosts'), '');
      await assert.rejects(engine.list(remoteLocation, [account]), /knownhosts|host key|known.host/i);
    }
  } finally {
    engine.stop();
    await Promise.all([...engine.children].map(child => once(child, 'close').catch(() => {})));
    if (server && server.exitCode === null) { server.kill('SIGTERM'); await once(server, 'close'); }
    await fs.rm(directory, { recursive: true, force: true });
  }
});
