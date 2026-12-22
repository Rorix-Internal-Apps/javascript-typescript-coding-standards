import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { packageArgs, runCli, tempProject } from './helpers.js';

const cwd = tmpdir();

describe('standards CLI help', () => {
  it('help lists every command with examples and the docs link', () => {
    const { code, out } = runCli(cwd, 'help');
    expect(code).toBe(0);
    for (const command of ['init', 'check', 'fix', 'doctor', 'help']) expect(out).toContain(`  ${command}`);
    expect(out).toContain('Examples:');
    expect(out).toContain('Docs: https://github.com/');
  });

  it('<command> --help shows its options and examples', () => {
    const { code, out } = runCli(cwd, 'check', '--help');
    expect(code).toBe(0);
    expect(out).toContain('--report-overrides');
    expect(out).toContain('$ npx @rorix/standards check --strict-protected');
  });

  it('--version prints the version', () => {
    const { code, out } = runCli(cwd, '--version');
    expect(code).toBe(0);
    expect(out.trim()).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

describe('npx @rorix/standards init without a terminal', () => {
  const { run } = tempProject('standards-noterm-', { 'package.json': { name: 'noterm', private: true } });

  it('asks for --framework instead of guessing from package.json', () => {
    const { code, out } = run('init', '--no-install');
    expect(out).toContain("Can't ask which technology this project uses");
    expect(out).toContain('Fix: add --framework, e.g. `npx @rorix/standards init --framework react` (choices: ts-js, node, nest, react, next, vue, nuxt, angular, astro).');
    expect(code).toBe(1);
  });
});

describe('standards CLI on a fresh TypeScript project', () => {
  const { ctx, run } = tempProject('standards-tsjs-', {
    'package.json': { name: 'fresh', private: true, type: 'module' },
    'src/index.ts': 'export const add = (a: number, b: number): number => a + b;\n',
  });
  const read = (file: string) => readFileSync(join(ctx.dir, file), 'utf8');
  const write = (file: string, content: string) => {
    writeFileSync(join(ctx.dir, file), content);
  };

  it('init --yes installs the package and writes the wrapper files', () => {
    const { code, out } = run('init', '--yes', '--pm', 'npm', ...packageArgs('ts-js'));
    expect(out).toContain('installed @rorix/standards + ');
    expect(code).toBe(0);
    expect(read('eslint.config.mjs')).toContain('export default tsJsStandards({\n');
    expect(read('eslint.config.mjs')).toContain('  rules: {},\n');
    expect(JSON.parse(read('tsconfig.json'))).toEqual({ extends: '@rorix/standards/ts-js/tsconfig' });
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
    expect(out).toMatch(/Preset: @rorix\/standards\/ts-js \(@rorix\/standards@\d/);
    expect(out).toMatch(/ESLint\s+✔ 0 errors, 0 warnings/);
    expect(out).toMatch(/TypeScript\s+✔ no errors/);
    expect(code).toBe(0);
  });

  it('doctor passes', () => {
    const { code, out } = run('doctor');
    expect(out).toMatch(/Tools\s+✔/);
    expect(code).toBe(0);
  });

  it('check --report-overrides lists project changes with where they were set', () => {
    write('eslint.config.mjs', `import { tsJsStandards } from '@rorix/standards/ts-js';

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
    write('src/messy.ts', 'export const greeting = "hi"\n');
    expect(run('check').code).toBe(1);
    const { code, out } = run('fix');
    expect(out).toMatch(/Fixed\s+✔ 1 file\(s\) changed/);
    expect(code).toBe(0);
    expect(read('src/messy.ts')).toBe("export const greeting = 'hi';\n");
    expect(run('check').code).toBe(0);
  });
  it('fix --dry-run shows a diff and writes nothing; --type and --rule narrow the fixes', () => {
    write('eslint.config.mjs', "import { tsJsStandards } from '@rorix/standards/ts-js';\n\nexport default tsJsStandards();\n");
    write('src/style.ts', 'export const a = "x"\nexport const list = [1,2]\n');
    const dry = run('fix', '--dry-run');
    expect(dry.out).toContain('--- src/style.ts');
    expect(dry.out).toContain("+export const a = 'x';");
    expect(dry.out).toMatch(/Would fix\s+✔ 1 file\(s\) would change/);
    expect(read('src/style.ts')).toBe('export const a = "x"\nexport const list = [1,2]\n');
    expect(run('fix', '--rule', '@stylistic/quotes', 'src/style.ts').code).toBe(1);
    expect(read('src/style.ts')).toBe("export const a = 'x'\nexport const list = [1,2]\n");
    expect(run('fix', '--type', 'layout').code).toBe(0);
    expect(read('src/style.ts')).toBe("export const a = 'x';\nexport const list = [1, 2];\n");
  });

  it('fix lists what is left with a hint per rule', () => {
    write('src/any.ts', 'export function show(value: any): string {\n  return String(value);\n}\n');
    const { code, out } = run('fix');
    expect(code).toBe(1);
    expect(out).toMatch(/@typescript-eslint\/no-explicit-any: 1 {2}Disallow the `any` type \(https:\/\/typescript-eslint\.io\/rules\/no-explicit-any\/\)/);
  });

  it('baseline suppresses the remaining errors, so check passes while new violations still fail', () => {
    const base = run('baseline');
    expect(base.out).toMatch(/Baseline\s+✔ 1 problem\(s\) suppressed in 1 file\(s\)/);
    expect(base.code).toBe(0);
    expect(read('eslint-suppressions.json')).toContain('@typescript-eslint/no-explicit-any');
    const check = run('check');
    expect(check.out).toMatch(/ESLint\s+✔ 0 errors, 0 warnings \(formatting included\), 1 baselined/);
    expect(check.out).toMatch(/Baseline\s+✔ 1 problem/);
    expect(check.code).toBe(0);
    write('src/new.ts', 'export function again(value: any): string {\n  return String(value);\n}\n');
    expect(run('check').code).toBe(1);
    expect(run('baseline', '--status').out).toMatch(/@typescript-eslint\/no-explicit-any: 1/);
  });

  it('baseline --prune removes entries once they are fixed', () => {
    write('src/new.ts', 'export function again(value: unknown): string {\n  return String(value);\n}\n');
    write('src/any.ts', 'export function show(value: unknown): string {\n  return String(value);\n}\n');
    const prune = run('baseline', '--prune');
    expect(prune.out).toMatch(/pruned 1 suppression\(s\), 0 left/);
    expect(run('check').code).toBe(0);
  });

  it('explain shows the setting, the package default and the blocks that set it', () => {
    write('eslint.config.mjs', "import { tsJsStandards } from '@rorix/standards/ts-js';\n\nexport default tsJsStandards({ rules: { 'no-eval': 'warn' } });\n");
    const { code, out } = run('explain', 'no-eval', '--file', 'src/index.ts');
    expect(code).toBe(0);
    expect(out).toContain('no-eval (protected');
    expect(out).toMatch(/setting:\s+warn/);
    expect(out).toMatch(/package default:\s+error/);
    expect(out).toMatch(/set by:\s+@rorix\/ts-js\/rules → project\/rules/);
  });

  it('check --format json prints one JSON document', () => {
    write('src/bad.ts', 'export const b = eval("1");\n');
    const { code, stdout } = run('check', '--format', 'json');
    expect(code).toBe(1);
    const report = JSON.parse(stdout) as { ok: boolean; preset: string; problems: { rule: string; file: string }[] };
    expect(report.ok).toBe(false);
    expect(report.preset).toMatch(/^@rorix\/standards\/ts-js \(@rorix\/standards@\d/);
    expect(report.problems).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'no-eval', file: 'src/bad.ts' })]));
  });
});
