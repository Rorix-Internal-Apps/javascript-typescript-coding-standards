import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { FsService } from '../core/fs.service.js';
import type { Framework, Island, PackageManager, Project } from '../frameworks.js';
import { PackageManagerService } from './package-manager.service.js';

export interface PackageJson {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
}

/** First match wins (plan Section 8). */
const RULES: [string, Framework][] = [
  ['@nestjs/core', 'nest'],
  ['next', 'next'],
  ['nuxt', 'nuxt'],
  ['@angular/core', 'angular'],
  ['astro', 'astro'],
  ['vue', 'vue'],
  ['react', 'react'],
  ['@types/node', 'node'],
];

@Injectable()
export class FrameworkDetectorService {
  constructor(
    private readonly fs: FsService,
    private readonly pms: PackageManagerService,
  ) {}

  detectFramework(pkg: PackageJson): Framework {
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    return RULES.find(([dep]) => dep in deps)?.[1] ?? 'ts-js';
  }

  detect(cwd: string, overrides: { framework?: Framework; pm?: PackageManager } = {}): Project {
    const pkg = this.fs.readJson<PackageJson>(join(cwd, 'package.json'));
    if (!pkg) throw new Error(`No package.json in ${cwd}. Run this inside a JavaScript/TypeScript project.`);
    const framework = overrides.framework ?? this.detectFramework(pkg);
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    const islands = framework === 'astro' ? (['react', 'vue'] as Island[]).filter(i => i in deps) : [];
    return { cwd, framework, pm: overrides.pm ?? this.pms.detect(cwd), islands };
  }
}
