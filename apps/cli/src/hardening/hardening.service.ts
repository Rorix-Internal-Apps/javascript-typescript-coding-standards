import { join } from 'node:path';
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

  /** Settings that are missing; undefined when we have no hardening for this package manager. */
  missing(project: Project): { file: string; missing: string[] } | undefined {
    const spec = SETTINGS[project.pm];
    if (!spec) return undefined;
    const text = this.fs.readText(join(project.cwd, spec.file)) ?? '';
    return { file: spec.file, missing: spec.settings.filter(s => !s.present.test(text)).map(s => s.text) };
  }

  /** Appends missing top-level settings; never changes existing ones. */
  apply(project: Project): string {
    const result = this.missing(project);
    if (!result) return `no install hardening available for ${project.pm} yet (pnpm and npm are supported)`;
    if (!result.missing.length) return `kept ${result.file} (hardening already present)`;
    const path = join(project.cwd, result.file);
    const current = this.fs.readText(path) ?? '';
    const sep = current === '' || current.endsWith('\n') ? '' : '\n';
    this.fs.writeText(path, `${current}${sep}${result.missing.join('\n')}\n`);
    return `${current ? 'updated' : 'created'} ${result.file} (supply-chain hardening)`;
  }
}
