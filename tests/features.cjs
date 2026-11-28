const assert = require('node:assert/strict');

module.exports = async function features(page) {
  const local = () => page.locator('[data-pane="local"]');
  const remote = () => page.locator('[data-pane="remote"]');
  await page.getByRole('combobox', { name: 'Filter by file type' }).selectOption('folders');
  assert.equal(await local().locator('.file-row').count(), 4);
  await page.getByRole('combobox', { name: 'Filter by file type' }).selectOption('code');
  assert.equal(await local().locator('.file-row').count(), 1);
  await page.getByRole('combobox', { name: 'Filter by file type' }).selectOption('all');

  const remoteNames = await remote().locator('.file-row').evaluateAll(rows => rows.map(row => row.dataset.file));
  await page.getByRole('button', { name: 'Sort local by size' }).click();
  assert.deepEqual(await remote().locator('.file-row').evaluateAll(rows => rows.map(row => row.dataset.file)), remoteNames);
  const largeFirst = await local().locator('.file-row').evaluateAll(rows => rows.map(row => row.dataset.file));
  await page.getByRole('button', { name: 'Sort local by size, descending', exact: true }).click();
  assert.notDeepEqual(await local().locator('.file-row').evaluateAll(rows => rows.map(row => row.dataset.file)), largeFirst);
  await page.getByRole('button', { name: 'Sort local by name', exact: true }).click();
  await local().getByRole('button', { name: 'Invert selection', exact: true }).click();
  assert.equal(await local().locator('.file-row.selected').count(), 9);
  assert.match(await local().locator('.selection-tools').textContent(), /9 selected.*folder contents/);
  await local().getByRole('button', { name: 'Invert selection', exact: true }).click();
  assert.equal(await local().locator('.file-row.selected').count(), 0);

  await local().getByRole('button', { name: 'Design', exact: true }).click();
  await local().getByRole('button', { name: 'Project notes.md', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Back in local pane', exact: true }).click();
  await local().getByRole('button', { name: 'Design', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Forward in local pane', exact: true }).click();
  await local().getByRole('button', { name: 'Project notes.md', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Bookmark local folder' }).click();
  await page.getByLabel('Bookmark name').fill('Design shortcut');
  await page.getByRole('button', { name: 'Save bookmark', exact: true }).click();
  await page.getByRole('button', { name: 'Bookmarks', exact: true }).click();
  await page.getByRole('heading', { name: 'Design shortcut', exact: true }).waitFor();
  assert.equal(await page.locator('.file-workspace').count(), 0);
  await page.getByRole('button', { name: 'Open folder', exact: true }).click();
  await local().getByRole('button', { name: 'Project notes.md', exact: true }).waitFor();
  await local().getByRole('button', { name: 'Project notes.md', exact: true }).click();
  await page.getByRole('button', { name: 'Preview text', exact: true }).click();
  assert.match(await page.locator('.text-preview').textContent(), /sample content/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Back in local pane', exact: true }).click();
  await local().getByRole('button', { name: 'Design', exact: true }).waitFor();

  await local().getByRole('checkbox', { name: 'Select Brand guidelines.pdf', exact: true }).check();
  await page.getByRole('button', { name: 'Upload selected local files' }).click();
  await page.getByRole('heading', { name: 'Review your transfer' }).waitFor();
  assert.match(await page.locator('.review-list').textContent(), /Skip · name exists/);
  assert.equal(await page.getByRole('button', { name: 'Copy 0 items' }).isDisabled(), true);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await local().getByRole('checkbox', { name: 'Select Brand guidelines.pdf', exact: true }).uncheck();
  await local().getByRole('checkbox', { name: 'Select Launch checklist.md', exact: true }).check();
  await page.getByRole('button', { name: 'Upload selected local files' }).click();
  await page.getByRole('button', { name: 'Copy 1 item', exact: true }).click();
  await remote().getByRole('button', { name: 'Launch checklist.md', exact: true }).waitFor();

  await page.getByRole('button', { name: 'Connections', exact: true }).click();
  assert.equal(await page.locator('.file-workspace').count(), 0);
  await page.locator('.connection-card').filter({ has: page.getByRole('heading', { name: 'Studio storage', exact: true }) }).getByRole('button', { name: 'Manage', exact: true }).click();
  await page.getByRole('button', { name: 'Rename connection', exact: true }).click();
  await page.getByLabel('Connection name').fill('Studio archive');
  await page.getByRole('button', { name: 'Save name', exact: true }).click();
  await page.locator('.connection-card').getByRole('heading', { name: 'Studio archive', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Transfers', exact: true }).click();
  assert.equal(await page.locator('.file-workspace').count(), 0);
  await page.getByRole('button', { name: 'Retry failed', exact: true }).waitFor();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export report', exact: true }).click();
  const download = await downloadPromise;
  assert.match(download.suggestedFilename(), /activity\.json$/);
  const stream = await download.createReadStream(); let report = '';
  for await (const chunk of stream) report += chunk;
  const parsed = JSON.parse(report); assert.equal(parsed.transfers.length, 1);
  assert.equal(report.includes('s3.eu-west-1'), false); assert.equal(report.includes('/Users/'), false);
  await download.delete();

  await page.getByRole('button', { name: 'Bookmarks', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Bookmarks', exact: true }).click();
  await page.getByRole('heading', { name: 'Design shortcut', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Remove bookmark Design shortcut' }).click();
  assert.equal(await page.locator('.bookmark-card').count(), 0);
  await page.getByRole('button', { name: 'New connection', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Find a storage service' }).fill('SFTP');
  assert.equal(await page.locator('.provider-option:visible').count(), 1);
  await page.getByLabel('Connection name').fill('Keep my draft');
  await page.getByRole('searchbox', { name: 'Find a storage service' }).fill('');
  await page.getByRole('button', { name: 'Amazon S3', exact: true }).click();
  await page.getByRole('button', { name: 'SFTP / SSH', exact: true }).click();
  assert.equal(await page.getByLabel('Connection name').inputValue(), 'Keep my draft');
  await page.keyboard.press('Escape');
  for (const section of ['Connections', 'Bookmarks', 'Transfers']) {
    for (const width of [1440, 768, 375]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.getByRole('button', { name: section, exact: true }).click();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${section} overflow at ${width}px`);
    }
  }
  console.log('PASS: all ten feature workflows, distinct sections, bookmark persistence and provider draft retention');
};
