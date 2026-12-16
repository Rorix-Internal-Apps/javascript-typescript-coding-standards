import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixtureEslint, fixturesRoot } from '../../../tests/lint-fixtures.js';
import type { Linter } from 'eslint';
import { nextStandards, protectedRules, type StandardsOptions } from '../src/index.js';

const file = join(fixturesRoot, 'next/valid/app/page.tsx');
const rulesFor = async (options: StandardsOptions = {}, ...extra: Linter.Config[]) =>
  ((await fixtureEslint('next', tsconfigRootDir => nextStandards({ tsconfigRootDir, ...options }, ...extra)).calculateConfigForFile(file)) as { rules: Record<string, unknown[]> }).rules;

describe('next config', () => {
  it('project rules and extra blocks win over the layer', async () => {
    expect((await rulesFor({ rules: { 'react/jsx-key': 'off' } }))['react/jsx-key']?.[0]).toBe(0);
    expect((await rulesFor({}, { rules: { 'react/jsx-key': 'warn' } }))['react/jsx-key']?.[0]).toBe(1);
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
    const out = execFileSync(process.execPath, [tsc, '--showConfig', '-p', join(fixturesRoot, 'next')], { encoding: 'utf8' });
    const { compilerOptions } = JSON.parse(out) as { compilerOptions: object };
    expect(compilerOptions).toMatchSnapshot();
  });
});

describe('next choices', () => {
  it('registers each plugin once and keeps the typescript-eslint parser', () => {
    const configs = nextStandards();
    const owners = new Map<string, unknown>();
    for (const c of configs) for (const [name, plugin] of Object.entries(c.plugins ?? {})) {
      if (owners.has(name)) expect(owners.get(name), name).toBe(plugin);
      owners.set(name, plugin);
    }
    expect(configs.find(c => c.name === 'next')?.languageOptions?.parser).toBeUndefined();
  });

  it('keeps Next choices over the React layer', async () => {
    const rules = await rulesFor();
    expect(rules['react/no-unknown-property']?.[0]).toBe(0);
    expect(rules['@next/next/no-sync-scripts']?.[0]).toBe(2);
    expect(rules['@typescript-eslint/no-unused-vars']?.[0]).toBe(1);
  });
});
