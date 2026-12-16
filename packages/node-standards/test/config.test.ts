import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixtureEslint, fixturesRoot } from '../../../tests/lint-fixtures.js';
import type { Linter } from 'eslint';
import { nodeStandards, protectedRules, type StandardsOptions } from '../src/index.js';

const file = join(fixturesRoot, 'node/valid/main.ts');
const rulesFor = async (options: StandardsOptions = {}, ...extra: Linter.Config[]) =>
  ((await fixtureEslint('node', tsconfigRootDir => nodeStandards({ tsconfigRootDir, ...options }, ...extra)).calculateConfigForFile(file)) as { rules: Record<string, unknown[]> }).rules;

describe('node config', () => {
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
    const out = execFileSync(process.execPath, [tsc, '--showConfig', '-p', join(fixturesRoot, 'node')], { encoding: 'utf8' });
    const { compilerOptions } = JSON.parse(out) as { compilerOptions: object };
    expect(compilerOptions).toMatchSnapshot();
  });
});
