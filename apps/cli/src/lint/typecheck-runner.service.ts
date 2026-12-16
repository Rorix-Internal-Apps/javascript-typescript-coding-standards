import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { FsService } from '../core/fs.service.js';
import { ProcessService } from '../core/process.service.js';
import type { Project, StepResult } from '../frameworks.js';
import { TemplateService } from '../templates/template.service.js';

@Injectable()
export class TypecheckRunnerService {
  constructor(
    private readonly fs: FsService,
    private readonly process: ProcessService,
    private readonly templates: TemplateService,
  ) {}

  /** The project's type-check command: tsc, vue-tsc (Vue) or nuxi typecheck (Nuxt), from its node_modules. */
  command(project: Project): { label: string; bin: string; args: string[] } | undefined {
    const solution = this.templates.solutionReferences(project.cwd).length > 0;
    if (project.framework === 'nuxt') return { label: 'nuxi typecheck', bin: 'nuxi', args: ['typecheck'] };
    if (!this.fs.exists(join(project.cwd, 'tsconfig.json'))) return undefined;
    // A solution-style tsconfig (Vite, create-vue) checks nothing itself; build mode checks every referenced project.
    if (project.framework === 'vue') return { label: 'vue-tsc', bin: 'vue-tsc', args: [solution ? '--build' : '--noEmit'] };
    return { label: 'tsc', bin: 'tsc', args: [solution ? '-b' : '--noEmit'] };
  }

  async run(project: Project): Promise<StepResult> {
    const command = this.command(project);
    if (!command) return { name: 'TypeScript', ok: true, summary: 'skipped (no tsconfig.json)' };
    const bin = join(project.cwd, 'node_modules', '.bin', command.bin);
    if (!this.fs.exists(bin)) return { name: 'TypeScript', ok: false, summary: `${command.bin} is not installed (run standards init)` };
    const { code, output } = await this.process.run(bin, command.args, { cwd: project.cwd, quiet: true });
    const errors = output.match(/error TS\d+/g)?.length ?? 0;
    return code === 0
      ? { name: 'TypeScript', ok: true, summary: `no errors (${command.label})` }
      : { name: 'TypeScript', ok: false, summary: `${String(errors || 'some')} error(s) (${command.label})`, details: output.trim() };
  }
}
