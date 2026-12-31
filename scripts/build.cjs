const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const source = read('Taiwanify.user.js');
const name = require.resolve('opencc-js');
const vendor = fs.readFileSync(name);
const upstreamRoot = path.resolve(path.dirname(name), '../..');
for (const [local, upstream] of [
  ['opencc-js-MIT.txt', 'LICENSE'],
  ['opencc-js-THIRD_PARTY_LICENSES.md', 'THIRD_PARTY_LICENSES.md'],
  ['opencc-data-Apache-2.0.txt', 'LICENSES/Apache-2.0.txt']
]) {
  if (!fs.readFileSync(path.join(root, 'licenses', local)).equals(fs.readFileSync(path.join(upstreamRoot, upstream)))) {
    throw Error('Upstream license mismatch: ' + local);
  }
}
const digest = crypto.createHash('sha256').update(vendor).digest('hex');
if (!source.includes('#sha256-' + digest)) throw Error('OpenCC integrity mismatch');
const [header, body] = source.split('// ==/UserScript==');
const license = ['licenses/opencc-js-MIT.txt','licenses/opencc-js-THIRD_PARTY_LICENSES.md','licenses/opencc-data-Apache-2.0.txt'].map(read).join('\n\n');
const bundled = header.replace(/^\/\/ @require.*\n/m,'').replace(/^\/\/ @license.*$/m,'// @license      MIT AND Apache-2.0')+'// ==/UserScript==\n'
  +'// Third-party notices follow.\n'+license.split('\n').map(x=>'// '+x).join('\n')+'\n'
  +'(() => { const module = {exports:{}}; const exports = module.exports;\n'
  +vendor.toString('utf8')+'\n; const OpenCC = module.exports;\n'+body+'\n})();\n';
fs.mkdirSync(path.join(root,'dist'),{recursive:true});
fs.writeFileSync(path.join(root,'dist','Taiwanify-2.3.0.user.js'),bundled);
console.log('Build verified: OpenCC SHA256 '+digest);
