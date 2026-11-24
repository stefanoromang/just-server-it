const { execFileSync } = require('node:child_process');
const path = require('node:path');
const pkg = require('../package.json');
const app = path.resolve(pkg.build.directories.output, `mac${process.arch === 'arm64' ? '-arm64' : ''}`, 'JUST SERVER SERVICE.app');
execFileSync('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', app], { stdio: 'inherit' });
