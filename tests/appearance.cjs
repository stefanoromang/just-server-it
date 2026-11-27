const assert = require('node:assert/strict');

module.exports = async function checkAppearance(page) {
  assert.equal(await page.title(), 'JUST SERVER SERVICE');
  assert.ok(await page.getByRole('link', { name: 'JUST SERVER SERVICE workspace' }).isVisible());
  await page.getByRole('button', { name: 'Preferences', exact: true }).click();
  const colors = page.getByRole('combobox', { name: 'Color theme', exact: true });
  assert.deepEqual(await colors.locator('option').allTextContents(), ['Aurora', 'Forest', 'Ocean', 'Violet', 'Amber', 'Graphite']);
  const accents = new Set();
  for (const color of ['aurora', 'forest', 'ocean', 'violet', 'amber', 'graphite']) {
    await colors.selectOption(color);
    for (const mode of ['light', 'dark']) {
      await page.getByRole('combobox', { name: 'Appearance', exact: true }).selectOption(mode);
      assert.equal(await page.locator('html').getAttribute('data-theme'), mode);
      assert.equal(await page.locator('html').getAttribute('data-color'), color);
      const result = await page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        const sample = document.createElement('span');
        document.body.append(sample);
        const rgb = token => { sample.style.color = root.getPropertyValue(token); return getComputedStyle(sample).color.match(/[\d.]+/g).slice(0, 3).map(Number); };
        const luminance = value => value.map(n => n / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4).reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0);
        const contrast = (a, b) => { const x = luminance(rgb(a)), y = luminance(rgb(b)); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
        const ratios = [['--text', '--bg'], ['--text', '--surface'], ['--subtle', '--surface'], ['--muted', '--sidebar'], ['--muted', '--surface'], ['--on-accent', '--accent'], ['--accent', '--accent-wash'], ['--on-toast', '--toast']].map(([a, b]) => ({ pair: `${a}/${b}`, ratio: contrast(a, b) }));
        const accent = rgb('--accent').join(','); sample.remove();
        return { ratios, accent, scheme: root.colorScheme };
      });
      assert.equal(result.scheme, mode);
      for (const { pair, ratio } of result.ratios) assert.ok(ratio >= 4.5, `${color}/${mode} ${pair} contrast ${ratio.toFixed(2)} < 4.5`);
      if (mode === 'light') accents.add(result.accent);
    }
  }
  assert.equal(accents.size, 6, 'Each color theme has a distinct accent');
  await colors.selectOption('ocean');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  assert.equal(await page.locator('html').getAttribute('data-color'), 'ocean');
  await page.getByRole('button', { name: 'Preferences', exact: true }).click();
  assert.equal(await colors.inputValue(), 'ocean');
  assert.equal(await page.getByRole('combobox', { name: 'Appearance', exact: true }).inputValue(), 'light');
  await page.keyboard.press('Escape');
  console.log('PASS: stable app identity, six themes in both modes, text/button contrast, mode toggle preserves color');
};
