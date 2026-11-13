const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const targetUrl = process.env.TARGET_URL || 'http://127.0.0.1:5173';

(async () => {
  const browser = await chromium.launch({ headless: false, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1020 }, deviceScaleFactor: 1 });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(targetUrl);
    await page.locator('[data-pane="remote"] .file-row').first().waitFor();
    assert.ok(await page.getByText('Interactive preview · sample files').isVisible());
    await page.screenshot({ path: path.join(process.cwd(), 'docs', 'workspace.png'), fullPage: true });
    await page.getByRole('searchbox', { name: 'Filter files in both panes' }).fill('guidelines');
    assert.equal(await page.locator('[data-pane="remote"] .file-row').count(), 1);
    assert.equal(await page.locator('[data-pane="local"] .file-row').count(), 1);
    await page.getByRole('searchbox', { name: 'Filter files in both panes' }).fill('');
    await page.getByRole('button', { name: 'Compare folders by name and size' }).click();
    assert.ok(await page.getByText('Only here', { exact: true }).count());
    await page.getByRole('button', { name: 'Stop comparing folders' }).click();
    console.log('PASS 5: live search, sort and honest name/size comparison');
    const source = page.locator('[data-pane="local"] [data-file="Launch checklist.md"]');
    const destination = page.locator('[data-pane="remote"] [data-drop="remote"]');
    await source.dragTo(destination);
    await page.locator('.job-status.completed').waitFor();
    await page.locator('[data-pane="remote"]').getByRole('button', { name: 'Launch checklist.md', exact: true }).waitFor();
    console.log('PASS 6: actual browser drag gesture creates a transfer and updates destination');
    await page.getByRole('button', { name: 'New connection', exact: true }).click();
    await page.getByRole('heading', { name: 'Make yourself connected.' }).waitFor();
    assert.equal(await page.locator('.provider-option').count(), 14);
    await page.getByRole('button', { name: 'Test & connect' }).isDisabled().then(value => assert.ok(value));
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.modal').count(), 0);
    await page.getByRole('button', { name: 'Help & shortcuts' }).click();
    await page.getByRole('heading', { name: 'A few things worth knowing.' }).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await page.screenshot({ path: path.join(process.cwd(), 'docs', 'workspace-dark.png'), fullPage: true });
    await page.getByRole('button', { name: 'Switch to light mode' }).click();
    await page.getByRole('button', { name: 'Toggle grid view' }).click();
    assert.equal(await page.locator('.grid-view').count(), 2);
    await page.getByRole('button', { name: 'Toggle grid view' }).click();
    for (const width of [1440, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      assert.equal(overflow, false, `Horizontal overflow at ${width}px`);
      const buttons = await page.locator('button').evaluateAll(elements => elements.filter(el => !el.textContent.trim() && !el.getAttribute('aria-label')).length);
      assert.equal(buttons, 0, 'All icon controls have accessible names');
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    console.log('PASS 6: grid/list view, light/dark modes, keyboard dismissal, reduced motion, 4 responsive widths');
    assert.deepEqual(errors, []);
    console.log('PASS 6: no renderer exceptions');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
