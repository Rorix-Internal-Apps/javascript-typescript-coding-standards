import { describe, expect, it } from 'vitest';
import { packageArgs, scaffold } from './helpers.js';

describe('standards CLI on a create-next-app project', () => {
  const { runIn } = scaffold('standards-next-', 'npx', ['--yes', 'create-next-app@16.5.1', 'app', '--ts', '--eslint', '--app', '--no-tailwind', '--no-src-dir', '--import-alias', '@/*', '--use-npm', '--yes', '--disable-git']);

  it('init --yes keeps the Next ESLint config and lists it under Action needed', () => {
    const { code, out } = runIn('init', '--yes', ...packageArgs('next'));
    expect(code).toBe(0);
    const actions = out.slice(out.lastIndexOf('Action needed:'));
    expect(actions).toContain("! eslint.config.mjs doesn't use @rorix/standards/next, so the standards aren't applied yet. Fix: choose one:");
    expect(actions).toContain('export default nextStandards({}, ...yourCurrentConfig);');
    expect(actions).toContain('run `npx @rorix/standards init --force`');
  });

  it('init --yes --force --fix replaces the Next ESLint config, and check passes', () => {
    const init = runIn('init', '--yes', '--force', '--fix', ...packageArgs('next'));
    expect(init.out).toContain('Framework: next → @rorix/standards/next');
    expect(init.out).toContain('replaced eslint.config.mjs');
    expect(init.code).toBe(0);
    const check = runIn('check');
    expect(check.out).toMatch(/ESLint\s+✔ 0 errors/);
    expect(check.out).toMatch(/TypeScript\s+✔ no errors/);
    expect(check.code).toBe(0);
  });

  it('init without --force keeps the Next ESLint config and says so', () => {
    const { out } = runIn('init', '--yes', '--no-install');
    expect(out).toContain('kept eslint.config.mjs');
    expect(out).not.toContain('Action needed:');
  });
});
