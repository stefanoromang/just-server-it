const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: process.env.CI === 'true' });
  try {
    async function fixture() {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
      const errors = []; page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => {
        const file = (name, size = 5, isDirectory = false) => ({ name, size, isDirectory, modified: '2026-11-27' });
        const accounts = ['A', 'B'].map(id => ({ id, name: `Server ${id}`, provider: 'local', protocol: 'Local folder', root: `/server-${id}` }));
        window.reviewFixture = {
          requests: [], pending: {}, deferred: [], failures: [],
          folders: {
            'local:/root': [file('Folder', 0, true), file('report.txt')],
            'local:/root/Folder': [file('report.txt', 9)],
            'local:/external': [file('external.txt')],
            'remote:A:': [file('report.txt')], 'remote:B:': [file('other.txt')],
          },
        };
        window.serverIt = {
          onTransfers(callback) { window.reviewFixture.emitTransfers = callback; },
          pathForFile() { return '/external/external.txt'; },
          async invoke(method, payload) {
            const fixture = window.reviewFixture;
            fixture.requests.push({ method, payload: structuredClone(payload) });
            if (method === 'bootstrap') return { ok: true, data: { accounts, providers: [], home: '/root', localPath: '/root', platform: 'darwin', engine: 'test engine', secureStorage: false, transfers: { jobs: [], paused: false }, mounts: [], version: 'test' } };
            if (method === 'connect') return { ok: true, data: accounts.find(account => account.id === payload) };
            if (method === 'list') {
              const key = `${payload.side}:${payload.side === 'remote' ? payload.accountId + ':' : ''}${payload.path}`;
              if (fixture.deferred.includes(key)) await new Promise(resolve => { fixture.pending[key] = () => { fixture.deferred = fixture.deferred.filter(value => value !== key); delete fixture.pending[key]; resolve(); }; });
              if (fixture.failures.includes(key)) return { ok: false, error: 'Simulated listing failure' };
              return { ok: true, data: structuredClone(fixture.folders[key] || []) };
            }
            return { ok: true, data: true };
          },
        };
      });
      await page.goto(process.env.TARGET_URL || 'http://127.0.0.1:5181');
      await page.locator('#modal-root').getByRole('button', { name: /Server A/ }).click();
      await page.locator('[data-pane="remote"] .file-row').waitFor();
      return { page, errors };
    }

    async function run(name, test) {
      const { page, errors } = await fixture();
      try { await test(page); assert.deepEqual(errors, []); console.log(`PASS: ${name}`); }
      finally { await page.close(); }
    }

    await run('navigation clears stale rows and does not mutate the wrong folder', async page => {
      const local = page.locator('[data-pane="local"]');
      await page.evaluate(() => window.reviewFixture.deferred.push('local:/root/Folder'));
      await local.getByRole('button', { name: 'Folder', exact: true }).click();
      await page.waitForFunction(() => Boolean(window.reviewFixture.pending['local:/root/Folder']));
      assert.equal(await local.getByRole('button', { name: 'Actions for report.txt', exact: true }).count(), 0, 'Old rows must not be actionable at a new path');
      assert.equal(await page.getByRole('button', { name: 'Upload selected local files' }).isDisabled(), true);
      await page.evaluate(() => window.reviewFixture.pending['local:/root/Folder']());
      await local.getByRole('button', { name: 'report.txt', exact: true }).waitFor();
      await local.getByRole('button', { name: 'Actions for report.txt', exact: true }).click();
      assert.equal(await page.locator('.account-details dd').first().textContent(), '/root/Folder/report.txt');
      await page.getByRole('button', { name: 'Delete', exact: true }).click();
      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
      await local.getByRole('button', { name: 'Actions for report.txt', exact: true }).click();
      await page.getByRole('button', { name: 'Rename', exact: true }).click();
      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
      assert.equal(await page.evaluate(() => window.reviewFixture.requests.some(request => ['delete', 'rename'].includes(request.method))), false);
    });

    await run('out-of-order navigation cannot restore an old listing', async page => {
      await page.evaluate(() => window.reviewFixture.deferred.push('local:/root/Folder'));
      await page.locator('[data-pane="local"]').getByRole('button', { name: 'Folder', exact: true }).click();
      await page.waitForFunction(() => Boolean(window.reviewFixture.pending['local:/root/Folder']));
      await page.getByRole('button', { name: 'Go up in local pane' }).click();
      await page.locator('[data-pane="local"]').getByRole('button', { name: 'Folder', exact: true }).waitFor();
      await page.evaluate(() => window.reviewFixture.pending['local:/root/Folder']());
      assert.equal(await page.locator('[data-pane="local"] .file-size').last().textContent(), '5 B');
      assert.equal(await page.locator('[data-pane="local"] .path').textContent(), 'Home');
    });

    await run('HTML-like remote names remain text in paths and transfer review', async page => {
      const name = '<input placeholder="Injected by folder"> & "quoted"';
      await page.evaluate(name => { window.reviewFixture.folders['remote:A:'] = [{ name, size: 0, isDirectory: true }]; window.reviewFixture.folders[`remote:A:${name}`] = [{ name: 'unique.txt', size: 5, isDirectory: false }]; }, name);
      await page.getByRole('button', { name: 'Refresh remote pane' }).click();
      await page.locator('[data-pane="remote"]').getByRole('button', { name, exact: true }).click();
      await page.locator('[data-pane="remote"]').getByRole('button', { name: 'unique.txt', exact: true }).waitFor();
      assert.equal(await page.locator('.path input').count(), 0);
      assert.equal(await page.locator('[data-pane="remote"] .path').textContent(), `/server-A / ${name}`);
      await page.locator('[data-pane="remote"]').getByRole('checkbox', { name: 'Select unique.txt', exact: true }).check();
      await page.getByRole('button', { name: 'Download selected remote files' }).click();
      await page.getByRole('heading', { name: 'Review your transfer' }).waitFor();
      assert.equal(await page.locator('.modal-intro input').count(), 0);
      assert.match(await page.locator('.modal-intro').textContent(), /Server A/);
      assert.ok((await page.locator('.modal-intro').textContent()).includes(name));
    });

    await run('external drop keeps its original server even if selection changes', async page => {
      await page.evaluate(() => window.reviewFixture.deferred.push('local:/external'));
      await page.locator('[data-pane="remote"] [data-drop]').evaluate(element => {
        const dataTransfer = new DataTransfer(); dataTransfer.items.add(new File(['test'], 'external.txt'));
        element.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer }));
      });
      await page.waitForFunction(() => Boolean(window.reviewFixture.pending['local:/external']));
      await page.locator('.connection[data-id="B"]').click();
      await page.locator('[data-pane="remote"]').getByRole('heading', { name: 'Server B', exact: true }).waitFor();
      const requestStart = await page.evaluate(() => window.reviewFixture.requests.length);
      await page.evaluate(() => window.reviewFixture.pending['local:/external']());
      await page.getByRole('heading', { name: 'Review your transfer' }).waitFor();
      assert.deepEqual(await page.evaluate(start => window.reviewFixture.requests.slice(start).filter(request => request.method === 'list' && request.payload.side === 'remote').map(request => request.payload.accountId), requestStart), ['A']);
      assert.match(await page.locator('.modal-intro').textContent(), /Server A/);
      assert.ok((await page.locator('.modal-intro').textContent()).includes('/server-A'));
      await page.getByRole('button', { name: 'Copy 1 item', exact: true }).click();
      await page.waitForFunction(() => window.reviewFixture.requests.some(request => request.method === 'transfer'));
      assert.deepEqual(await page.evaluate(() => window.reviewFixture.requests.find(request => request.method === 'transfer').payload.destination), { side: 'remote', accountId: 'A', path: '' });
    });

    await run('one-sided refresh redraws both differences panes', async page => {
      const search = page.getByRole('searchbox', { name: 'Filter files in both panes' });
      await search.fill('report');
      await page.getByRole('button', { name: 'Differences only', exact: true }).click();
      assert.equal(await page.locator('.file-row').count(), 0);
      await page.evaluate(() => { window.reviewFixture.folders['local:/root'][1].size = 9; });
      await page.getByRole('button', { name: 'Refresh local pane' }).click();
      await page.waitForFunction(() => document.querySelector('[data-pane="local"] .file-size')?.textContent === '9 B');
      assert.equal(await page.locator('[data-pane="remote"] .file-row').count(), 1);
      await page.evaluate(() => { window.reviewFixture.folders['local:/root'][1].size = 5; });
      await page.getByRole('button', { name: 'Refresh local pane' }).click();
      await page.waitForFunction(() => document.querySelector('[data-pane="local"] [aria-busy]')?.getAttribute('aria-busy') === 'false');
      assert.equal(await page.locator('.file-row').count(), 0);
    });

    for (const first of ['local', 'remote']) await run(`comparison settles correctly when ${first} listing finishes first`, async page => {
      await page.getByRole('searchbox', { name: 'Filter files in both panes' }).fill('report');
      await page.getByRole('button', { name: 'Compare folders by name and size' }).click();
      await page.evaluate(() => { window.reviewFixture.folders['local:/root'][1].size = 9; window.reviewFixture.deferred.push('local:/root', 'remote:A:'); });
      await page.getByRole('button', { name: 'Refresh both panes' }).click();
      await page.waitForFunction(() => Object.keys(window.reviewFixture.pending).length === 2);
      await page.evaluate(first => window.reviewFixture.pending[first === 'local' ? 'local:/root' : 'remote:A:'](), first);
      await page.waitForFunction(first => document.querySelector(`[data-pane="${first}"] [aria-busy]`)?.getAttribute('aria-busy') === 'false', first);
      await page.evaluate(first => window.reviewFixture.pending[first === 'local' ? 'remote:A:' : 'local:/root'](), first);
      await page.waitForFunction(() => [...document.querySelectorAll('[aria-busy]')].every(el => el.getAttribute('aria-busy') === 'false'));
      assert.equal(await page.getByText('Different size', { exact: true }).count(), 2);
    });

    await run('a failed listing does not falsely hide the other pane as matching', async page => {
      await page.getByRole('searchbox', { name: 'Filter files in both panes' }).fill('report');
      await page.getByRole('button', { name: 'Differences only', exact: true }).click();
      await page.evaluate(() => window.reviewFixture.failures.push('local:/root'));
      await page.getByRole('button', { name: 'Refresh local pane' }).click();
      await page.getByText('Simulated listing failure', { exact: true }).waitFor();
      assert.equal(await page.locator('[data-pane="remote"] .file-row').count(), 1);
    });
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
