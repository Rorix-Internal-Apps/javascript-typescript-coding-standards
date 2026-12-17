import { Injectable } from '@nestjs/common';
import type * as Eslint from 'eslint';
import { importFromProject } from '../core/project-require.js';
import type { Project, StepResult } from '../frameworks.js';

export type EslintModule = typeof Eslint;

export interface LintRun extends StepResult {
  results: Eslint.ESLint.LintResult[];
  eslint: Eslint.ESLint;
}

const plural = (n: number, word: string): string => `${String(n)} ${word}${n === 1 ? '' : 's'}`;

export function countMessages(results: Eslint.ESLint.LintResult[]): { errors: number; warnings: number; text: string } {
  const errors = results.reduce((n, r) => n + r.errorCount, 0);
  const warnings = results.reduce((n, r) => n + r.warningCount, 0);
  return { errors, warnings, text: `${plural(errors, 'error')}, ${plural(warnings, 'warning')}` };
}

export const SUPPRESSIONS_FILE = 'eslint-suppressions.json';

/** Runs the project's own ESLint through its Node API, with its bulk suppressions (`npx @rorix/standards baseline`) applied. */
@Injectable()
export class EslintRunnerService {
  load(cwd: string): Promise<EslintModule> {
    return importFromProject<EslintModule>(cwd, 'eslint');
  }

  async create(project: Project, options: Eslint.ESLint.Options = {}): Promise<InstanceType<EslintModule['ESLint']>> {
    const { ESLint } = await this.load(project.cwd);
    return new ESLint({ cwd: project.cwd, errorOnUnmatchedPattern: false, applySuppressions: true, ...options });
  }

  async run(project: Project, options: Eslint.ESLint.Options = {}, patterns = ['.']): Promise<LintRun> {
    const eslint = await this.create(project, options);
    const results = await eslint.lintFiles(patterns);
    const formatter = await eslint.loadFormatter('stylish');
    const { errors, text } = countMessages(results);
    const suppressed = results.reduce((n, r) => n + r.suppressedMessages.filter(m => m.suppressions.some(s => s.kind === 'file')).length, 0);
    return {
      name: 'ESLint',
      ok: errors === 0,
      summary: `${text} (formatting included)${suppressed ? `, ${String(suppressed)} baselined` : ''}`,
      details: (await formatter.format(results)).trim() || undefined,
      results,
      eslint,
    };
  }
}
