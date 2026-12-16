import { join } from 'node:path';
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

  /** `packageManager` field first, then the lockfile; npm when there is neither. */
  detect(cwd: string): PackageManager {
    const field = this.fs.readJson<{ packageManager?: string }>(join(cwd, 'package.json'))?.packageManager;
    const name = field?.split('@')[0];
    if (name === 'pnpm' || name === 'npm' || name === 'yarn' || name === 'bun') return name;
    return LOCKFILES.find(([file]) => this.fs.exists(join(cwd, file)))?.[1] ?? 'npm';
  }

  /** Arguments that add dev dependencies. */
  addDevArgs(pm: PackageManager, specs: string[]): string[] {
    const verb = { npm: ['install', '--save-dev'], pnpm: ['add', '-D'], yarn: ['add', '-D'], bun: ['add', '-d'] }[pm];
    return [...verb, ...specs];
  }
}
