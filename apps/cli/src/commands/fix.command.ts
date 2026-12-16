import { Command, CommandRunner, Option } from 'nest-commander';
import { LoggerService } from '../core/logger.service.js';
import { FrameworkDetectorService } from '../detection/framework-detector.service.js';
import { WorkspacesService } from '../detection/workspaces.service.js';
import { exitCode } from '../frameworks.js';
import { FIX_TYPES, type FixOptions, FixRunnerService, type FixType } from '../lint/fix-runner.service.js';

@Command({ name: 'fix', arguments: '[paths...]', description: 'Apply every safe auto-fix (formatting included) and report what is left' })
export class FixCommand extends CommandRunner {
  constructor(
    private readonly detector: FrameworkDetectorService,
    private readonly fixer: FixRunnerService,
    private readonly log: LoggerService,
    private readonly workspaces: WorkspacesService,
  ) {
    super();
  }

  /** Commander names options after their flags: `--rule` → `rule`, `--type` → `type`. */
  async run(paths: string[], cli: { dryRun?: boolean; rule?: string[]; type?: FixType[] }): Promise<void> {
    const o: FixOptions = { dryRun: cli.dryRun, rules: cli.rule, types: cli.type };
    const root = process.cwd();
    // Paths are relative to where you run it, so they only make sense for one project.
    const targets = paths.length ? [root] : this.workspaces.targets(root);
    let failed = false;
    for (const dir of targets) {
      if (targets.length > 1 || dir !== root) this.log.info(`\n▸ ${this.workspaces.label(root, dir)}`);
      const results = await this.fixer.fix(this.detector.detect(dir), { ...o, paths });
      this.log.summary(results);
      failed ||= exitCode(results) !== 0;
    }
    process.exitCode = failed ? 1 : 0;
  }

  @Option({ flags: '--dry-run', description: 'Show the changes as a diff; write nothing' })
  parseDryRun(): boolean {
    return true;
  }

  @Option({ flags: '--rule <name>', description: 'Only fix this rule (repeatable)' })
  parseRule(value: string, previous: string[] = []): string[] {
    return [...previous, value];
  }

  @Option({ flags: '--type <type>', description: 'Only this fix type, repeatable (layout = formatting only)', choices: [...FIX_TYPES] })
  parseType(value: string, previous: FixType[] = []): FixType[] {
    return [...previous, value as FixType];
  }
}
