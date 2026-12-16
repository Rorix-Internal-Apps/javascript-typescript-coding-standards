import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { FsService } from '../core/fs.service.js';
import { ProcessService } from '../core/process.service.js';
import { resolveFromProject } from '../core/project-require.js';
import type { Project, StepResult } from '../frameworks.js';
import { TemplateService } from '../templates/template.service.js';

@Injectable()
export class TypecheckRunnerService {
  constructor(
    private readonly fs: FsService,
    private readonly process: ProcessService,
    private readonly templates: TemplateService,
  ) {}

  /** Runs the project's own `tsc --noEmit` (`tsc -b` for solution-style tsconfigs). (vue-tsc, nuxi, ngc and astro check arrive with their packages.) */
  async run(project: Project): Promise<StepResult> {
    if (!this.fs.exists(join(project.cwd, 'tsconfig.json'))) return { name: 'TypeScript', ok: true, summary: 'skipped (no tsconfig.json)' };
    const tsc = resolveFromProject(project.cwd, 'typescript/bin/tsc');
    if (!tsc) return { name: 'TypeScript', ok: false, summary: 'typescript is not installed' };
    // A solution-style tsconfig (Vite) checks nothing itself; build mode checks every referenced project.
    const args = this.templates.solutionReferences(project.cwd).length ? ['-b'] : ['--noEmit'];
    const { code, output } = await this.process.run(process.execPath, [tsc, ...args], { cwd: project.cwd, quiet: true });
    const errors = output.match(/error TS\d+/g)?.length ?? 0;
    return code === 0
      ? { name: 'TypeScript', ok: true, summary: 'no errors' }
      : { name: 'TypeScript', ok: false, summary: `${String(errors || 'some')} error(s)`, details: output.trim() };
  }
}
