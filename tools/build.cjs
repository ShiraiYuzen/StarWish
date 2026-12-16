'use strict';
// Run from any directory with "node /path/to/StarWish/tools/build.cjs".
// --check reads and compares the generated files without changing them.
const fs = require('node:fs');
const path = require('node:path');
const project = path.resolve(__dirname, '..');
const here = name => path.join(project, name);
const {files, build} = require('./bundle.js');
const score = require('../music/score.js')();
const makeMidi = require('../music/midi.js');
const check = process.argv.includes('--check');
const input = {};
for (const name of files) {
  const bytes = fs.readFileSync(here(name));
  input[name] = name.endsWith('.webp') ?
    'data:image/webp;base64,' + bytes.toString('base64') : bytes.toString('utf8');
}
const html = Buffer.from(build(input), 'utf8');
const midi = Buffer.from(makeMidi(score));
const output = [['星愿圣诞树.html', html], ['music/Christmas.mid', midi]];
if (check) {
  for (const [name, bytes] of output) {
    if (!fs.readFileSync(here(name)).equals(bytes)) {
      throw Error('构建结果已更改，请执行 node tools/build.cjs 更新 ' + name);
    }
    console.log('已核对', name, bytes.length, '字节');
  }
} else {
  const page = here(output[0][0]);
  if (fs.existsSync(page) && !fs.readFileSync(page,'utf8').slice(0,180000).includes('"mode":"template"')) {
    throw Error('现有 HTML 可能含有照片，请先将它改名或另存到其他位置。');
  }
  for (const [name, bytes] of output) {
    fs.writeFileSync(here(name), bytes);
    console.log('已生成', here(name), bytes.length, '字节');
  }
}
console.log(score.parts.length, '个声部，', score.bars.length, '小节，', score.duration.toFixed(2), '秒');
