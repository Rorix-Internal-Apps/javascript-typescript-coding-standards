import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { FsService } from '../core/fs.service.js';
import { binPath } from '../core/installed.js';
import { LoggerService } from '../core/logger.service.js';
import { ProcessService } from '../core/process.service.js';
import type { Project, StepResult } from '../frameworks.js';
import { countMessages, EslintRunnerService, SUPPRESSIONS_FILE } from './eslint-runner.service.js';

/** eslint-suppressions.json: file → rule → count. */
type Suppressions = Record<string, Record<string, { count: number }>>;

export interface BaselineStatus {
  total: number;
  files: number;
  byRule: [string, number][];
}

/**
 * Adopting the standards in an existing project with ESLint's bulk suppressions: what can be fixed is fixed,
 * the remaining errors are recorded in eslint-suppressions.json, and new code must comply.
 * Suppressions are created and pruned through the project's ESLint CLI (its Node API only applies them).
 */
@Injectable()
export class BaselineService {
  constructor(
    private readonly fs: FsService,
    private readonly process: ProcessService,
    private readonly eslint: EslintRunnerService,
    private readonly log: LoggerService,
  ) {}

  status(project: Project): BaselineStatus | undefined {
    const data = this.fs.readJson<Suppressions>(join(project.cwd, SUPPRESSIONS_FILE));
    if (!data) return undefined;
    const byRule = new Map<string, number>();
    for (const rules of Object.values(data)) for (const [rule, { count }] of Object.entries(rules)) byRule.set(rule, (byRule.get(rule) ?? 0) + count);
    return { total: [...byRule.values()].reduce((a, b) => a + b, 0), files: Object.keys(data).length, byRule: [...byRule].sort((a, b) => b[1] - a[1]) };
  }

  statusStep(project: Project): StepResult | undefined {
    const s = this.status(project);
    if (!s) return undefined;
    return {
      name: 'Baseline',
      ok: true,
      summary: `${String(s.total)} problem(s) suppressed in ${String(s.files)} file(s) (${SUPPRESSIONS_FILE})`,
      details: s.byRule.map(([rule, n]) => `  ${rule}: ${String(n)}`).join('\n') || undefined,
    };
  }

  private async eslintCli(project: Project, args: string[]): Promise<{ code: number; output: string }> {
    const bin = binPath(this.fs, project.cwd, 'eslint');
    if (!bin) throw new Error("ESLint isn't installed in this project. Fix: run `npx @rorix/standards init`.");
    return this.process.run(bin, ['.', ...args], { cwd: project.cwd, quiet: true });
  }

  /** Fixes what can be fixed, then suppresses the remaining errors (all, or only `rules`). */
  async create(project: Project, rules: string[] = []): Promise<StepResult[]> {
    this.log.steps(2);
    const { code, output } = await this.log.task(
      'Fixing what ESLint safely can and recording the remaining errors as accepted',
      () => this.eslintCli(project, ['--fix', ...(rules.length ? rules.flatMap(r => ['--suppress-rule', r]) : ['--suppress-all'])]),
      { done: 'Recorded the remaining errors' },
    );
    if (!this.fs.exists(join(project.cwd, SUPPRESSIONS_FILE)) && code !== 0) {
      return [{ name: 'Baseline', ok: false, summary: 'ESLint stopped with an error (shown above). Fix: correct what it names, then run this command again.', details: output.trim() }];
    }
    const after = await this.eslint.run(project);
    const left = countMessages(after.results);
    const results: StepResult[] = [this.statusStep(project) ?? { name: 'Baseline', ok: true, summary: 'nothing to suppress' }];
    results.push({
      name: 'Still open',
      ok: left.errors === 0,
      warn: left.errors === 0 && left.warnings > 0,
      summary: left.errors === 0 && left.warnings === 0
        ? 'nothing: new code must comply from here'
        : `${left.text}${left.warnings ? ' (bulk suppressions only cover errors; warnings stay visible)' : ''}`,
      details: left.errors ? after.details : undefined,
    });
    return results;
  }

  /** Removes suppressions for problems that are gone. */
  async prune(project: Project): Promise<StepResult[]> {
    const before = this.status(project)?.total ?? 0;
    this.log.steps(1);
    const { code, output } = await this.log.task('Removing accepted errors that are already fixed', () => this.eslintCli(project, ['--prune-suppressions']), { done: 'Removed the accepted errors you\'ve fixed since' });
    const after = this.status(project)?.total ?? 0;
    return [{ name: 'Baseline', ok: code === 0 || before > after, summary: `pruned ${String(before - after)} suppression(s), ${String(after)} left`, details: code === 0 ? undefined : output.trim() || undefined }];
  }
}
