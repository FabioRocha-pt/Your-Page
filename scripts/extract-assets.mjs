import { readFileSync, writeFileSync } from 'node:fs';

const html = readFileSync('legacy/yourpage_landing_v3_standalone.html', 'utf8');
const re = /class="(?:panel|shot) ([a-z0-9]+)"><img src="data:image\/webp;base64,([A-Za-z0-9+/=]+)"/g;
const seen = new Map();
let m, n = 0;
while ((m = re.exec(html))) {
  const [, name, b64] = m;
  const buf = Buffer.from(b64, 'base64');
  const hash = buf.length;
  const file = `public/shots/${name}.webp`;
  writeFileSync(file, buf);
  seen.set(name, hash);
  n++;
}
console.log(`wrote ${n} files`);
for (const [k, v] of seen) console.log(' ', k, (v / 1024).toFixed(0) + 'KB');
