import { Command, CommandRunner } from 'nest-commander';
import { LoggerService } from '../core/logger.service.js';
import { FrameworkDetectorService } from '../detection/framework-detector.service.js';
import { exitCode } from '../frameworks.js';
import { FixRunnerService } from '../lint/fix-runner.service.js';

@Command({ name: 'fix', description: 'Apply every safe auto-fix (formatting included) and report what is left' })
export class FixCommand extends CommandRunner {
  constructor(
    private readonly detector: FrameworkDetectorService,
    private readonly fixer: FixRunnerService,
    private readonly log: LoggerService,
  ) {
    super();
  }

  async run(): Promise<void> {
    const results = await this.fixer.fix(this.detector.detect(process.cwd()));
    this.log.summary(results);
    process.exitCode = exitCode(results);
  }
}
