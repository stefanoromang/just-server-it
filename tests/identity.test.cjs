const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('the new app has its own package, storage identity and no inherited release channel', () => {
  const root = path.join(__dirname, '..');
  const pkg = require('../package.json');
  assert.equal(pkg.name, 'just-server-service');
  assert.equal(pkg.build.productName, 'JUST SERVER SERVICE');
  assert.equal(pkg.build.appId, 'com.collectiviq.justserverservice');
  const main = fs.readFileSync(path.join(root, 'desktop/main.cjs'), 'utf8');
  assert.match(main, /app\.getPath\('appData'\), 'JUST SERVER SERVICE'/);
  assert.doesNotMatch(main, /require\('\.\/updater\.cjs'\)|new Updater|JSI_TEST_DATA/);
  assert.equal(fs.existsSync(path.join(root, 'desktop/update-public-key.pem')), false);
  assert.equal(fs.existsSync(path.join(root, 'desktop/updater.cjs')), false);
});
