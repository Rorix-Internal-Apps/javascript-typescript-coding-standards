import { Command, CommandRunner, Option } from 'nest-commander';
import { LoggerService } from '../core/logger.service.js';
import { FrameworkDetectorService } from '../detection/framework-detector.service.js';
import { exitCode } from '../frameworks.js';
import { BaselineService } from '../lint/baseline.service.js';

interface BaselineOptions {
  rule?: string[];
  prune?: boolean;
  status?: boolean;
}

@Command({
  name: 'baseline',
  description: 'Adopt the standards in an existing project: fix what can be fixed, record the remaining errors so only new code must comply',
})
export class BaselineCommand extends CommandRunner {
  constructor(
    private readonly detector: FrameworkDetectorService,
    private readonly baseline: BaselineService,
    private readonly log: LoggerService,
  ) {
    super();
  }

  async run(_: string[], o: BaselineOptions): Promise<void> {
    const project = this.detector.detect(process.cwd());
    const results = o.status
      ? [this.baseline.statusStep(project) ?? { name: 'Baseline', ok: true, summary: 'no eslint-suppressions.json' }]
      : o.prune ? await this.baseline.prune(project) : await this.baseline.create(project, o.rule);
    this.log.summary(results);
    if (!o.status && !o.prune) this.log.info('\nCommit eslint-suppressions.json. `npx @rorix/standards baseline --prune` removes entries once they are fixed.');
    process.exitCode = exitCode(results);
  }

  @Option({ flags: '--rule <name>', description: 'Only baseline this rule (repeatable)' })
  parseRule(value: string, previous: string[] = []): string[] {
    return [...previous, value];
  }

  @Option({ flags: '--prune', description: 'Remove suppressions for problems that are fixed' })
  parsePrune(): boolean {
    return true;
  }

  @Option({ flags: '--status', description: 'Show the remaining baseline per rule' })
  parseStatus(): boolean {
    return true;
  }
}
