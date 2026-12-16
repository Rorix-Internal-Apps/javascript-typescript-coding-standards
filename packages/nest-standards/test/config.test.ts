import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixtureEslint, fixturesRoot } from '../../../tests/lint-fixtures.js';
import type { Linter } from 'eslint';
import { nestStandards, protectedRules, type StandardsOptions } from '../src/index.js';

const file = join(fixturesRoot, 'nest/valid/app.module.ts');
const rulesFor = async (options: StandardsOptions = {}, ...extra: Linter.Config[]) =>
  ((await fixtureEslint('nest', tsconfigRootDir => nestStandards({ tsconfigRootDir, ...options }, ...extra)).calculateConfigForFile(file)) as { rules: Record<string, unknown[]> }).rules;

describe('nest config', () => {
  it('project rules and extra blocks win over the layer', async () => {
    expect((await rulesFor({ rules: { 'n/no-process-exit': 'off' } }))['n/no-process-exit']?.[0]).toBe(0);
    expect((await rulesFor({}, { rules: { 'n/no-process-exit': 'warn' } }))['n/no-process-exit']?.[0]).toBe(1);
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
    const out = execFileSync(process.execPath, [tsc, '--showConfig', '-p', join(fixturesRoot, 'nest')], { encoding: 'utf8' });
    const { compilerOptions } = JSON.parse(out) as { compilerOptions: object };
    expect(compilerOptions).toMatchSnapshot();
  });
});

describe('nest choices', () => {
  it('allows decorated empty classes and any, like the nest new scaffold', async () => {
    const rules = await rulesFor();
    expect(rules['@typescript-eslint/no-extraneous-class']).toEqual([2, expect.objectContaining({ allowWithDecorator: true })]);
    expect(rules['@typescript-eslint/no-explicit-any']?.[0]).toBe(0);
  });
});
