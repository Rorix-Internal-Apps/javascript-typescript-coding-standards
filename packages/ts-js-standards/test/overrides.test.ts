import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tsJsStandards } from '../src/index.js';
import { eslintFor, fixtures } from './helpers.js';

const ts = join(fixtures, 'valid/user.ts');
const md = join(fixtures, 'valid/README.md');
const yml = join(fixtures, 'valid/settings.yml');
const rulesFor = async (eslint: ReturnType<typeof eslintFor>, file: string) =>
  ((await eslint.calculateConfigForFile(file)) as { rules: Record<string, unknown[]> }).rules;

describe('overrides', () => {
  it('options.rules win over the presets', async () => {
    const rules = await rulesFor(eslintFor({ rules: { 'no-eval': 'off' } }), ts);
    expect(rules['no-eval']?.[0]).toBe(0);
  });

  it('extra blocks win over options.rules', async () => {
    const eslint = eslintFor({ rules: { 'no-eval': 'off' } }, { rules: { 'no-eval': 'warn' } });
    expect((await rulesFor(eslint, ts))['no-eval']?.[0]).toBe(1);
  });

  it('project rules reach the right file type, and plugin rules never break other files', async () => {
    const eslint = eslintFor({ rules: { 'markdown/no-html': 'error', 'yml/quotes': 'off', '@typescript-eslint/no-explicit-any': 'off' } });
    expect((await rulesFor(eslint, md))['markdown/no-html']?.[0]).toBe(2);
    expect((await rulesFor(eslint, yml))['yml/quotes']?.[0]).toBe(0);
    expect((await rulesFor(eslint, ts))['@typescript-eslint/no-explicit-any']?.[0]).toBe(0);
    const results = await eslint.lintFiles(['valid']);
    expect(results.flatMap(r => r.messages)).toEqual([]);
  });

  it('ignores are added to the defaults', async () => {
    const eslint = eslintFor({ ignores: ['valid/user.ts'] });
    expect(await eslint.isPathIgnored(ts)).toBe(true);
    expect(await eslint.isPathIgnored(join(fixtures, 'CHANGELOG.md'))).toBe(true);
  });

  it('markdown: false and yaml: false remove those blocks', async () => {
    const eslint = eslintFor({ markdown: false, yaml: false });
    expect(Object.keys(await rulesFor(eslint, ts)).some(r => r.startsWith('markdown/') || r.startsWith('yml/'))).toBe(false);
    expect(await eslint.isPathIgnored(md)).toBe(true);
    expect(await eslint.isPathIgnored(yml)).toBe(true);
  });

  it('stylistic options and stylistic: false', async () => {
    const custom = await rulesFor(eslintFor({ stylistic: { semi: false, indent: 4, quotes: 'double' } }), ts);
    expect(custom['@stylistic/semi']).toEqual([2, 'never']);
    expect(custom['@stylistic/quotes']?.[1]).toBe('double');
    expect(custom['@stylistic/indent']?.[1]).toBe(4);
    const off = await rulesFor(eslintFor({ stylistic: false }), ts);
    expect(Object.keys(off).some(r => r.startsWith('@stylistic/'))).toBe(false);
    expect((await rulesFor(eslintFor({ stylistic: false }), yml))['yml/indent']).toBeUndefined();
  });

  it('typeChecked: false drops type-aware rules; strict: true adds strict rules', async () => {
    const plain = await rulesFor(eslintFor({ typeChecked: false }), ts);
    expect(plain['@typescript-eslint/no-floating-promises']).toBeUndefined();
    expect(plain['no-implied-eval']?.[0]).toBe(2);
    const strict = await rulesFor(eslintFor({ strict: true }), ts);
    expect(strict['@typescript-eslint/no-extraneous-class']?.[0]).toBe(2);
    expect((await rulesFor(eslintFor(), ts))['@typescript-eslint/no-extraneous-class']).toBeUndefined();
  });

  it('every config item has a name', () => {
    const all = tsJsStandards({ strict: true, markdown: { lintCodeBlocks: true }, rules: { 'no-console': 'off' } });
    expect(all.filter(c => !c.name)).toEqual([]);
  });
});
