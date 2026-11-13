const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createCipheriv, createDecipheriv, randomBytes } = require('node:crypto');
const { Vault } = require('../desktop/vault.cjs');
const { tempRoot } = require('./paths.cjs');
const key = randomBytes(32);
const encryption = {
  isEncryptionAvailable: () => true,
  encryptString(value) { const iv = randomBytes(12); const cipher = createCipheriv('aes-256-gcm', key, iv); const data = Buffer.concat([cipher.update(value), cipher.final()]); return Buffer.concat([iv, cipher.getAuthTag(), data]); },
  decryptString(data) { const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12)); decipher.setAuthTag(data.subarray(12, 28)); return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString(); }
};
test('pass 2: vault encrypts secrets, excludes session accounts and survives restart', async () => {
  const directory = await fs.mkdtemp(path.join(tempRoot, 'jsi-vault-'));
  try {
    const vault = new Vault(directory, encryption);
    const accounts = [{ id: 'a', remember: true, password: 'never-plain-text' }, { id: 'b', remember: false }];
    await vault.save(accounts);
    assert.equal((await fs.readFile(vault.file)).includes(Buffer.from('never-plain-text')), false);
    assert.deepEqual(await new Vault(directory, encryption).load(), [accounts[0]]);
    await Promise.all([vault.save(accounts), vault.save([])]);
    assert.deepEqual(await vault.load(), []);
    const insecure = new Vault(directory, { ...encryption, getSelectedStorageBackend: () => 'basic_text' });
    await assert.rejects(insecure.load(), /keychain/);
    await assert.rejects(insecure.save(accounts), /Secure storage/);
  } finally { await fs.rm(directory, { recursive: true, force: true }); }
});
test('pass 2: corrupted vault is never silently replaced', async () => {
  const directory = await fs.mkdtemp(path.join(tempRoot, 'jsi-vault-'));
  try {
    const vault = new Vault(directory, encryption);
    await fs.writeFile(vault.file, 'corrupted-data');
    await assert.rejects(vault.load());
    assert.equal(await fs.readFile(vault.file, 'utf8'), 'corrupted-data');
  } finally { await fs.rm(directory, { recursive: true, force: true }); }
});
