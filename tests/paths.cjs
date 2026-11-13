const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const preferred = '/private/var/folders/sc/gbz1866d7b30rzfgf283fcj00000gn/T/opencode';
const tempRoot = process.env.OPENCODE_TMP_DIR || (fs.existsSync(preferred) ? preferred : os.tmpdir());
const platform = process.platform === 'darwin' ? 'mac' : process.platform === 'win32' ? 'win' : 'linux';
const binary = path.resolve('engine', `${platform}-${process.arch}`, process.platform === 'win32' ? 'rclone.exe' : 'rclone');
module.exports = { tempRoot, binary };
