import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { packageArgs, scaffold } from './helpers.js';

describe('standards CLI on a Vite React project', () => {
  const { ctx, runIn } = scaffold('standards-vite-', 'npm', ['create', '--yes', 'vite@9.4.0', 'app', '--', '--template', 'react-ts', '--no-interactive']);

  it('init --yes --fix sets up TypeScript 6, extends tsconfig.app.json, and check passes', () => {
    const init = runIn('init', '--yes', '--fix', ...packageArgs('react'));
    expect(init.out).toContain('Framework: react → @rorix/standards/react');
    expect(init.out).toMatch(/typescript 7\.\d+\.\d+ is newer than these standards support/);
    // Repeated after the install output, so it isn't lost.
    const actions = init.out.slice(init.out.lastIndexOf('Action needed:'));
    expect(actions).toMatch(/! typescript 7\.\d+\.\d+ is newer than these standards support/);
    expect(actions).toContain('! The "lint" script runs `oxlint`, not ESLint, so `npm run lint` skips the standards. Fix: change it to "eslint ." in package.json.');
    expect(init.out).toContain('updated ./tsconfig.app.json');
    expect(init.code).toBe(0);
    const check = runIn('check');
    expect(check.out).toMatch(/ESLint\s+✔ 0 errors/);
    expect(check.out).toMatch(/TypeScript\s+✔ no errors/);
    expect(check.code).toBe(0);
    expect(spawnSync('npm', ['run', 'build'], { cwd: ctx.dir }).status).toBe(0);
    expect((JSON.parse(readFileSync(join(ctx.dir, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts.typecheck).toBe('tsc -b');
  });
});
