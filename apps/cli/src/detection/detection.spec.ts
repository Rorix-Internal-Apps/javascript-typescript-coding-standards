import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { FsService } from '../core/fs.service.js';
import { lintRunsEslint, missingMainPackage } from '../frameworks.js';
import { memoryFs } from '../testing.js';
import { configuredFramework, FrameworkDetectorService } from './framework-detector.service.js';
import { PackageManagerService } from './package-manager.service.js';

async function detector(files: Record<string, string>) {
  const module = await Test.createTestingModule({
    providers: [FrameworkDetectorService, PackageManagerService, { provide: FsService, useValue: memoryFs(files) }],
  }).compile();
  return module.get(FrameworkDetectorService);
}
const pkg = (deps: Record<string, string>, extra: object = {}) => JSON.stringify({ dependencies: deps, ...extra });

describe('framework from the ESLint config', () => {
  const config = (body: string) => ({ 'package.json': pkg({ react: '1', next: '1' }), 'eslint.config.mjs': body });

  it.each([
    ["import { reactStandards } from '@rorix/standards/react';\nexport default reactStandards();", 'react'],
    ['import { withNuxtStandards } from "@rorix/standards/nuxt";', 'nuxt'],
    ["import { tsJsStandards } from '@rorix/standards/ts-js';", 'ts-js'],
  ])('%s → %s', async (body, expected) => {
    expect((await detector(config(body))).detect('/project').framework).toBe(expected);
  });

  it('never guesses from package.json dependencies', async () => {
    for (const body of ["import next from 'eslint-config-next';", "import x from '@rorix/standards/unknown';"]) {
      const d = await detector(config(body));
      expect(() => d.detect('/project')).toThrow(/isn't set up with @rorix\/standards yet.*Fix: run `npx @rorix\/standards init` first/);
    }
    await expect(detector({ 'package.json': pkg({ react: '1' }) }).then(d => d.detect('/project'))).rejects.toThrow(/isn't set up/);
  });

  it('reads Astro islands, and --framework wins over the config', async () => {
    expect(configuredFramework("import { astroStandards } from '@rorix/standards/astro';\nexport default astroStandards({ islands: ['react', 'vue'] });"))
      .toEqual({ framework: 'astro', islands: ['react', 'vue'] });
    expect(configuredFramework("import { reactStandards } from '@rorix/standards/react'; // islands: ['vue']")?.islands).toEqual([]);
    const d = await detector(config("import { reactStandards } from '@rorix/standards/react';"));
    expect(d.detect('/project', { framework: 'node' }).framework).toBe('node');
  });

  it('fails without package.json', async () => {
    const d = await detector({});
    expect(() => d.detect('/project', { framework: 'ts-js' })).toThrow(/There's no package.json in \/project.*Fix: run the command inside your project's folder/);
  });
});

describe('main package of the chosen technology', () => {
  const nestApp = { dependencies: { '@nestjs/core': '12.0.0' }, devDependencies: { typescript: '6.0.0' } };

  it('names the package a wrong choice is missing', () => {
    expect(missingMainPackage(nestApp, 'next')).toBe('next');
    expect(missingMainPackage(nestApp, 'angular')).toBe('@angular/core');
    expect(missingMainPackage(undefined, 'react')).toBe('react');
  });

  it('accepts a matching choice, and never questions TypeScript/JavaScript or Node.js', () => {
    expect(missingMainPackage(nestApp, 'nest')).toBeUndefined();
    expect(missingMainPackage({ devDependencies: { vue: '3.5.0' } }, 'vue')).toBeUndefined();
    expect(missingMainPackage({}, 'ts-js')).toBeUndefined();
    expect(missingMainPackage({}, 'node')).toBeUndefined();
  });
});

describe('package manager detection', () => {
  it.each([
    [{ 'package.json': pkg({}, { packageManager: 'pnpm@11.0.0' }), 'package-lock.json': '' }, 'pnpm'],
    [{ 'package.json': pkg({}), 'yarn.lock': '' }, 'yarn'],
    [{ 'package.json': pkg({}), 'package-lock.json': '' }, 'npm'],
    [{ 'package.json': pkg({}), 'bun.lock': '' }, 'bun'],
    [{ 'package.json': pkg({}) }, 'npm'],
  ])('%#', async (files, expected) => {
    const d = await detector(files);
    expect(d.detect('/project', { framework: 'ts-js' }).pm).toBe(expected);
  });
});

describe('install arguments', () => {
  it('skips peer resolution only for npm, only when asked', () => {
    const pms = new PackageManagerService(memoryFs());
    expect(pms.addDevArgs('npm', ['a'], { skipPeers: true })).toEqual(['install', '--save-dev', '--legacy-peer-deps', 'a']);
    expect(pms.addDevArgs('npm', ['a'])).toEqual(['install', '--save-dev', 'a']);
    expect(pms.addDevArgs('pnpm', ['a'], { skipPeers: true })).toEqual(['add', '-D', 'a']);
  });
});

describe('lint script detection', () => {
  it.each([
    [{ lint: 'eslint .' }, true],
    [{ 'lint': 'run-s "lint:*"', 'lint:oxlint': 'oxlint .', 'lint:eslint': 'eslint . --fix' }, true],
    [{ lint: 'oxlint' }, false],
    [{}, false],
  ])('%j → %s', (scripts, expected) => {
    expect(lintRunsEslint(scripts)).toBe(expected);
  });
});
