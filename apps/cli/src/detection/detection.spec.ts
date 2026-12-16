import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { FsService } from '../core/fs.service.js';
import { lintRunsEslint } from '../frameworks.js';
import { memoryFs } from '../testing.js';
import { FrameworkDetectorService } from './framework-detector.service.js';
import { PackageManagerService } from './package-manager.service.js';

async function detector(files: Record<string, string>) {
  const module = await Test.createTestingModule({
    providers: [FrameworkDetectorService, PackageManagerService, { provide: FsService, useValue: memoryFs(files) }],
  }).compile();
  return module.get(FrameworkDetectorService);
}
const pkg = (deps: Record<string, string>, extra: object = {}) => JSON.stringify({ dependencies: deps, ...extra });

describe('framework detection', () => {
  it.each([
    [{ '@nestjs/core': '1', 'react': '1' }, 'nest'],
    [{ next: '1', react: '1' }, 'next'],
    [{ nuxt: '1', vue: '1' }, 'nuxt'],
    [{ '@angular/core': '1' }, 'angular'],
    [{ astro: '1', react: '1' }, 'astro'],
    [{ vue: '1' }, 'vue'],
    [{ 'react': '1', '@types/node': '1' }, 'react'],
    [{ '@types/node': '1' }, 'node'],
    [{}, 'ts-js'],
  ])('%o → %s', async (deps, expected) => {
    const d = await detector({ 'package.json': pkg(deps) });
    expect(d.detect('/project').framework).toBe(expected);
  });

  it('honours --framework and finds Astro islands', async () => {
    expect((await detector({ 'package.json': pkg({ '@nestjs/core': '1' }) })).detect('/project', { framework: 'ts-js' }).framework).toBe('ts-js');
    const astro = await detector({ 'package.json': pkg({ astro: '1', react: '1', vue: '1' }) });
    expect(astro.detect('/project')).toMatchObject({ framework: 'astro', islands: ['react', 'vue'] });
    expect((await detector({ 'package.json': pkg({ react: '1' }) })).detect('/project').islands).toEqual([]);
  });

  it('fails without package.json', async () => {
    const d = await detector({});
    expect(() => d.detect('/project')).toThrow(/No package.json/);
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
    expect(d.detect('/project').pm).toBe(expected);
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
