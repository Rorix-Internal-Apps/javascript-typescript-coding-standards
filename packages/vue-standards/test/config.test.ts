import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixtureEslint, fixturesRoot } from '../../../tests/lint-fixtures.js';
import type { Linter } from 'eslint';
import { vueStandards, protectedRules, type StandardsOptions } from '../src/index.js';

const file = join(fixturesRoot, 'vue/valid/CounterButton.vue');
const rulesFor = async (options: StandardsOptions = {}, ...extra: Linter.Config[]) =>
  ((await fixtureEslint('vue', tsconfigRootDir => vueStandards({ tsconfigRootDir, ...options }, ...extra)).calculateConfigForFile(file)) as { rules: Record<string, unknown[]> }).rules;

describe('vue config', () => {
  it('project rules and extra blocks win over the layer', async () => {
    expect((await rulesFor({ rules: { 'vue/no-v-html': 'off' } }))['vue/no-v-html']?.[0]).toBe(0);
    expect((await rulesFor({}, { rules: { 'vue/no-v-html': 'warn' } }))['vue/no-v-html']?.[0]).toBe(1);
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
    const out = execFileSync(process.execPath, [tsc, '--showConfig', '-p', join(fixturesRoot, 'vue')], { encoding: 'utf8' });
    const { compilerOptions } = JSON.parse(out) as { compilerOptions: object };
    expect(compilerOptions).toMatchSnapshot();
  });
});

describe('vue choices', () => {
  it('formats templates with the code indent and lints .vue with TypeScript', async () => {
    expect((await rulesFor({ stylistic: { indent: 4 } }))['vue/html-indent']).toEqual([2, 4]);
    const rules = await rulesFor();
    expect(rules['vue/block-lang']?.[0]).toBe(2);
    expect(rules['@typescript-eslint/no-floating-promises']?.[0]).toBe(2);
    expect(rules['no-undef']?.[0]).toBe(0);
  });
});
