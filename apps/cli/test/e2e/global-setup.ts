import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    /** Folder with a tarball of every standards package (nothing is on npm yet). */
    tarballs: string;
  }
}

/** Packs every standards package once for all e2e files. pnpm pack turns `workspace:^` into a real range. */
export default function setup(project: TestProject): () => void {
  if (!existsSync(fileURLToPath(new URL('../../dist/standards.js', import.meta.url)))) throw new Error('Build first: pnpm -r build');
  const packages = fileURLToPath(new URL('../../../../packages/', import.meta.url));
  const tarballs = mkdtempSync(join(tmpdir(), 'standards-tgz-'));
  const pnpm = spawnSync('pnpm', ['--version']).status === 0 ? ['pnpm'] : ['corepack', 'pnpm'];
  for (const name of readdirSync(packages).filter(n => n.endsWith('-standards'))) {
    execFileSync(pnpm[0] ?? 'pnpm', [...pnpm.slice(1), 'pack', '--pack-destination', tarballs], { cwd: join(packages, name), stdio: 'ignore' });
  }
  project.provide('tarballs', tarballs);
  return () => {
    rmSync(tarballs, { recursive: true, force: true });
  };
}
