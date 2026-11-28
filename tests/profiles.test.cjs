const { test } = require('node:test');
const assert = require('node:assert/strict');
const plist = require('plist');
const { importProfile } = require('../desktop/profiles.cjs');

test('pass 4: imports Cyberduck bookmark settings, never embedded credentials', () => {
  const profile = importProfile(plist.build({ Protocol: 'sftp', Hostname: '192.0.2.12', Username: 'stefano', Port: 2222, Nickname: 'Studio', Path: '/projects', Password: 'DO-NOT-IMPORT', Script: 'DO-NOT-RUN' }));
  assert.deepEqual(profile.config, { host: '192.0.2.12', user: 'stefano', port: '2222' });
  assert.equal(profile.root, '/projects'); assert.equal(profile.name, 'Studio');
  assert.equal(JSON.stringify(profile).includes('DO-NOT'), false);
});
test('pass 4: custom S3 profiles map endpoints and regions without claiming vendor property support', () => {
  const profile = importProfile(plist.build({ Protocol: 's3', Description: 'My storage', 'Default Hostname': 's3.example.com', Region: 'eu-west-1', Properties: { 'custom.script': 'ignored' } }));
  assert.equal(profile.config.endpoint, 'https://s3.example.com');
  assert.equal(profile.config.region, 'eu-west-1');
  assert.match(profile.notice, /vendor-specific/);
});
test('pass 4: malformed, unsupported and entity-bearing profiles are rejected', () => {
  assert.throws(() => importProfile('<!DOCTYPE x [<!ENTITY evil SYSTEM "file:///etc/passwd">]><plist/>'), /entities/);
  assert.throws(() => importProfile(plist.build({ Protocol: 'unknown' })), /not supported/);
  assert.throws(() => importProfile(plist.build({ Protocol: 'sftp', Path: '../escape' })), /relative remote path/);
});
test('official Cloudflare profile selects R2 even before an account hostname is supplied', () => {
  const profile = importProfile(plist.build({ Protocol: 's3', Vendor: 's3-cloudflare-r2', 'Default Hostname': '', Region: 'wnam', Description: 'Cloudflare R2 Storage (S3)' }));
  assert.equal(profile.provider, 'r2');
  assert.equal(profile.config.endpoint, undefined);
  assert.equal(profile.config.region, undefined);
});
