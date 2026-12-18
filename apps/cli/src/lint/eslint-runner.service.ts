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

/** The npm package behind a module path: `next/dist/x` → `next`, `@scope/pkg/x` → `@scope/pkg`. */
const packageOf = (path: string): string => path.split('/').slice(0, path.startsWith('@') ? 2 : 1).join('/');

/** ESLint's own errors, said in plain words with what to do. */
export function explainEslintError(error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error);
  const missing = /Cannot find (?:module|package) ['"]([^'"]+)['"]/.exec(message)?.[1];
  if (missing && !missing.startsWith('.') && !missing.startsWith('/')) {
    const pkg = packageOf(missing);
    return new Error(`ESLint needs "${pkg}", which isn't installed in this project. Fix: if your project uses "${pkg}", run \`npx @rorix/standards init\` to install what's missing. If it doesn't, the wrong technology was chosen: run \`npx @rorix/standards init --framework <name> --force\` with the right one.`);
  }
  if (/Unknown options?:/.test(message)) {
    return new Error(`This project's ESLint is too old for these standards (${message.replace(/\s+/g, ' ').trim()}). Fix: run \`npx @rorix/standards init\`, which updates it.`);
  }
  return new Error(`ESLint stopped with an error: ${message.trim()}\nFix: correct what it names (often a setting in eslint.config.mjs), or run \`npx @rorix/standards doctor\` to check the setup.`);
}

/** Runs the project's own ESLint through its Node API, with its bulk suppressions (`npx @rorix/standards baseline`) applied. */
@Injectable()
export class EslintRunnerService {
  load(cwd: string): Promise<EslintModule> {
    return importFromProject<EslintModule>(cwd, 'eslint');
  }

  async create(project: Project, options: Eslint.ESLint.Options = {}): Promise<InstanceType<EslintModule['ESLint']>> {
    const { ESLint } = await this.load(project.cwd);
    try {
      return new ESLint({ cwd: project.cwd, errorOnUnmatchedPattern: false, applySuppressions: true, ...options });
    }
    catch (error) {
      throw explainEslintError(error);
    }
  }

  async run(project: Project, options: Eslint.ESLint.Options = {}, patterns = ['.']): Promise<LintRun> {
    const eslint = await this.create(project, options);
    const results = await eslint.lintFiles(patterns).catch((error: unknown) => {
      throw explainEslintError(error);
    });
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
