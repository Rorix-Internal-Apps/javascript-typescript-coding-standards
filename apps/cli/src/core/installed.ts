import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { type Project, packageName } from '../frameworks.js';
import type { FsService } from './fs.service.js';

export interface InstalledPackage {
  version: string;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}

/** node_modules/<name>/package.json, in cwd or a parent (works even when `exports` hides package.json). */
const manifestOf = (fs: FsService, cwd: string, name: string): string | undefined => fs.findUp(cwd, join('node_modules', name, 'package.json'));

export const installed = (fs: FsService, cwd: string, name: string): InstalledPackage | undefined => {
  const manifest = manifestOf(fs, cwd, name);
  return manifest === undefined ? undefined : fs.readJson<InstalledPackage>(manifest);
};

/** A tool's executable in node_modules/.bin, in cwd or a parent (workspace packages use the root's). */
export const binPath = (fs: FsService, cwd: string, bin: string): string | undefined => fs.findUp(cwd, join('node_modules', '.bin', bin));

/**
 * Peer tools of a standards package and of every parent layer it depends on (nest → node → ts-js).
 * A child layer's range wins over its parent's.
 */
export function layerPeers(fs: FsService, cwd: string, name: string): Record<string, string> {
  const peers: Record<string, string> = {};
  let manifest: string | undefined = manifestOf(fs, cwd, name);
  while (manifest) {
    const pkg: InstalledPackage | undefined = fs.readJson<InstalledPackage>(manifest);
    if (!pkg) break;
    for (const [peer, range] of Object.entries(pkg.peerDependencies ?? {})) {
      // Optional peers (e.g. Astro's island packages) are installed only when the project uses them.
      if (!pkg.peerDependenciesMeta?.[peer]?.optional) peers[peer] ??= range;
    }
    const parent: string | undefined = Object.keys(pkg.dependencies ?? {}).find(d => /^@rorix\/.+-standards$/.test(d));
    manifest = parent && join(dirname(createRequire(manifest).resolve(`${parent}/package.json`)), 'package.json');
  }
  return peers;
}

/** Peer tools the project needs: its standards package's layers, plus those of its Astro islands. */
export function projectPeers(fs: FsService, project: Project): Record<string, string> {
  // Later sources win in Object.assign, so the project's own package goes last.
  const peers: Record<string, string> = {};
  for (const f of [...(project.islands ?? []), project.framework]) Object.assign(peers, layerPeers(fs, project.cwd, packageName(f)));
  return peers;
}
