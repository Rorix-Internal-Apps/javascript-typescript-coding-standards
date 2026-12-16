import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Runs the built CLI (dist/standards.js) against a fresh TypeScript project.
// The standards package is installed from a local tarball, because nothing is published yet.
const cli = fileURLToPath(new URL('../dist/standards.js', import.meta.url));
const packages = fileURLToPath(new URL('../../../packages/', import.meta.url));
let dir: string;
let tarballs: string;

// pnpm pack turns `workspace:^` into a real version range (npm pack doesn't). CI has pnpm on PATH; locally corepack works too.
const pnpm = spawnSync('pnpm', ['--version']).status === 0 ? ['pnpm'] : ['corepack', 'pnpm'];
const pack = (name: string): string => {
  execFileSync(pnpm[0] ?? 'pnpm', [...pnpm.slice(1), 'pack', '--pack-destination', tarballs], { cwd: join(packages, `${name}-standards`), stdio: 'ignore' });
  return `file:${join(tarballs, `rorix-${name}-standards-0.0.0.tgz`)}`;
};
const packageArgs = (...names: string[]) => names.flatMap(n => ['--package', pack(n)]);

const run = (...args: string[]) => {
  const r = spawnSync(process.execPath, [cli, ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const read = (file: string) => readFileSync(join(dir, file), 'utf8');

beforeAll(() => {
  if (!existsSync(cli)) throw new Error('Build the CLI first: pnpm -r build');
  tarballs = mkdtempSync(join(tmpdir(), 'standards-tgz-'));
  dir = mkdtempSync(join(tmpdir(), 'standards-e2e-'));
  writeFileSync(join(dir, 'package.json'), `${JSON.stringify({ name: 'fresh', private: true, type: 'module' }, null, 2)}\n`);
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'src/index.ts'), 'export const add = (a: number, b: number): number => a + b;\n');
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
  rmSync(tarballs, { recursive: true, force: true });
});

describe('standards CLI help', () => {
  it('help lists every command with examples and the docs link', () => {
    const { code, out } = run('help');
    expect(code).toBe(0);
    for (const command of ['init', 'check', 'fix', 'doctor', 'help']) expect(out).toContain(`  ${command}`);
    expect(out).toContain('Examples:');
    expect(out).toContain('Docs: https://github.com/');
  });

  it('<command> --help shows its options and examples', () => {
    const { code, out } = run('check', '--help');
    expect(code).toBe(0);
    expect(out).toContain('--report-overrides');
    expect(out).toContain('$ standards check --strict-protected');
  });

  it('--version prints the version', () => {
    const { code, out } = run('--version');
    expect(code).toBe(0);
    expect(out.trim()).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

describe('standards CLI on a fresh TypeScript project', () => {
  it('init --yes installs the package and writes the wrapper files', () => {
    const { code, out } = run('init', '--yes', '--pm', 'npm', ...packageArgs('ts-js'));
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

describe('standards CLI on a `nest new` project', () => {
  let nestDir: string;
  beforeAll(() => {
    nestDir = mkdtempSync(join(tmpdir(), 'standards-nest-'));
    // Pinned so the scaffold only changes with a reviewed version bump.
    execFileSync('npx', ['--yes', '@nestjs/cli@12.0.15', 'new', '.', '--skip-git', '--package-manager', 'npm', '--no-observe'], { cwd: nestDir, stdio: 'ignore' });
  });
  afterAll(() => {
    rmSync(nestDir, { recursive: true, force: true });
  });
  const runIn = (...args: string[]) => {
    const r = spawnSync(process.execPath, [cli, ...args], { cwd: nestDir, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
    return { code: r.status, out: `${r.stdout}${r.stderr}` };
  };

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

/** Scaffolders pick a package manager from npm_config_user_agent, which says pnpm when the tests run under pnpm. */
const scaffoldEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== 'npm_config_user_agent'));

/**
 * Generates a project with an official scaffolder into <temp>/app (scaffolders name the package
 * after the folder, and temp folder names aren't valid package names), then runs the CLI there.
 */
function scaffold(prefix: string, command: string, args: string[], after?: (dir: string) => void) {
  const ctx = { dir: '' };
  let root = '';
  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), prefix));
    execFileSync(command, args, { cwd: root, stdio: 'ignore', env: scaffoldEnv });
    ctx.dir = join(root, 'app');
    after?.(ctx.dir);
  });
  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });
  const runIn = (...cliArgs: string[]) => {
    const r = spawnSync(process.execPath, [cli, ...cliArgs], { cwd: ctx.dir, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
    return { code: r.status, out: `${r.stdout}${r.stderr}` };
  };
  return { ctx, runIn };
}

// Generator versions are pinned, so a scaffold only changes with a reviewed version bump.
describe('standards CLI on a create-next-app project', () => {
  const { runIn } = scaffold('standards-next-', 'npx', ['--yes', 'create-next-app@16.5.1', 'app', '--ts', '--eslint', '--app', '--no-tailwind', '--no-src-dir', '--import-alias', '@/*', '--use-npm', '--yes', '--disable-git']);

  it('init --yes --force --fix replaces the Next ESLint config, and check passes', () => {
    const init = runIn('init', '--yes', '--force', '--fix', ...packageArgs('next', 'react', 'ts-js'));
    expect(init.out).toContain('Framework: next → @rorix/next-standards');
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
  });
});

describe('standards CLI on a Vite React project', () => {
  const { ctx, runIn } = scaffold('standards-vite-', 'npm', ['create', '--yes', 'vite@9.4.0', 'app', '--', '--template', 'react-ts', '--no-interactive']);

  it('init --yes --fix sets up TypeScript 6, extends tsconfig.app.json, and check passes', () => {
    const init = runIn('init', '--yes', '--fix', ...packageArgs('react', 'ts-js'));
    expect(init.out).toContain('Framework: react → @rorix/react-standards');
    expect(init.out).toMatch(/typescript 7\.\d+\.\d+ is newer than the standards support/);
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

describe('standards CLI on a Nuxt project with @nuxt/eslint', () => {
  const { ctx, runIn } = scaffold(
    'standards-nuxt-',
    'npx',
    ['--yes', 'create-nuxt@4.1.1', 'app', '--template', 'minimal', '--packageManager', 'npm', '--gitInit', 'false', '--no-modules'],
    dir => execFileSync('npx', ['--yes', 'nuxi@4.1.1', 'module', 'add', 'eslint'], { cwd: dir, stdio: 'ignore' }),
  );

  it('init --yes --force --fix wires our rules into withNuxt, and check passes', () => {
    const init = runIn('init', '--yes', '--force', '--fix', ...packageArgs('nuxt', 'vue', 'ts-js'));
    expect(init.out).toContain('Framework: nuxt → @rorix/nuxt-standards');
    expect(init.out).toContain('kept tsconfig.json (Nuxt generates');
    expect(init.code).toBe(0);
    expect(readFileSync(join(ctx.dir, 'eslint.config.mjs'), 'utf8')).toContain('withNuxtStandards()');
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

describe('standards CLI on an `ng new` project', () => {
  const { ctx, runIn } = scaffold('standards-ng-', 'npx', ['--yes', '@angular/cli@22.3.0', 'new', 'app', '--defaults', '--skip-git', '--package-manager', 'npm', '--ssr=false', '--style=css']);

  it('init --yes --fix extends the root tsconfig, and check passes with ngc for app and spec', () => {
    const init = runIn('init', '--yes', '--fix', ...packageArgs('angular', 'ts-js'));
    expect(init.out).toContain('Framework: angular → @rorix/angular-standards');
    expect(init.out).toContain('updated tsconfig.json (extends @rorix/angular-standards/tsconfig)');
    expect(init.code).toBe(0);
    const check = runIn('check');
    expect(check.out).toMatch(/ESLint\s+✔ 0 errors/);
    expect(check.out).toMatch(/TypeScript\s+✔ no errors \(ngc \.\/tsconfig\.app\.json, ngc \.\/tsconfig\.spec\.json\)/);
    expect(check.code).toBe(0);
    const scripts = (JSON.parse(readFileSync(join(ctx.dir, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
    expect(scripts.typecheck).toBe('ngc -p ./tsconfig.app.json --noEmit && ngc -p ./tsconfig.spec.json --noEmit');
    expect(spawnSync('npx', ['ng', 'build'], { cwd: ctx.dir }).status).toBe(0);
  });
});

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
