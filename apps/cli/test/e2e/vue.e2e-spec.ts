import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { packageArgs, scaffold } from './helpers.js';

describe('standards CLI on a create-vue project', () => {
  const { ctx, runIn } = scaffold('standards-vue-', 'npx', ['--yes', 'create-vue@3.24.0', 'app', '--ts', '--eslint']);

  it('init --yes --force --fix replaces eslint.config.ts in place, and check passes with vue-tsc', () => {
    const init = runIn('init', '--yes', '--force', '--fix', ...packageArgs('vue', 'ts-js'));
    expect(init.out).toContain('Framework: vue → @rorix/vue-standards');
    expect(init.out).toContain('replaced eslint.config.ts');
    expect(init.out).not.toContain('not ESLint');
    expect(init.code).toBe(0);
    const check = runIn('check');
    expect(check.out).toMatch(/ESLint\s+✔ 0 errors/);
    expect(check.out).toMatch(/TypeScript\s+✔ no errors \(vue-tsc\)/);
    expect(check.code).toBe(0);
    expect(spawnSync('npm', ['run', 'build'], { cwd: ctx.dir }).status).toBe(0);
  });
});
