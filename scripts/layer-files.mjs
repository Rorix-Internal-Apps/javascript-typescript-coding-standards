// Builds a framework package's vscode/*.json and editorconfig from its parent standards package,
// plus optional additions in vscode-overrides/*.json (package keys win, arrays are unioned).
// Run from the package folder. Comments in the parent's files are kept.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyEdits, modify, parse } from 'jsonc-parser';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const parent = Object.keys(pkg.dependencies ?? {}).find(d => /^@rorix\/.+-standards$/.test(d));
if (!parent) throw new Error(`${pkg.name} has no parent standards package`);
const parentDir = join('node_modules', parent);
const format = { formattingOptions: { insertSpaces: true, tabSize: 2, eol: '\n' } };

mkdirSync('vscode', { recursive: true });
for (const file of ['settings.json', 'extensions.json']) {
  let text = readFileSync(join(parentDir, 'vscode', file), 'utf8');
  const overrides = join('vscode-overrides', file);
  if (existsSync(overrides)) {
    const base = parse(text);
    for (const [key, value] of Object.entries(parse(readFileSync(overrides, 'utf8')))) {
      const merged = Array.isArray(value) && Array.isArray(base[key]) ? [...new Set([...base[key], ...value])] : value;
      text = applyEdits(text, modify(text, [key], merged, format));
    }
  }
  writeFileSync(join('vscode', file), text);
}
writeFileSync('editorconfig', readFileSync(join(parentDir, 'editorconfig'), 'utf8'));
