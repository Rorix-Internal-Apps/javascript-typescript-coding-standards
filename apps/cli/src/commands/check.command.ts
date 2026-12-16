import { Command, CommandRunner, Option } from 'nest-commander';
import { FsService } from '../core/fs.service.js';
import { installed } from '../core/installed.js';
import { LoggerService } from '../core/logger.service.js';
import { FrameworkDetectorService } from '../detection/framework-detector.service.js';
import { exitCode, packageName, type StepResult } from '../frameworks.js';
import { EslintRunnerService } from '../lint/eslint-runner.service.js';
import { OverrideReportService } from '../lint/override-report.service.js';
import { TypecheckRunnerService } from '../lint/typecheck-runner.service.js';

interface CheckOptions {
  reportOverrides?: boolean;
  strictProtected?: boolean;
}

@Command({ name: 'check', description: 'Lint (formatting included) and type-check the project' })
export class CheckCommand extends CommandRunner {
  constructor(
    private readonly detector: FrameworkDetectorService,
    private readonly eslint: EslintRunnerService,
    private readonly typecheck: TypecheckRunnerService,
    private readonly overrides: OverrideReportService,
    private readonly fs: FsService,
    private readonly log: LoggerService,
  ) {
    super();
  }

  async run(_: string[], o: CheckOptions): Promise<void> {
    const project = this.detector.detect(process.cwd());
    const name = packageName(project.framework);
    this.log.info(`Preset: ${name}@${installed(this.fs, project.cwd, name)?.version ?? 'not installed'}\n`);
    const lint = await this.eslint.run(project);
    const results: StepResult[] = [lint, await this.typecheck.run(project)];
    if (o.reportOverrides || o.strictProtected) {
      results.push(await this.overrides.report(project, lint.results.map(r => r.filePath), o.strictProtected));
    }
    this.log.summary(results);
    process.exitCode = exitCode(results);
  }

  @Option({ flags: '--report-overrides', description: 'List rules that differ from the package defaults' })
  parseReport(): boolean {
    return true;
  }

  @Option({ flags: '--strict-protected', description: 'Fail when a protected rule is turned off' })
  parseStrict(): boolean {
    return true;
  }
}
