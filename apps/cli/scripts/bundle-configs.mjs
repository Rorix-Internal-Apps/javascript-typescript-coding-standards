// Copies each internal framework package (packages/<name>-standards, built first) into this package:
//   dist/configs/<name>.js + .d.ts   → `@rorix/standards/<name>`
//   configs/<name>/{tsconfig,vscode,editorconfig} → `@rorix/standards/<name>/tsconfig`, ...
// Imports of the internal packages are rewritten to the sibling files, so one published package holds them all.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const packages = new URL('../../../packages/', import.meta.url).pathname;
const cli = new URL('..', import.meta.url).pathname;
const names = readdirSync(packages).filter(d => d.endsWith('-standards')).map(d => d.replace(/-standards$/, ''));

// '@rorix/react-standards' → './react.js' (JS and type declarations).
const code = text => text.replace(/(['"])@rorix\/([a-z-]+)-standards\1/g, '$1./$2.js$1');
// "@rorix/react-standards/tsconfig" → "../../react/tsconfig/tsconfig.json"; display names follow the import path.
const tsconfig = text => text
  .replace(/"@rorix\/([a-z-]+)-standards\/tsconfig"/g, '"../../$1/tsconfig/tsconfig.json"')
  .replace(/"@rorix\/([a-z-]+)-standards( \(strictest\))?"/g, '"@rorix/standards/$1$2"');

mkdirSync(join(cli, 'dist', 'configs'), { recursive: true });
rmSync(join(cli, 'configs'), { recursive: true, force: true });
for (const name of names) {
  const pkg = join(packages, `${name}-standards`);
  if (!existsSync(join(pkg, 'dist', 'index.js'))) throw new Error(`Build ${name}-standards first (pnpm -r build)`);
  for (const ext of ['js', 'd.ts']) {
    writeFileSync(join(cli, 'dist', 'configs', `${name}.${ext}`), code(readFileSync(join(pkg, 'dist', `index.${ext}`), 'utf8')));
  }
  const out = join(cli, 'configs', name);
  mkdirSync(out, { recursive: true });
  for (const asset of ['vscode', 'editorconfig']) cpSync(join(pkg, asset), join(out, asset), { recursive: true });
  if (existsSync(join(pkg, 'tsconfig'))) {
    mkdirSync(join(out, 'tsconfig'));
    for (const file of readdirSync(join(pkg, 'tsconfig'))) {
      writeFileSync(join(out, 'tsconfig', file), tsconfig(readFileSync(join(pkg, 'tsconfig', file), 'utf8')));
    }
  }
}
console.log(`Bundled ${String(names.length)} configs: ${names.join(', ')}`);
