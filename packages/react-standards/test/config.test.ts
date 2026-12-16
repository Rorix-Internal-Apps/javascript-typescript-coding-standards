import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixtureEslint, fixturesRoot } from '../../../tests/lint-fixtures.js';
import type { Linter } from 'eslint';
import { reactStandards, protectedRules, type StandardsOptions } from '../src/index.js';

const file = join(fixturesRoot, 'react/valid/Counter.tsx');
const rulesFor = async (options: StandardsOptions = {}, ...extra: Linter.Config[]) =>
  ((await fixtureEslint('react', tsconfigRootDir => reactStandards({ tsconfigRootDir, ...options }, ...extra)).calculateConfigForFile(file)) as { rules: Record<string, unknown[]> }).rules;

describe('react config', () => {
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
    const out = execFileSync(process.execPath, [tsc, '--showConfig', '-p', join(fixturesRoot, 'react')], { encoding: 'utf8' });
    const { compilerOptions } = JSON.parse(out) as { compilerOptions: object };
    expect(compilerOptions).toMatchSnapshot();
  });
});

describe('react choices', () => {
  it('protects rules-of-hooks, uses the real React version, and drops prop-types for TS', async () => {
    expect(protectedRules).toContain('react-hooks/rules-of-hooks');
    const config = (await fixtureEslint('react', tsconfigRootDir => reactStandards({ tsconfigRootDir })).calculateConfigForFile(file)) as unknown as { settings: { react: { version: string } }; rules: Record<string, unknown[]> };
    expect(config.settings.react.version).not.toBe('detect');
    expect(config.rules['react/prop-types']?.[0]).toBe(0);
  });

  it('a11y: false and strict: true switch the jsx-a11y preset', async () => {
    expect(Object.keys(await rulesFor({ a11y: false })).some(r => r.startsWith('jsx-a11y/'))).toBe(false);
    expect((await rulesFor({ strict: true }))['jsx-a11y/no-noninteractive-element-interactions']?.[0]).toBe(2);
  });
});
