import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    /** Folder with the @rorix/standards tarball built from this checkout. */
    tarballs: string;
  }
}

/** Packs @rorix/standards (the CLI and every framework's config) once for all e2e files. */
export default function setup(project: TestProject): () => void {
  if (!existsSync(fileURLToPath(new URL('../../dist/configs/ts-js.js', import.meta.url)))) throw new Error('Build first: pnpm -r build');
  const tarballs = mkdtempSync(join(tmpdir(), 'standards-tgz-'));
  const pnpm = spawnSync('pnpm', ['--version']).status === 0 ? ['pnpm'] : ['corepack', 'pnpm'];
  execFileSync(pnpm[0] ?? 'pnpm', [...pnpm.slice(1), 'pack', '--pack-destination', tarballs], { cwd: fileURLToPath(new URL('../..', import.meta.url)), stdio: 'ignore' });
  project.provide('tarballs', tarballs);
  return () => {
    rmSync(tarballs, { recursive: true, force: true });
  };
}
