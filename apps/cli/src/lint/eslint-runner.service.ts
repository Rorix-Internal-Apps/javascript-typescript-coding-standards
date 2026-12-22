import { relative } from 'node:path';
import { Injectable } from '@nestjs/common';
import type * as Eslint from 'eslint';
import { LoggerService } from '../core/logger.service.js';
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

/** Above this many problems, `check` prints them grouped (by rule, then the worst files) instead of one line each. */
export const LIST_LIMIT = 50;

/** `rule: count  description (docs URL)`, most frequent first. */
export function byRule(eslint: Eslint.ESLint, results: Eslint.ESLint.LintResult[]): string | undefined {
  const counts = new Map<string, number>();
  for (const m of results.flatMap(r => r.messages)) counts.set(m.ruleId ?? 'parse error', (counts.get(m.ruleId ?? 'parse error') ?? 0) + 1);
  if (!counts.size) return undefined;
  const meta = eslint.getRulesMetaForResults(results);
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([rule, n]) => {
      const docs = meta[rule]?.docs;
      const hint = [docs?.description, docs?.url && `(${docs.url})`].filter(Boolean).join(' ');
      return `  ${rule}: ${String(n)}${hint ? `  ${hint}` : ''}`;
    })
    .join('\n');
}

/** The 10 files with the most problems, most first. */
export function topFiles(results: Eslint.ESLint.LintResult[], cwd: string): string {
  const files = results.filter(r => r.messages.length).sort((a, b) => b.messages.length - a.messages.length);
  return [
    `Files with the most problems${files.length > 10 ? ` (10 of ${String(files.length)})` : ''}:`,
    ...files.slice(0, 10).map(r => `  ${relative(cwd, r.filePath)}: ${String(r.messages.length)}`),
  ].join('\n');
}

/** Too many problems to read one by one: what they are, where most of them are, and how to get the full list. */
export function grouped(eslint: Eslint.ESLint, results: Eslint.ESLint.LintResult[], cwd: string, total: number): string {
  return [
    `${String(total)} problems, too many to list one by one. By rule:`,
    byRule(eslint, results),
    `\n${topFiles(results, cwd)}`,
    '\nNext steps:',
    '  • See every problem in a file instead of the terminal: `npx @rorix/standards check --all > eslint-report.txt`, then open eslint-report.txt.',
    '  • Work through one rule at a time: `npx @rorix/standards fix --rule <rule>` fixes what it can; VS Code (ESLint extension) marks the rest in each open file.',
    '  • Accept the existing problems for now, so only new code must comply: `npx @rorix/standards baseline`.\n',
  ].join('\n');
}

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
  constructor(private readonly log: LoggerService) {}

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

  /** `all`: list every problem, however many (`check --all`); otherwise more than LIST_LIMIT are grouped. */
  async run(project: Project, options: Eslint.ESLint.Options = {}, patterns = ['.'], all = false): Promise<LintRun> {
    const eslint = await this.create(project, options);
    const results = await this.log.task(
      options.fix ? 'Running ESLint and fixing what it safely can' : 'Running ESLint',
      () => eslint.lintFiles(patterns).catch((error: unknown) => {
        throw explainEslintError(error);
      }),
      { done: 'ESLint finished' },
    );
    const total = results.reduce((n, r) => n + r.messages.length, 0);
    const { errors, text } = countMessages(results);
    const suppressed = results.reduce((n, r) => n + r.suppressedMessages.filter(m => m.suppressions.some(s => s.kind === 'file')).length, 0);
    return {
      name: 'ESLint',
      ok: errors === 0,
      summary: `${text} (formatting included)${suppressed ? `, ${String(suppressed)} baselined` : ''}`,
      details: total > LIST_LIMIT && !all
        ? grouped(eslint, results, project.cwd, total)
        : (await (await eslint.loadFormatter('stylish')).format(results)).trim() || undefined,
      results,
      eslint,
    };
  }
}
