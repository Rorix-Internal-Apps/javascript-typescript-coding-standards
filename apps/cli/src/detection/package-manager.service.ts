import { dirname, join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { FsService } from '../core/fs.service.js';
import type { PackageManager } from '../frameworks.js';

const LOCKFILES: [string, PackageManager][] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['package-lock.json', 'npm'],
  ['yarn.lock', 'yarn'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
];

@Injectable()
export class PackageManagerService {
  constructor(private readonly fs: FsService) {}

  /**
   * `packageManager` field first, then the lockfile; npm when there is neither. Looks in parent folders
   * too, because a workspace package uses its root's.
   */
  detect(cwd: string): PackageManager {
    for (let dir = cwd; ; dir = dirname(dir)) {
      const field = this.fs.readJson<{ packageManager?: string }>(join(dir, 'package.json'))?.packageManager;
      const name = field?.split('@')[0];
      if (name === 'pnpm' || name === 'npm' || name === 'yarn' || name === 'bun') return name;
      const lock = LOCKFILES.find(([file]) => this.fs.exists(join(dir, file)));
      if (lock) return lock[1];
      if (dirname(dir) === dir) return 'npm';
    }
  }

  /**
   * Arguments that add dev dependencies. `skipPeers`: npm treats a direct dependency's peers as top-level
   * and refuses the install when one conflicts with the project (e.g. TypeScript 7 vs the typescript-eslint
   * range); the caller then installs the right peer versions itself. Other package managers only warn.
   */
  addDevArgs(pm: PackageManager, specs: string[], { skipPeers = false } = {}): string[] {
    const verb = { npm: ['install', '--save-dev'], pnpm: ['add', '-D'], yarn: ['add', '-D'], bun: ['add', '-d'] }[pm];
    return [...verb, ...(skipPeers && pm === 'npm' ? ['--legacy-peer-deps'] : []), ...specs];
  }
}
