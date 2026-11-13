const { randomBytes, createHash } = require('node:crypto');
const nacl = require('tweetnacl');

// rclone's documented config format: SHA-256-derived key + XSalsa20-Poly1305 secretbox.
function encryptedConfig(config, password) {
  const plaintext = Buffer.from('[jsi]\n' + Object.entries(config).map(([key, value]) => {
    if (!/^[a-z_]+$/.test(key) || /[\r\n\0]/.test(String(value))) throw new Error('Invalid OAuth configuration field.');
    return `${key} = ${value}`;
  }).join('\n') + '\n');
  const key = createHash('sha256').update(`[${password}][rclone-config]`).digest();
  const nonce = randomBytes(24);
  const ciphertext = nacl.secretbox(plaintext, nonce, key);
  plaintext.fill(0); key.fill(0);
  return '# Encrypted rclone configuration File\n\nRCLONE_ENCRYPT_V0:\n' + Buffer.concat([nonce, Buffer.from(ciphertext)]).toString('base64');
}
module.exports = { encryptedConfig };
