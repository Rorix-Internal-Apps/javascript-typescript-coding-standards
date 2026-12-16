import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixtureEslint, fixturesRoot } from '../../../tests/lint-fixtures.js';
import type { Linter } from 'eslint';
import { astroStandards, protectedRules, type AstroStandardsOptions as StandardsOptions } from '../src/index.js';

const file = join(fixturesRoot, 'astro/valid/src/pages/index.astro');
const rulesFor = async (options: StandardsOptions = {}, ...extra: Linter.Config[]) =>
  ((await fixtureEslint('astro', tsconfigRootDir => astroStandards({ tsconfigRootDir, ...options }, ...extra)).calculateConfigForFile(file)) as { rules: Record<string, unknown[]> }).rules;

describe('astro config', () => {
  it('project rules and extra blocks win over the layer', async () => {
    expect((await rulesFor({ rules: { 'astro/no-set-html-directive': 'off' } }))['astro/no-set-html-directive']?.[0]).toBe(0);
    expect((await rulesFor({}, { rules: { 'astro/no-set-html-directive': 'warn' } }))['astro/no-set-html-directive']?.[0]).toBe(1);
  });

  it('keeps the parent protected rules', () => {
    expect(protectedRules).toEqual(expect.arrayContaining(['no-eval', 'no-new-func']));
  });

  it('resolved rules match the snapshot', async () => {
    const rules = await rulesFor();
    expect(Object.fromEntries(Object.entries(rules).sort(([a], [b]) => a.localeCompare(b)))).toMatchSnapshot();
  });

  it('tsconfig preset resolves', () => {
    const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
    const out = execFileSync(process.execPath, [tsc, '--showConfig', '-p', join(fixturesRoot, 'astro')], { encoding: 'utf8' });
    const { compilerOptions } = JSON.parse(out) as { compilerOptions: object };
    expect(compilerOptions).toMatchSnapshot();
  });
});

describe('astro choices', () => {
  const astro = (options: StandardsOptions = {}) => fixtureEslint('astro', tsconfigRootDir => astroStandards({ tsconfigRootDir, islands: ['react', 'vue'], ...options }));

  it('ESLint Stylistic fixes formatting in frontmatter and client scripts', async () => {
    const eslint = new (await import('eslint')).ESLint({ cwd: join(fixturesRoot, 'astro'), overrideConfigFile: true, fix: true, overrideConfig: astroStandards({ tsconfigRootDir: join(fixturesRoot, 'astro') }) });
    const source = '---\nconst title = "Home"\n---\n\n<h1>{title}</h1>\n<script>\n  const el = document.querySelector("h1")\n  console.log(el)\n</script>\n';
    const [result] = await eslint.lintText(source, { filePath: join(fixturesRoot, 'astro/valid/src/pages/index.astro') });
    expect(result?.output).toContain("const title = 'Home';");
    expect(result?.output).toContain("document.querySelector('h1');");
  });

  it('project rules for island plugins work in every file', async () => {
    const [result] = await astro({ rules: { 'react/no-danger': 'error', 'vue/no-v-html': 'warn' } }).lintFiles(['valid']);
    expect(result?.messages).toEqual([]);
  });

  it('without islands, React and Vue rules are absent', () => {
    const names = astroStandards().map(c => c.name);
    expect(names.some(n => /^(react|vue)/.test(n ?? ''))).toBe(false);
  });
});
