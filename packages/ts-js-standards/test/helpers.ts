import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ESLint, type Linter } from 'eslint';
import { tsJsStandards, type StandardsOptions } from '../src/index.js';

export const fixtures = fileURLToPath(new URL('../../../tests/fixtures/ts-js/', import.meta.url));

export function eslintFor(options: StandardsOptions = {}, ...extra: Linter.Config[]): ESLint {
  return new ESLint({
    cwd: fixtures,
    overrideConfigFile: true,
    overrideConfig: tsJsStandards({ tsconfigRootDir: fixtures, ...options }, ...extra),
  });
}

/** Rule IDs listed in a fixture's first line: `// expect: a, b`, `# expect: a` or `<!-- expect: a -->`. */
export function expectedRules(file: string): string[] {
  const firstLine = readFileSync(file, 'utf8').split('\n')[0] ?? '';
  const match = /expect:\s*(.+?)\s*(?:-->)?$/.exec(firstLine);
  return match?.[1] ? match[1].split(',').map(r => r.trim()).sort() : [];
}
