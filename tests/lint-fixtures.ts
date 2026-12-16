import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint, type Linter } from 'eslint';

export const fixturesRoot = fileURLToPath(new URL('fixtures/', import.meta.url));

/** Rule IDs listed in a fixture's first line: `// expect: a, b`, `# expect: a` or `<!-- expect: a -->`. */
export function expectedRules(file: string): string[] {
  const firstLine = readFileSync(file, 'utf8').split('\n')[0] ?? '';
  const match = /expect:\s*(.+?)\s*(?:-->)?$/.exec(firstLine);
  return match?.[1] ? match[1].split(',').map(r => r.trim()).sort() : [];
}

/** An ESLint instance for tests/fixtures/<name>, with the given flat config. */
export function fixtureEslint(name: string, config: (tsconfigRootDir: string) => Linter.Config[]): ESLint {
  const cwd = join(fixturesRoot, name);
  return new ESLint({ cwd, overrideConfigFile: true, overrideConfig: config(cwd) });
}

/**
 * Lints tests/fixtures/<name>: `valid` lists every message in valid/ (should be empty);
 * `invalid` pairs each invalid/ file with the rules that fired and the rules its header expects.
 */
export async function lintFixtures(name: string, config: (tsconfigRootDir: string) => Linter.Config[]) {
  const eslint = fixtureEslint(name, config);
  const valid = await eslint.lintFiles(['valid']);
  const invalid = await eslint.lintFiles(['invalid']);
  return {
    validFiles: valid.length,
    valid: valid.flatMap(r => r.messages.map(m => `${r.filePath}: ${m.ruleId ?? 'fatal'} ${m.message}`)),
    invalid: invalid.map(r => ({
      file: r.filePath,
      fired: [...new Set(r.messages.map(m => m.ruleId ?? `fatal: ${m.message}`))].sort(),
      expected: expectedRules(r.filePath),
    })),
  };
}
