import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { lintFixtures } from '../../../tests/lint-fixtures.js';
import { NUXT_PLUGINS, nuxtStandards, withNuxtStandards } from '../src/index.js';

describe('nuxt fixtures (CI fallback: no prepared .nuxt folder)', () => {
  it('valid files pass and invalid files fire exactly their expected rules', async () => {
    const r = await lintFixtures('nuxt', tsconfigRootDir => withNuxtStandards({ tsconfigRootDir }), { rootPerDir: true });
    expect(r.validFiles).toBeGreaterThan(0);
    expect(r.valid).toEqual([]);
    expect(r.invalid.length).toBeGreaterThan(0);
    for (const f of r.invalid) expect({ file: f.file, fired: f.fired }).toEqual({ file: f.file, fired: f.expected });
  });
});

describe('nuxt composition', () => {
  const roots: string[] = [];
  const flat = pathToFileURL(createRequire(import.meta.url).resolve('@nuxt/eslint-config/flat')).href;
  /** A project folder with a .nuxt/eslint.config.mjs shaped like the one `nuxt prepare` writes. */
  const generated = (features: string): string => {
    const root = mkdtempSync(join(tmpdir(), 'nuxt-generated-'));
    roots.push(root);
    mkdirSync(join(root, '.nuxt'));
    writeFileSync(join(root, '.nuxt', 'eslint.config.mjs'), `import { createConfigForNuxt } from '${flat}';
const configs = createConfigForNuxt({ features: ${features} });
configs.append({ name: 'nuxt/import-globals', languageOptions: { globals: { useFetch: 'readonly' } } });
export default (...customs) => configs.clone().append(...customs);
`);
    return root;
  };
  afterAll(() => {
    for (const root of roots) rmSync(root, { recursive: true, force: true });
  });

  it('the CI fallback lints without type information (Nuxt types live in .nuxt)', async () => {
    const root = mkdtempSync(join(tmpdir(), 'nuxt-unprepared-'));
    roots.push(root);
    const configs = await withNuxtStandards({ tsconfigRootDir: root });
    expect(configs.some(c => c.name === '@rorix/ts-js/type-checked')).toBe(false);
    expect(configs.some(c => c.name === 'nuxt/javascript')).toBe(true);
  });

  it('our items never register a plugin Nuxt registers', () => {
    const registered = nuxtStandards().flatMap(c => Object.keys(c.plugins ?? {}));
    expect(registered.filter(p => NUXT_PLUGINS.includes(p))).toEqual([]);
  });

  it('uses the generated withNuxt from .nuxt when it exists', async () => {
    const configs = await withNuxtStandards({ tsconfigRootDir: generated('{ stylistic: false }') });
    const at = (name: string) => configs.findIndex(c => c.name === name);
    expect(at('nuxt/import-globals')).toBeGreaterThanOrEqual(0);
    // Nuxt's general config, then our layers, then Nuxt's path-specific choices (e.g. pages).
    expect(at('nuxt/typescript/rules')).toBeLessThan(at('@rorix/ts-js/rules'));
    expect(at('@rorix/ts-js/js-without-types')).toBeLessThan(at('nuxt/pages'));
  });

  it('refuses Nuxt stylistic, so formatting has one source', async () => {
    await expect(withNuxtStandards({ tsconfigRootDir: generated('{ stylistic: true }') })).rejects.toThrow(/stylistic: false/);
  });
});
