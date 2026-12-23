import { relative } from 'node:path';
import { Command, CommandRunner, Option } from 'nest-commander';
import { FsService } from '../core/fs.service.js';
import { installed } from '../core/installed.js';
import { LoggerService } from '../core/logger.service.js';
import { FrameworkDetectorService } from '../detection/framework-detector.service.js';
import { WorkspacesService } from '../detection/workspaces.service.js';
import { configModule, exitCode, PACKAGE, type Project, type StepResult } from '../frameworks.js';
import { BaselineService } from '../lint/baseline.service.js';
import { EslintRunnerService, LIST_LIMIT } from '../lint/eslint-runner.service.js';
import { OverrideReportService } from '../lint/override-report.service.js';
import { TypecheckRunnerService } from '../lint/typecheck-runner.service.js';

interface CheckOptions {
  reportOverrides?: boolean;
  strictProtected?: boolean;
  format?: 'text' | 'json';
  all?: boolean;
}

@Command({ name: 'check', description: 'Lint (formatting included) and type-check the project' })
export class CheckCommand extends CommandRunner {
  constructor(
    private readonly detector: FrameworkDetectorService,
    private readonly eslint: EslintRunnerService,
    private readonly typecheck: TypecheckRunnerService,
    private readonly overrides: OverrideReportService,
    private readonly baseline: BaselineService,
    private readonly fs: FsService,
    private readonly log: LoggerService,
    private readonly workspaces: WorkspacesService,
  ) {
    super();
  }

  async run(_: string[], o: CheckOptions): Promise<void> {
    const root = process.cwd();
    const targets = this.workspaces.targets(root);
    const perPackage = targets.length > 1 || targets[0] !== root;
    const json = o.format === 'json';
    const reports = [];
    for (const dir of targets) {
      if (perPackage && !json) this.log.info(`\n▸ ${this.workspaces.label(root, dir)}`);
      reports.push({ path: this.workspaces.label(root, dir), ...(await this.checkOne(this.detector.detect(dir), o)) });
    }
    process.exitCode = reports.every(r => r.ok) ? 0 : 1;
    // For CI and tools: one JSON document on stdout.
    if (json) this.log.info(JSON.stringify(perPackage ? { ok: process.exitCode === 0, workspaces: reports } : { ...reports[0], path: undefined }, null, 2));
  }

  private async checkOne(project: Project, o: CheckOptions) {
    const version = installed(this.fs, project.cwd, PACKAGE)?.version;
    const preset = version ? `${configModule(project.framework)} (${PACKAGE}@${version})` : `${PACKAGE} not installed`;
    const json = o.format === 'json';
    if (!json) this.log.info(`Preset: ${preset}\n`);
    this.log.steps(this.typecheck.commands(project).length ? 2 : 1);
    const lint = await this.eslint.run(project, {}, ['.'], o.all);
    const baseline = this.baseline.statusStep(project);
    const results: StepResult[] = [lint, await this.typecheck.run(project), ...(baseline ? [{ ...baseline, details: undefined }] : [])];
    if (o.reportOverrides || o.strictProtected) {
      results.push(await this.overrides.report(project, lint.results.map(r => r.filePath), o.strictProtected));
    }
    if (!json) this.log.summary(results);
    return {
      ok: exitCode(results) === 0,
      preset,
      steps: results.map(({ name: step, ok, summary, details }) => ({ name: step, ok, summary, ...(step !== 'ESLint' && details && { details }) })),
      problems: lint.results.flatMap(r => r.messages.map(m => ({
        file: relative(project.cwd, r.filePath),
        line: m.line,
        column: m.column,
        rule: m.ruleId,
        severity: m.severity === 2 ? 'error' : 'warning',
        message: m.message,
      }))),
    };
  }

  @Option({ flags: '--format <format>', description: 'Output format', choices: ['text', 'json'], defaultValue: 'text' })
  parseFormat(value: string): 'text' | 'json' {
    return value as 'text' | 'json';
  }

  @Option({ flags: '--all', description: `List every problem, even when there are more than ${String(LIST_LIMIT)}` })
  parseAll(): boolean {
    return true;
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
