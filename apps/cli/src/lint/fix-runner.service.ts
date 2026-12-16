import { relative } from 'node:path';
import { Injectable } from '@nestjs/common';
import type { ESLint, Linter } from 'eslint';
import { FsService } from '../core/fs.service.js';
import type { Project, StepResult } from '../frameworks.js';
import { unifiedDiff } from './diff.js';
import { countMessages, EslintRunnerService } from './eslint-runner.service.js';

export const FIX_TYPES = ['problem', 'suggestion', 'layout', 'directive'] as const;
export type FixType = (typeof FIX_TYPES)[number];

export interface FixOptions {
  /** Show the changes as a diff; write nothing. */
  dryRun?: boolean;
  /** Only fix these rules. */
  rules?: string[];
  /** Only these fix categories (`layout` = formatting only). */
  types?: FixType[];
  /** Files or folders; default the whole project. */
  paths?: string[];
}

@Injectable()
export class FixRunnerService {
  constructor(
    private readonly eslint: EslintRunnerService,
    private readonly fs: FsService,
  ) {}

  /**
   * Applies safe auto-fixes (never ESLint suggestions, which may change behaviour), then reports what is
   * left, grouped by rule, each with a one-line hint from the rule's own docs.
   */
  async fix(project: Project, options: FixOptions = {}): Promise<StepResult[]> {
    const only = options.rules?.length ? new Set(options.rules) : undefined;
    const run = await this.eslint.run(
      project,
      {
        fix: only ? (m: Linter.LintMessage) => only.has(m.ruleId ?? '') : true,
        ...(options.types?.length && { fixTypes: options.types }),
      },
      options.paths?.length ? options.paths : ['.'],
    );
    const fixed = run.results.filter(r => r.output !== undefined);
    if (!options.dryRun) await (await this.eslint.load(project.cwd)).ESLint.outputFixes(run.results);

    const diffs = options.dryRun
      ? fixed.map(r => unifiedDiff(this.fs.readText(r.filePath) ?? '', r.output ?? '', relative(project.cwd, r.filePath))).join('\n\n')
      : undefined;
    return [
      {
        name: options.dryRun ? 'Would fix' : 'Fixed',
        ok: true,
        summary: `${String(fixed.length)} file(s) ${options.dryRun ? 'would change (dry run: nothing written)' : 'changed'}`,
        details: diffs === '' ? undefined : diffs,
      },
      {
        name: 'Still open',
        ok: run.ok,
        summary: `${countMessages(run.results).text}${run.results.some(r => r.messages.length) ? ' (needs a developer)' : ''}`,
        details: this.remaining(run.eslint, run.results),
      },
    ];
  }

  /** `rule: count  description (docs URL)`, most frequent first. */
  private remaining(eslint: ESLint, results: ESLint.LintResult[]): string | undefined {
    const byRule = new Map<string, number>();
    for (const m of results.flatMap(r => r.messages)) byRule.set(m.ruleId ?? 'parse error', (byRule.get(m.ruleId ?? 'parse error') ?? 0) + 1);
    if (!byRule.size) return undefined;
    const meta = eslint.getRulesMetaForResults(results);
    return [...byRule]
      .sort((a, b) => b[1] - a[1])
      .map(([rule, n]) => {
        const docs = meta[rule]?.docs;
        const hint = [docs?.description, docs?.url && `(${docs.url})`].filter(Boolean).join(' ');
        return `  ${rule}: ${String(n)}${hint ? `  ${hint}` : ''}`;
      })
      .join('\n');
  }
}
