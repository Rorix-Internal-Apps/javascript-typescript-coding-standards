import { dirname, join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { FsService } from '../core/fs.service.js';
import type { Project } from '../frameworks.js';

interface Setting {
  /** Detects the setting (any value counts: the project's choice wins). */
  present: RegExp;
  text: string;
}

/** Plan Section 9.3: the same install hardening as this repo. */
const SETTINGS: Partial<Record<Project['pm'], { file: string; settings: Setting[] }>> = {
  pnpm: {
    file: 'pnpm-workspace.yaml',
    settings: [
      { present: /^minimumReleaseAge:/m, text: 'minimumReleaseAge: 10080 # 7 days, in minutes' },
      { present: /^minimumReleaseAgeExclude:/m, text: "minimumReleaseAgeExclude:\n  - '@rorix/*'" },
      { present: /^trustPolicy:/m, text: 'trustPolicy: no-downgrade' },
      { present: /^blockExoticSubdeps:/m, text: 'blockExoticSubdeps: true' },
    ],
  },
  npm: {
    file: '.npmrc',
    settings: [
      { present: /^min-release-age\s*=/m, text: 'min-release-age=7' },
      { present: /^min-release-age-exclude\[\]\s*=\s*@rorix\/\*/m, text: 'min-release-age-exclude[]=@rorix/*' },
    ],
  },
};

@Injectable()
export class HardeningService {
  constructor(private readonly fs: FsService) {}

  /**
   * Where the settings go: the workspace root a package belongs to, else the project itself. Never higher,
   * so a user-level ~/.npmrc is never touched.
   */
  root(cwd: string): string {
    for (let dir = cwd; dirname(dir) !== dir; dir = dirname(dir)) {
      const pkg = this.fs.readJson<{ workspaces?: unknown }>(join(dir, 'package.json'));
      if (this.fs.exists(join(dir, 'pnpm-workspace.yaml')) || pkg?.workspaces) return dir;
    }
    return cwd;
  }

  /** Settings that are missing; undefined when we have no hardening for this package manager. */
  missing(project: Project): { file: string; path: string; missing: string[] } | undefined {
    const spec = SETTINGS[project.pm];
    if (!spec) return undefined;
    const path = join(this.root(project.cwd), spec.file);
    const text = this.fs.readText(path) ?? '';
    return { file: spec.file, path, missing: spec.settings.filter(s => !s.present.test(text)).map(s => s.text) };
  }

  /** Appends missing top-level settings; never changes existing ones. */
  apply(project: Project): string {
    const result = this.missing(project);
    if (!result) return `no install hardening for ${project.pm} yet (only pnpm and npm), so brand-new package versions aren't held back for 7 days`;
    if (!result.missing.length) return `kept ${result.file} (hardening already present)`;
    const { path } = result;
    const current = this.fs.readText(path) ?? '';
    const sep = current === '' || current.endsWith('\n') ? '' : '\n';
    this.fs.writeText(path, `${current}${sep}${result.missing.join('\n')}\n`);
    return `${current ? 'updated' : 'created'} ${result.file} (supply-chain hardening)`;
  }
}
