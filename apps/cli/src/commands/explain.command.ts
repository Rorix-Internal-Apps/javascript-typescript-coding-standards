import { Command, CommandRunner, Option } from 'nest-commander';
import { LoggerService } from '../core/logger.service.js';
import { FrameworkDetectorService } from '../detection/framework-detector.service.js';
import { OverrideReportService } from '../lint/override-report.service.js';

@Command({ name: 'explain', arguments: '<rule>', description: "Show a rule's final setting, the config blocks that set it, and the package default" })
export class ExplainCommand extends CommandRunner {
  constructor(
    private readonly detector: FrameworkDetectorService,
    private readonly overrides: OverrideReportService,
    private readonly log: LoggerService,
  ) {
    super();
  }

  async run([rule]: string[], o: { file?: string }): Promise<void> {
    this.log.info(await this.overrides.explain(this.detector.detect(process.cwd()), rule ?? '', o.file));
  }

  @Option({ flags: '--file <path>', description: 'Explain for this file (default: one file of each type in the project)' })
  parseFile(value: string): string {
    return value;
  }
}
