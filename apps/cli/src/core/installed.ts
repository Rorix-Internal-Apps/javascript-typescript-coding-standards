import { join } from 'node:path';
import type { FsService } from './fs.service.js';

export interface InstalledPackage {
  version: string;
  peerDependencies?: Record<string, string>;
}

/** Reads node_modules/<name>/package.json directly (works even when `exports` hides package.json). */
export const installed = (fs: FsService, cwd: string, name: string): InstalledPackage | undefined =>
  fs.readJson<InstalledPackage>(join(cwd, 'node_modules', name, 'package.json'));
