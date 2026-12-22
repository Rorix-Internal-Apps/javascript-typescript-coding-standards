import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { packageArgs, scaffold } from './helpers.js';

describe('standards CLI on a Nuxt project with @nuxt/eslint', () => {
  const { ctx, runIn } = scaffold(
    'standards-nuxt-',
    'npx',
    ['--yes', 'create-nuxt@4.1.1', 'app', '--template', 'minimal', '--packageManager', 'npm', '--gitInit', 'false', '--no-modules'],
    dir => execFileSync('npx', ['--yes', 'nuxi@4.1.1', 'module', 'add', 'eslint'], { cwd: dir, stdio: 'ignore' }),
  );

  it('init --yes --force --fix wires our rules into withNuxt, and check passes', () => {
    const init = runIn('init', '--yes', '--force', '--fix', ...packageArgs('nuxt'));
    expect(init.out).toContain('Framework: nuxt → @rorix/standards/nuxt');
    expect(init.out).toContain('kept tsconfig.json (Nuxt generates');
    expect(init.code).toBe(0);
    expect(readFileSync(join(ctx.dir, 'eslint.config.mjs'), 'utf8')).toContain('export default withNuxtStandards({\n');
    const check = runIn('check');
    expect(check.out).toMatch(/ESLint\s+✔ 0 errors/);
    expect(check.out).toMatch(/TypeScript\s+✔ no errors \(nuxi typecheck\)/);
    expect(check.code).toBe(0);
  });

  it('CI fallback: without a prepared .nuxt folder, lints with createConfigForNuxt and says so', () => {
    rmSync(join(ctx.dir, '.nuxt'), { recursive: true, force: true });
    const r = spawnSync('npx', ['eslint', '.'], { cwd: ctx.dir, encoding: 'utf8' });
    expect(r.stderr).toContain('no prepared .nuxt folder');
    expect(r.status).toBe(0);
  });
});
