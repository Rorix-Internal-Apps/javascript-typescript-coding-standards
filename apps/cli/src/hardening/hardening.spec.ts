import { describe, expect, it } from 'vitest';
import type { Project } from '../frameworks.js';
import { memoryFs } from '../testing.js';
import { HardeningService } from './hardening.service.js';

const project = (pm: Project['pm']): Project => ({ cwd: '/project', framework: 'ts-js', pm });

describe('hardening', () => {
  it('appends missing pnpm settings and keeps the project values', () => {
    const fs = memoryFs({ 'pnpm-workspace.yaml': 'packages:\n  - apps/*\nminimumReleaseAge: 1440' });
    const service = new HardeningService(fs);
    expect(service.apply(project('pnpm'))).toBe('updated pnpm-workspace.yaml (supply-chain hardening)');
    const text = fs.files.get('/project/pnpm-workspace.yaml') ?? '';
    expect(text).toContain('minimumReleaseAge: 1440\n');
    expect(text).not.toContain('10080');
    expect(text).toContain("minimumReleaseAgeExclude:\n  - '@rorix/*'\ntrustPolicy: no-downgrade\nblockExoticSubdeps: true\n");
    expect(service.missing(project('pnpm'))?.missing).toEqual([]);
    expect(service.apply(project('pnpm'))).toMatch(/^kept/);
  });

  it('creates .npmrc for npm', () => {
    const fs = memoryFs();
    new HardeningService(fs).apply(project('npm'));
    expect(fs.files.get('/project/.npmrc')).toBe('min-release-age=7\nmin-release-age-exclude[]=@rorix/*\n');
  });

  it('reports package managers without hardening', () => {
    expect(new HardeningService(memoryFs()).apply(project('yarn'))).toMatch(/no install hardening/);
  });
});

describe('hardening location', () => {
  it('uses the workspace root for a workspace package, and never goes higher', () => {
    const fs = memoryFs({ 'package.json': '{ "workspaces": ["packages/*"] }', 'packages/api/package.json': '{}' });
    const service = new HardeningService(fs);
    expect(service.root('/project/packages/api')).toBe('/project');
    service.apply({ cwd: '/project/packages/api', framework: 'node', pm: 'npm' });
    expect(fs.files.get('/project/.npmrc')).toContain('min-release-age=7');
    expect(fs.files.has('/project/packages/api/.npmrc')).toBe(false);
  });

  it('a standalone project keeps its own file (a ~/.npmrc above it is never used)', () => {
    const fs = memoryFs({ '.npmrc': 'registry=x', 'app/package.json': '{}' }, '/home');
    expect(new HardeningService(fs).root('/home/app')).toBe('/home/app');
  });
});
