import { describe, expect, it } from 'vitest';
import { memoryFs } from '../testing.js';
import { WorkspacesService } from './workspaces.service.js';

const files = {
  'apps/web/package.json': '{}',
  'apps/docs/package.json': '{}',
  'packages/ui/package.json': '{}',
  'packages/legacy/package.json': '{}',
  'packages/tools/eslint/package.json': '{}',
  'packages/not-a-package/README.md': '',
  'packages/ui/node_modules/dep/package.json': '{}',
};

describe('workspaces', () => {
  it('reads pnpm-workspace.yaml, expands globs and exclusions', () => {
    const ws = new WorkspacesService(memoryFs({ ...files, 'pnpm-workspace.yaml': "packages:\n  - 'apps/*'\n  - packages/**\n  - '!packages/legacy'\nminimumReleaseAge: 10080\n" }));
    expect(ws.packages('/project')).toEqual(['apps/docs', 'apps/web', 'packages/tools/eslint', 'packages/ui'].map(p => `/project/${p}`));
  });

  it('reads package.json workspaces (array or object) and exact paths', () => {
    expect(new WorkspacesService(memoryFs({ ...files, 'package.json': '{ "workspaces": ["apps/web", "packages/*"] }' })).packages('/project'))
      .toEqual(['apps/web', 'packages/legacy', 'packages/ui'].map(p => `/project/${p}`));
    expect(new WorkspacesService(memoryFs({ ...files, 'package.json': '{ "workspaces": { "packages": ["apps/*"] } }' })).packages('/project'))
      .toEqual(['apps/docs', 'apps/web'].map(p => `/project/${p}`));
  });

  it('runs per package only when the root has no ESLint config of its own', () => {
    const root = { ...files, 'package.json': '{ "workspaces": ["apps/*"] }' };
    expect(new WorkspacesService(memoryFs(root)).targets('/project')).toEqual(['/project/apps/docs', '/project/apps/web']);
    expect(new WorkspacesService(memoryFs({ ...root, 'eslint.config.mjs': '' })).targets('/project')).toEqual(['/project']);
    expect(new WorkspacesService(memoryFs({ 'package.json': '{}' })).targets('/project')).toEqual(['/project']);
  });
});
