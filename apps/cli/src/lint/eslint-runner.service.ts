import { Injectable } from '@nestjs/common';
import type * as Eslint from 'eslint';
import { importFromProject } from '../core/project-require.js';
import type { Project, StepResult } from '../frameworks.js';

export type EslintModule = typeof Eslint;

export interface LintRun extends StepResult {
  results: Eslint.ESLint.LintResult[];
}

const plural = (n: number, word: string): string => `${String(n)} ${word}${n === 1 ? '' : 's'}`;

export function countMessages(results: Eslint.ESLint.LintResult[]): { errors: number; warnings: number; text: string } {
  const errors = results.reduce((n, r) => n + r.errorCount, 0);
  const warnings = results.reduce((n, r) => n + r.warningCount, 0);
  return { errors, warnings, text: `${plural(errors, 'error')}, ${plural(warnings, 'warning')}` };
}

/** Runs the project's own ESLint through its Node API. */
@Injectable()
export class EslintRunnerService {
  load(cwd: string): Promise<EslintModule> {
    return importFromProject<EslintModule>(cwd, 'eslint');
  }

  async run(project: Project, options: Eslint.ESLint.Options = {}): Promise<LintRun> {
    const { ESLint } = await this.load(project.cwd);
    const eslint = new ESLint({ cwd: project.cwd, errorOnUnmatchedPattern: false, ...options });
    const results = await eslint.lintFiles(['.']);
    const formatter = await eslint.loadFormatter('stylish');
    const { errors, text } = countMessages(results);
    return {
      name: 'ESLint',
      ok: errors === 0,
      summary: `${text} (formatting included)`,
      details: (await formatter.format(results)).trim() || undefined,
      results,
    };
  }
}
