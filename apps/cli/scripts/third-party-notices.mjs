// Writes THIRD_PARTY_NOTICES.txt for every package bundled into dist/standards.js (from tsup's metafile).
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const metafile = 'dist/metafile-esm.json';
const inputs = Object.keys(JSON.parse(readFileSync(metafile, 'utf8')).inputs);
const roots = new Set();
for (const input of inputs) {
  const match = /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(input);
  if (match) roots.add(match[1]);
}

const notices = [...roots]
  .map((root) => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    const licenseFile = readdirSync(root).find(f => /^licen[sc]e/i.test(f));
    const text = licenseFile ? readFileSync(join(root, licenseFile), 'utf8').trim() : `License: ${pkg.license}`;
    return { id: `${pkg.name}@${pkg.version}`, license: pkg.license, text };
  })
  .sort((a, b) => a.id.localeCompare(b.id));

const header = `@rorix/standards bundles the following third-party packages.\n${notices.map(n => `- ${n.id} (${n.license})`).join('\n')}\n`;
writeFileSync('THIRD_PARTY_NOTICES.txt', [header, ...notices.map(n => `${'='.repeat(72)}\n${n.id}\n${'='.repeat(72)}\n${n.text}\n`)].join('\n'));
if (existsSync(metafile)) rmSync(metafile);
console.log(`THIRD_PARTY_NOTICES.txt: ${String(notices.length)} packages`);
