const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { Updater } = require('../desktop/updater.cjs');
const { tempRoot } = require('./paths.cjs');

test('updates: streaming download validates size/hash and deletes corrupt temporary files', async () => {
  const directory = await fs.mkdtemp(path.join(tempRoot, 'jsi-update-test-'));
  const originalFetch = global.fetch;
  try {
    const updater = new Updater({ getPath: () => directory }, () => true, () => {});
    await fs.mkdir(updater.directory, { recursive: true });
    const bytes = Buffer.from('synthetic release payload');
    const asset = { name: 'synthetic.AppImage', size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
    global.fetch = async () => new Response(bytes);
    const result = await updater.download('https://example.invalid/fixture', asset);
    assert.deepEqual(await fs.readFile(result), bytes);
    await updater.verifyFile(result, asset);
    global.fetch = async () => new Response(Buffer.from('tampered payload'));
    await assert.rejects(updater.download('https://example.invalid/fixture', asset), /integrity/);
    assert.deepEqual((await fs.readdir(updater.directory)).filter(f => f.endsWith('.part')), []);
    assert.deepEqual(await fs.readFile(result), bytes);
    global.fetch = async () => new Response(Buffer.alloc(asset.size + 1));
    await assert.rejects(updater.download('https://example.invalid/fixture', asset), /size/);
    await fs.writeFile(result, Buffer.alloc(asset.size));
    await assert.rejects(updater.verifyFile(result, asset), /checksum/);
  } finally { global.fetch = originalFetch; await fs.rm(directory, { recursive: true, force: true }); }
});
