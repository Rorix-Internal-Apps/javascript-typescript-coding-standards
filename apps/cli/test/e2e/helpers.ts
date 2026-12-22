import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, inject } from 'vitest';

// The published entry point: it checks the Node.js version, then loads dist/standards.js.
export const cli = fileURLToPath(new URL('../../bin/standards.js', import.meta.url));

const version = (JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string }).version;

/** `--package file:<tarball>` for @rorix/standards (call inside a test), plus `--framework` and Astro `--island`s when given. */
export const packageArgs = (framework?: string, ...islands: string[]): string[] => [
  ...(framework ? ['--framework', framework] : []),
  ...islands.flatMap(i => ['--island', i]),
  '--package',
  `file:${join(inject('tarballs'), `rorix-standards-${version}.tgz`)}`,
];

/** Scaffolders pick a package manager from npm_config_user_agent, which says pnpm when the tests run under pnpm. */
export const scaffoldEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== 'npm_config_user_agent'));

export const runCli = (cwd: string, ...args: string[]) => {
  const r = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  return { code: r.status, out: `${r.stdout}${r.stderr}`, stdout: r.stdout };
};

export const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

/** A project in a temp folder: `files` maps paths to contents (objects are written as JSON). */
export function tempProject(prefix: string, files: Record<string, string | object>) {
  const ctx = { dir: '' };
  beforeAll(() => {
    ctx.dir = mkdtempSync(join(tmpdir(), prefix));
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(ctx.dir, path)), { recursive: true });
      writeFileSync(join(ctx.dir, path), typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}\n`);
    }
  });
  afterAll(() => {
    rmSync(ctx.dir, { recursive: true, force: true });
  });
  return { ctx, run: (...args: string[]) => runCli(ctx.dir, ...args) };
}

/**
 * Generates a project with an official scaffolder into <temp>/app (scaffolders name the package
 * after the folder, and temp folder names aren't valid package names). Versions are pinned, so a
 * scaffold only changes with a reviewed version bump.
 */
export function scaffold(prefix: string, command: string, args: string[], after?: (dir: string) => void) {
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
  return { ctx, runIn: (...args: string[]) => runCli(ctx.dir, ...args) };
}
