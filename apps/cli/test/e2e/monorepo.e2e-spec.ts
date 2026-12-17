import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { packageArgs, tempProject } from './helpers.js';

describe('standards CLI in an npm workspaces monorepo', () => {
  const { ctx, run } = tempProject('standards-mono-', {
    'package.json': { name: 'mono', private: true, workspaces: ['packages/*'] },
    'packages/api/package.json': { name: 'api', private: true, type: 'module', devDependencies: { '@types/node': '^24.0.0' } },
    // Each package names its technology in its ESLint config (as after running `npx @rorix/standards init` in it).
    'packages/api/eslint.config.mjs': "import { nodeStandards } from '@rorix/standards/node';\n\nexport default nodeStandards();\n",
    'packages/web/eslint.config.mjs': "import { reactStandards } from '@rorix/standards/react';\n\nexport default reactStandards();\n",
    'packages/api/src/main.ts': 'export const port = Number(process.env.PORT ?? 3000);\n',
    'packages/web/package.json': { name: 'web', private: true, type: 'module', dependencies: { react: '^19.0.0' }, devDependencies: { '@types/react': '^19.0.0' } },
    'packages/web/src/App.tsx': 'export function App() {\n  return <h1>Hello</h1>;\n}\n',
  });

  it('init sets up each package with the technology its ESLint config names; shared files go in the root', () => {
    const { code, out } = run('init', '--yes', ...packageArgs());
    expect(out).toContain('Workspace: setting up 2 package(s)');
    expect(out).toContain('▸ packages/api');
    expect(out).toContain('Framework: node → @rorix/standards/node');
    expect(out).toContain('▸ packages/web');
    expect(out).toContain('Framework: react → @rorix/standards/react');
    expect(code).toBe(0);
    expect(existsSync(join(ctx.dir, 'packages/api/eslint.config.mjs'))).toBe(true);
    expect(existsSync(join(ctx.dir, 'packages/web/eslint.config.mjs'))).toBe(true);
    expect(existsSync(join(ctx.dir, '.vscode/settings.json'))).toBe(true);
    expect(existsSync(join(ctx.dir, '.editorconfig'))).toBe(true);
    expect(existsSync(join(ctx.dir, 'packages/api/.vscode'))).toBe(false);
    expect(existsSync(join(ctx.dir, '.npmrc'))).toBe(true);
    expect(existsSync(join(ctx.dir, 'packages/api/.npmrc'))).toBe(false);
  });

  it('check runs per package from the root', () => {
    const { code, out } = run('check');
    expect(out).toContain('▸ packages/api');
    expect(out).toContain('Preset: @rorix/standards/node (@rorix/standards@');
    expect(out).toContain('▸ packages/web');
    expect(out).toContain('Preset: @rorix/standards/react (@rorix/standards@');
    expect(out).not.toMatch(/✖/);
    expect(code).toBe(0);
  });

  it('check --format json reports every package; doctor passes', () => {
    const { stdout } = run('check', '--format', 'json');
    const report = JSON.parse(stdout) as { ok: boolean; workspaces: { path: string; ok: boolean }[] };
    expect(report).toMatchObject({ ok: true, workspaces: [{ path: 'packages/api', ok: true }, { path: 'packages/web', ok: true }] });
    expect(run('doctor').code).toBe(0);
    expect(readFileSync(join(ctx.dir, '.vscode/settings.json'), 'utf8')).toContain('"typescriptreact"');
  });
});
