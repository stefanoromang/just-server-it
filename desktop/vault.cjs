const fs = require('node:fs/promises');
const path = require('node:path');

class Vault {
  constructor(directory, encryption) { this.directory = directory; this.encryption = encryption; this.file = path.join(directory, 'accounts.vault'); this.accounts = []; this.pending = Promise.resolve(); }
  available() {
    return this.encryption.isEncryptionAvailable() && this.encryption.getSelectedStorageBackend?.() !== 'basic_text';
  }
  async load() {
    let data;
    try { data = await fs.readFile(this.file); }
    catch (error) { if (error.code === 'ENOENT') return []; throw error; }
    if (!this.available()) throw new Error('Unlock your system keychain to open saved accounts. On Linux, enable Secret Service or KWallet.');
    const accounts = JSON.parse(this.encryption.decryptString(data));
    if (!Array.isArray(accounts)) throw new Error('The account vault is invalid. It has not been changed.');
    this.accounts = accounts;
    return this.accounts;
  }
  async save(accounts) {
    // Serialize writes so a slower rename cannot resurrect a removed account.
    const saved = structuredClone(accounts.filter(a => a.remember));
    const work = this.pending.catch(() => {}).then(async () => {
      if (!this.available()) throw new Error('Secure storage is unavailable. Use a session-only connection instead.');
      await fs.mkdir(this.directory, { recursive: true, mode: 0o700 });
      const temp = `${this.file}.tmp`;
      await fs.writeFile(temp, this.encryption.encryptString(JSON.stringify(saved)), { mode: 0o600 });
      await fs.rename(temp, this.file);
      this.accounts = saved;
    });
    this.pending = work;
    return work;
  }
}
module.exports = { Vault };
