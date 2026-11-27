const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');

(async () => {
  const folder = path.resolve(process.env.JSS_SCREENSHOT_DIR || 'docs/screenshots'); await fs.mkdir(folder, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: false });
  try {
    for (const name of ['workspace-dark.png', 'connections.png', 'creator-story.png', 'workspace-light.png', 'quick-actions.png']) {
      if (await fs.access(path.join(folder, name)).then(() => true, () => false)) throw new Error(`Screenshot already exists: ${name}. Choose a new output directory or explicitly archive the old gallery before recapturing.`);
    }
    const page = await browser.newPage({ viewport: { width: 1600, height: 1120 }, deviceScaleFactor: 1 });
    await page.goto(process.env.TARGET_URL || 'http://127.0.0.1:5181');
    await page.locator('.file-row').first().waitFor();
    await page.evaluate(() => { localStorage.setItem('jsi-theme', 'dark'); localStorage.setItem('jsi-color-theme', 'aurora'); });
    await page.reload(); await page.locator('.file-row').first().waitFor();
    await page.screenshot({ path: path.join(folder, 'workspace-dark.png'), fullPage: true });
    await page.getByRole('button', { name: 'Connections', exact: true }).click();
    await page.screenshot({ path: path.join(folder, 'connections.png'), fullPage: true });
    await page.getByRole('button', { name: 'Why we built it', exact: true }).click();
    await page.screenshot({ path: path.join(folder, 'creator-story.png'), fullPage: true });
    await page.getByRole('button', { name: 'Files', exact: true }).click();
    await page.getByRole('button', { name: 'Switch to light mode', exact: true }).click();
    await page.screenshot({ path: path.join(folder, 'workspace-light.png'), fullPage: true });
    await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
    await page.getByRole('button', { name: 'Quick actions', exact: true }).click();
    await page.screenshot({ path: path.join(folder, 'quick-actions.png'), fullPage: true });
    console.log('Saved 5 real app screenshots using clearly labeled sample data.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
