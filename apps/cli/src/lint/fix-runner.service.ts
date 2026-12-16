import { Injectable } from '@nestjs/common';
import type { Project, StepResult } from '../frameworks.js';
import { countMessages, EslintRunnerService } from './eslint-runner.service.js';

@Injectable()
export class FixRunnerService {
  constructor(private readonly eslint: EslintRunnerService) {}

  /** Applies every safe auto-fix (never suggestions), then reports what still needs a developer. */
  async fix(project: Project): Promise<StepResult[]> {
    const { ESLint } = await this.eslint.load(project.cwd);
    const run = await this.eslint.run(project, { fix: true });
    await ESLint.outputFixes(run.results);
    const changed = run.results.filter(r => r.output !== undefined).length;
    const byRule = new Map<string, number>();
    for (const m of run.results.flatMap(r => r.messages)) byRule.set(m.ruleId ?? 'parse error', (byRule.get(m.ruleId ?? 'parse error') ?? 0) + 1);
    const remaining = [...byRule].sort((a, b) => b[1] - a[1]).map(([rule, n]) => `  ${rule}: ${String(n)}`);
    return [
      { name: 'Fixed', ok: true, summary: `${String(changed)} file(s) changed` },
      {
        name: 'Still open',
        ok: run.ok,
        summary: `${countMessages(run.results).text}${remaining.length ? ' (needs a developer)' : ''}`,
        details: [run.details, ...remaining].filter(Boolean).join('\n') || undefined,
      },
    ];
  }
}
