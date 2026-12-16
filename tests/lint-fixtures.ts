import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint, type Linter } from 'eslint';

export const fixturesRoot = fileURLToPath(new URL('fixtures/', import.meta.url));

/**
 * Rule IDs listed near the top of a fixture: `// expect: a, b`, `# expect: a` or `<!-- expect: a -->`,
 * in the first three lines (an .astro file starts with its `---` frontmatter fence).
 */
export function expectedRules(file: string): string[] {
  const head = readFileSync(file, 'utf8').split('\n').slice(0, 3);
  const match = head.map(line => /expect:\s*(.+?)\s*(?:-->)?$/.exec(line)).find(Boolean);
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
 * `rootPerDir`: valid/ and invalid/ are each a project root (for presets with root-relative globs, e.g. Nuxt's app/pages).
 */
export async function lintFixtures(
  name: string,
  config: (tsconfigRootDir: string) => Linter.Config[] | Promise<Linter.Config[]>,
  { rootPerDir = false } = {},
) {
  const lint = async (dir: 'valid' | 'invalid') => {
    const cwd = rootPerDir ? join(fixturesRoot, name, dir) : join(fixturesRoot, name);
    const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: await config(cwd) });
    return eslint.lintFiles([rootPerDir ? '.' : dir]);
  };
  const valid = await lint('valid');
  const invalid = await lint('invalid');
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
