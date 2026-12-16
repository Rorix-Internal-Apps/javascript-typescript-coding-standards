import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { FsService } from './fs.service.js';

export interface InstalledPackage {
  version: string;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/** Reads node_modules/<name>/package.json directly (works even when `exports` hides package.json). */
export const installed = (fs: FsService, cwd: string, name: string): InstalledPackage | undefined =>
  fs.readJson<InstalledPackage>(join(cwd, 'node_modules', name, 'package.json'));

/**
 * Peer tools of a standards package and of every parent layer it depends on (nest → node → ts-js).
 * A child layer's range wins over its parent's.
 */
export function layerPeers(fs: FsService, cwd: string, name: string): Record<string, string> {
  const peers: Record<string, string> = {};
  let manifest: string | undefined = join(cwd, 'node_modules', name, 'package.json');
  while (manifest) {
    const pkg: InstalledPackage | undefined = fs.readJson<InstalledPackage>(manifest);
    if (!pkg) break;
    for (const [peer, range] of Object.entries(pkg.peerDependencies ?? {})) peers[peer] ??= range;
    const parent: string | undefined = Object.keys(pkg.dependencies ?? {}).find(d => /^@rorix\/.+-standards$/.test(d));
    manifest = parent && join(dirname(createRequire(manifest).resolve(`${parent}/package.json`)), 'package.json');
  }
  return peers;
}
