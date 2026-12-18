import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { FsService } from '../core/fs.service.js';
import { FRAMEWORKS, type Framework, type Island, type PackageManager, PACKAGE, type Project } from '../frameworks.js';
import { ESLINT_CONFIG_FILES } from '../templates/template.service.js';
import { PackageManagerService } from './package-manager.service.js';

export interface PackageJson {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
}

/**
 * The technology an ESLint config sets up: `import ... from '@rorix/standards/<framework>'`, and for
 * Astro its `islands: [...]`. Nothing is guessed from package.json: `init` asks, and writes this import.
 */
export function configuredFramework(config: string): { framework: Framework; islands: Island[] } | undefined {
  const name = new RegExp(`['"]${PACKAGE}/([a-z-]+)['"]`).exec(config)?.[1];
  const framework = FRAMEWORKS.find(f => f === name);
  if (!framework) return undefined;
  const list = /islands\s*:\s*\[([^\]]*)\]/.exec(config)?.[1] ?? '';
  const islands = (['react', 'vue'] as Island[]).filter(i => new RegExp(`['"]${i}['"]`).test(list));
  return { framework, islands: framework === 'astro' ? islands : [] };
}

@Injectable()
export class FrameworkDetectorService {
  constructor(
    private readonly fs: FsService,
    private readonly pms: PackageManagerService,
  ) {}

  /** The framework already set up in this project's ESLint config, if any. */
  configured(cwd: string): { framework: Framework; islands: Island[] } | undefined {
    const file = ESLINT_CONFIG_FILES.find(f => this.fs.exists(join(cwd, f)));
    const text = file && this.fs.readText(join(cwd, file));
    return text ? configuredFramework(text) : undefined;
  }

  /** The project to work on. `framework` (from `init`'s question or `--framework`) wins over the ESLint config. */
  detect(cwd: string, overrides: { framework?: Framework; islands?: Island[]; pm?: PackageManager } = {}): Project {
    if (!this.fs.readJson<PackageJson>(join(cwd, 'package.json'))) throw new Error(`There's no package.json in ${cwd}, so this isn't a JavaScript/TypeScript project folder. Fix: run the command inside your project's folder.`);
    const found = overrides.framework ? { framework: overrides.framework, islands: overrides.islands ?? [] } : this.configured(cwd);
    if (!found) throw new Error(`This project isn't set up with ${PACKAGE} yet: no eslint.config file uses it (${cwd}). Fix: run \`npx @rorix/standards init\` first.`);
    const islands = found.framework === 'astro' ? found.islands : [];
    return { cwd, framework: found.framework, islands, pm: overrides.pm ?? this.pms.detect(cwd) };
  }
}
