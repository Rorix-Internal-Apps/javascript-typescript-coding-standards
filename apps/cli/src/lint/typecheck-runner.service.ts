import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { FsService } from '../core/fs.service.js';
import { binPath } from '../core/installed.js';
import { LoggerService } from '../core/logger.service.js';
import { ProcessService } from '../core/process.service.js';
import type { Project, StepResult } from '../frameworks.js';
import { TemplateService } from '../templates/template.service.js';

@Injectable()
export class TypecheckRunnerService {
  constructor(
    private readonly fs: FsService,
    private readonly process: ProcessService,
    private readonly templates: TemplateService,
    private readonly log: LoggerService,
  ) {}

  /**
   * The project's type-check commands, from its node_modules: tsc, vue-tsc (Vue), nuxi typecheck (Nuxt),
   * ngc per tsconfig (Angular: it also type-checks templates), or astro check (Astro).
   */
  commands(project: Project): { label: string; bin: string; args: string[] }[] {
    if (project.framework === 'nuxt') return [{ label: 'nuxi typecheck', bin: 'nuxi', args: ['typecheck'] }];
    if (project.framework === 'astro') return [{ label: 'astro check', bin: 'astro', args: ['check'] }];
    if (!this.fs.exists(join(project.cwd, 'tsconfig.json'))) return [];
    const references = this.templates.solutionReferences(project.cwd);
    if (project.framework === 'angular') {
      return (references.length ? references : ['tsconfig.json']).map(config => ({ label: `ngc ${config}`, bin: 'ngc', args: ['-p', config, '--noEmit'] }));
    }
    // A solution-style tsconfig (Vite, create-vue) checks nothing itself; build mode checks every referenced project.
    const solution = references.length > 0;
    if (project.framework === 'vue') return [{ label: 'vue-tsc', bin: 'vue-tsc', args: [solution ? '--build' : '--noEmit'] }];
    return [{ label: 'tsc', bin: 'tsc', args: [solution ? '-b' : '--noEmit'] }];
  }

  async run(project: Project): Promise<StepResult> {
    const commands = this.commands(project);
    if (!commands.length) return { name: 'TypeScript', ok: true, summary: 'skipped (no tsconfig.json)' };
    const labels = commands.map(c => c.label).join(', ');
    const missing = commands.find(c => !binPath(this.fs, project.cwd, c.bin));
    if (missing) return { name: 'TypeScript', ok: false, summary: `${missing.bin} isn't installed, so type errors can't be checked. Fix: run \`npx @rorix/standards init\`.` };
    const failures: string[] = [];
    let errors = 0;
    await this.log.task(`Checking types with ${labels}`, async () => {
      for (const command of commands) {
        const { code, output } = await this.process.run(binPath(this.fs, project.cwd, command.bin) ?? command.bin, command.args, { cwd: project.cwd, quiet: true });
        if (code !== 0) {
          errors += output.match(/error.{0,12}TS\d+/g)?.length ?? 0;
          failures.push(output.trim());
        }
      }
    }, { done: 'Type check finished' });
    return failures.length
      ? { name: 'TypeScript', ok: false, summary: `${String(errors || 'some')} error(s) (${labels})`, details: failures.join('\n') }
      : { name: 'TypeScript', ok: true, summary: `no errors (${labels})` };
  }
}
