const { spawn } = require('node:child_process');
const { once } = require('node:events');
const path = require('node:path');
const { stripVTControlCharacters } = require('node:util');

(async () => {
  const url = 'http://127.0.0.1:5181';
  const server = spawn(process.execPath, [path.join(path.dirname(require.resolve('vite/package.json')), 'bin/vite.js'), '--host', '127.0.0.1', '--port', '5181', '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'] });
  const stopped = new Promise(resolve => server.once('close', resolve));
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => { server.kill(); reject(new Error('Preview server did not start within 30 seconds.')); }, 30000);
      let output = '';
      const finish = error => { clearTimeout(timer); error ? reject(error) : resolve(); };
      server.stdout.on('data', chunk => { process.stdout.write(chunk); output = (output + chunk).slice(-16000); if (stripVTControlCharacters(output).includes('Local:')) finish(); });
      server.stderr.on('data', chunk => process.stderr.write(chunk));
      server.once('error', finish);
      server.once('close', code => finish(new Error(`Preview server exited before tests: ${code}`)));
    });
    for (const file of ['browser.cjs', 'features-browser.cjs', 'aurora-browser.cjs', 'review-regressions.cjs']) {
      const test = spawn(process.execPath, [path.join('tests', file)], { stdio: 'inherit', env: { ...process.env, TARGET_URL: url } });
      const [code] = await once(test, 'close');
      if (code !== 0) throw new Error(`${file} failed with exit code ${code}`);
    }
  } finally { if (server.exitCode === null && server.signalCode === null) server.kill('SIGTERM'); await stopped; }
})().catch(error => { console.error(error); process.exitCode = 1; });
