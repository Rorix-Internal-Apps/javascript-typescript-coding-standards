import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { packageArgs, scaffold, scaffoldEnv } from './helpers.js';

describe('standards CLI on an Astro project with React and Vue islands', () => {
  const { ctx, runIn } = scaffold(
    'standards-astro-',
    'npm',
    ['create', '--yes', 'astro@5.3.3', 'app', '--', '--template', 'minimal', '--install', '--no-git', '--yes', '--skip-houston'],
    dir => execFileSync('npx', ['astro', 'add', 'react', 'vue', '--yes'], { cwd: dir, stdio: 'ignore', env: scaffoldEnv }),
  );

  it('init --yes --fix finds the islands, and check passes with astro check', () => {
    const init = runIn('init', '--yes', '--fix', ...packageArgs('astro', 'react', 'vue', 'ts-js'));
    expect(init.out).toContain('Framework: astro → @rorix/astro-standards · islands: react, vue');
    expect(init.code).toBe(0);
    expect(readFileSync(join(ctx.dir, 'eslint.config.mjs'), 'utf8')).toContain("astroStandards({ islands: ['react', 'vue'] })");
    const check = runIn('check');
    expect(check.out).toMatch(/ESLint\s+✔ 0 errors/);
    expect(check.out).toMatch(/TypeScript\s+✔ no errors \(astro check\)/);
    expect(check.code).toBe(0);
    expect(spawnSync('npx', ['astro', 'build'], { cwd: ctx.dir }).status).toBe(0);
  });
});
