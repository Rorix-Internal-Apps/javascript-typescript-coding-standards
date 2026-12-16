import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixtureEslint, fixturesRoot } from '../../../tests/lint-fixtures.js';
import type { Linter } from 'eslint';
import { angularStandards, protectedRules, type StandardsOptions } from '../src/index.js';

const file = join(fixturesRoot, 'angular/valid/app.ts');
const rulesFor = async (options: StandardsOptions = {}, ...extra: Linter.Config[]) =>
  ((await fixtureEslint('angular', tsconfigRootDir => angularStandards({ tsconfigRootDir, ...options }, ...extra)).calculateConfigForFile(file)) as { rules: Record<string, unknown[]> }).rules;

describe('angular config', () => {
  it('project rules and extra blocks win over the layer', async () => {
    expect((await rulesFor({ rules: { '@angular-eslint/no-output-on-prefix': 'off' } }))['@angular-eslint/no-output-on-prefix']?.[0]).toBe(0);
    expect((await rulesFor({}, { rules: { '@angular-eslint/no-output-on-prefix': 'warn' } }))['@angular-eslint/no-output-on-prefix']?.[0]).toBe(1);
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
    const out = execFileSync(process.execPath, [tsc, '--showConfig', '-p', join(fixturesRoot, 'angular')], { encoding: 'utf8' });
    const { compilerOptions } = JSON.parse(out) as { compilerOptions: object };
    expect(compilerOptions).toMatchSnapshot();
  });
});

describe('angular choices', () => {
  const lintText = async (text: string, filePath: string, ...extra: Linter.Config[]) => {
    const [result] = await fixtureEslint('angular', tsconfigRootDir => angularStandards({ tsconfigRootDir }, ...extra)).lintText(text, { filePath: join(fixturesRoot, 'angular', filePath) });
    return [...new Set(result?.messages.map(m => m.ruleId))];
  };
  const component = (selector: string) => `// @angular/core
import { Component } from './decorators.js';

@Component({ selector: '${selector}', template: '<p>Hi</p>' })
export class Thing {}
`;

  it('a custom selector prefix replaces app', async () => {
    // As in the README: through `rules`, and as an extra block.
    const rules: Linter.RulesRecord = {
      '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'acme', style: 'kebab-case' }],
      '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'acme', style: 'camelCase' }],
    };
    const viaRules = (text: string) => lintText(text, 'valid/app.ts', { rules });
    const lint = async (text: string, withRules: boolean) => {
      const eslint = fixtureEslint('angular', tsconfigRootDir => angularStandards({ tsconfigRootDir, ...(withRules && { rules }) }));
      const [result] = await eslint.lintText(text, { filePath: join(fixturesRoot, 'angular/valid/app.ts') });
      return [...new Set(result?.messages.map(m => m.ruleId))];
    };
    expect(await lint(component('acme-thing'), true)).toEqual([]);
    expect(await lint(component('app-thing'), true)).toEqual(['@angular-eslint/component-selector']);
    expect(await lint(component('app-thing'), false)).toEqual([]);
    expect(await viaRules(component('acme-thing'))).toEqual([]);
  });

  it('templates get the recommended and accessibility rules; a11y: false drops the latter', async () => {
    const html = join(fixturesRoot, 'angular/valid/app.html');
    const rulesOf = async (a11y: boolean) => ((await fixtureEslint('angular', tsconfigRootDir => angularStandards({ tsconfigRootDir, a11y })).calculateConfigForFile(html)) as { rules: Record<string, unknown[]> }).rules;
    expect((await rulesOf(true))['@angular-eslint/template/alt-text']?.[0]).toBe(2);
    expect((await rulesOf(true))['@angular-eslint/template/banana-in-box']?.[0]).toBe(2);
    expect((await rulesOf(false))['@angular-eslint/template/alt-text']).toBeUndefined();
  });
});
