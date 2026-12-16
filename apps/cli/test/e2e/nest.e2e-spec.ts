import { describe, expect, it } from 'vitest';
import { packageArgs, scaffold } from './helpers.js';

describe('standards CLI on a `nest new` project', () => {
  const { runIn } = scaffold('standards-nest-', 'npx', ['--yes', '@nestjs/cli@12.0.15', 'new', 'app', '--skip-git', '--package-manager', 'npm', '--no-observe']);

  it('init --yes and check pass with no manual edits', () => {
    const init = runIn('init', '--yes', ...packageArgs('nest', 'node', 'ts-js'));
    expect(init.out).toContain('Framework: nest → @rorix/nest-standards');
    expect(init.code).toBe(0);
    const check = runIn('check');
    expect(check.out).toMatch(/ESLint\s+✔ 0 errors/);
    expect(check.out).toMatch(/TypeScript\s+✔ no errors/);
    expect(check.code).toBe(0);
  });

  it('doctor passes and points at the leftover oxlint script and Prettier config', () => {
    const { code, out } = runIn('doctor');
    expect(out).toMatch(/Peers\s+✔/);
    expect(out).toMatch(/Scripts\s+! "lint" runs `oxlint/);
    expect(out).toMatch(/Formatter\s+! found \.prettierrc/);
    expect(code).toBe(0);
  });
});
