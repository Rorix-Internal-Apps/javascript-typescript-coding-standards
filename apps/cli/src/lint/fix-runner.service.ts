import { relative } from 'node:path';
import { Injectable } from '@nestjs/common';
import type { Linter } from 'eslint';
import { FsService } from '../core/fs.service.js';
import type { Project, StepResult } from '../frameworks.js';
import { unifiedDiff } from './diff.js';
import { byRule, countMessages, EslintRunnerService, topFiles } from './eslint-runner.service.js';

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
        summary: `${countMessages(run.results).text}${run.results.some(r => r.messages.length) ? ' that you need to fix by hand (see why above)' : ''}`,
        details: this.whyOpen(byRule(run.eslint, run.results), topFiles(run.results, project.cwd)),
      },
    ];
  }

  /** Why these weren't fixed automatically, and what to do: shown above the "Still open" line. */
  private whyOpen(rules: string | undefined, files: string): string | undefined {
    return rules && [
      'Still open: these can\'t be fixed automatically, because the right change depends on what your code is meant to do.',
      'For example, replacing `any` with the real type, or deciding whether an unused variable should be deleted or used.',
      'By rule, most first (each link explains what the rule wants and how to fix it):',
      rules,
      `\n${files}`,
      '\nFix: open these files in VS Code, where the ESLint extension marks each problem (some offer a quick fix), and work through one rule at a time from the top of the list. Run `npx @rorix/standards fix` again to check what\'s left.',
      'To accept them for now so only new code must comply: `npx @rorix/standards baseline`.\n',
    ].join('\n');
  }
}
