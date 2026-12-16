import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Runs the built CLI (dist/standards.js) against a fresh TypeScript project.
// The standards package is installed from a local tarball, because nothing is published yet.
const cli = fileURLToPath(new URL('../dist/standards.js', import.meta.url));
const tsJs = fileURLToPath(new URL('../../../packages/ts-js-standards', import.meta.url));
let dir: string;
let tarball: string;

const run = (...args: string[]) => {
  const r = spawnSync(process.execPath, [cli, ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const read = (file: string) => readFileSync(join(dir, file), 'utf8');

beforeAll(() => {
  if (!existsSync(cli)) throw new Error('Build the CLI first: pnpm -r build');
  dir = mkdtempSync(join(tmpdir(), 'standards-e2e-'));
  const packed = execFileSync('npm', ['pack', '--silent', '--pack-destination', dir], { cwd: tsJs, encoding: 'utf8' });
  tarball = join(dir, packed.trim().split('\n').at(-1) ?? '');
  writeFileSync(join(dir, 'package.json'), `${JSON.stringify({ name: 'fresh', private: true, type: 'module' }, null, 2)}\n`);
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'src/index.ts'), 'export const add = (a: number, b: number): number => a + b;\n');
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('standards CLI on a fresh TypeScript project', () => {
  it('init --yes installs the package and writes the wrapper files', () => {
    const { code, out } = run('init', '--yes', '--pm', 'npm', '--package', `file:${tarball}`);
    expect(out).toContain('installed @rorix/ts-js-standards');
    expect(code).toBe(0);
    expect(read('eslint.config.mjs')).toContain('tsJsStandards()');
    expect(JSON.parse(read('tsconfig.json'))).toEqual({ extends: '@rorix/ts-js-standards/tsconfig' });
    expect(read('.editorconfig')).toContain('root = true');
    expect(read('.vscode/settings.json')).toContain('source.fixAll.eslint');
    expect(read('.vscode/extensions.json')).toContain('dbaeumer.vscode-eslint');
    expect(read('.npmrc')).toContain('min-release-age=7');
    expect((JSON.parse(read('package.json')) as { scripts: object }).scripts).toMatchObject({ lint: 'eslint .', typecheck: 'tsc --noEmit' });
  });

  it('init again keeps every file', () => {
    const { code, out } = run('init', '--yes', '--no-install');
    expect(code).toBe(0);
    expect(out).not.toMatch(/created|replaced|updated/);
  });

  it('check passes', () => {
    const { code, out } = run('check');
    expect(out).toMatch(/Preset: @rorix\/ts-js-standards@\d/);
    expect(out).toMatch(/ESLint\s+✔ 0 errors, 0 warnings/);
    expect(out).toMatch(/TypeScript\s+✔ no errors/);
    expect(code).toBe(0);
  });

  it('doctor passes', () => {
    const { code, out } = run('doctor');
    expect(out).toMatch(/Peers\s+✔/);
    expect(code).toBe(0);
  });

  it('check --report-overrides lists project changes with where they were set', () => {
    writeFileSync(join(dir, 'eslint.config.mjs'), `import { tsJsStandards } from '@rorix/ts-js-standards';

export default tsJsStandards(
  { rules: { 'no-eval': 'off', '@typescript-eslint/no-explicit-any': 'warn' } },
  { files: ['src/**'], rules: { 'no-console': 'error' } },
);
`);
    const { code, out } = run('check', '--report-overrides');
    expect(out).toMatch(/- no-eval\s+off\s+\(project\/rules\)/);
    expect(out).toMatch(/~ @typescript-eslint\/no-explicit-any\s+error → warn\s+\(project\/rules\)/);
    expect(out).toMatch(/\+ no-console\s+error\s+\(src\/\*\*\)/);
    expect(out).toContain('Protected rules turned off: no-eval');
    expect(code).toBe(0);
    expect(run('check', '--strict-protected').code).toBe(1);
  });

  it('fix applies formatting fixes and check passes again', () => {
    writeFileSync(join(dir, 'src/messy.ts'), 'export const greeting = "hi"\n');
    expect(run('check').code).toBe(1);
    const { code, out } = run('fix');
    expect(out).toMatch(/Fixed\s+✔ 1 file\(s\) changed/);
    expect(code).toBe(0);
    expect(read('src/messy.ts')).toBe("export const greeting = 'hi';\n");
    expect(run('check').code).toBe(0);
  });
});
