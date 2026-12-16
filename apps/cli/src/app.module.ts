import { Module } from '@nestjs/common';
import { BaselineCommand } from './commands/baseline.command.js';
import { CheckCommand } from './commands/check.command.js';
import { DoctorCommand } from './commands/doctor.command.js';
import { ExplainCommand } from './commands/explain.command.js';
import { FixCommand } from './commands/fix.command.js';
import { InitCommand } from './commands/init.command.js';
import { CoreModule } from './core/core.module.js';
import { HelpService } from './core/help.service.js';
import { FrameworkDetectorService } from './detection/framework-detector.service.js';
import { PackageManagerService } from './detection/package-manager.service.js';
import { WorkspacesService } from './detection/workspaces.service.js';
import { HardeningService } from './hardening/hardening.service.js';
import { BaselineService } from './lint/baseline.service.js';
import { EslintRunnerService } from './lint/eslint-runner.service.js';
import { FixRunnerService } from './lint/fix-runner.service.js';
import { OverrideReportService } from './lint/override-report.service.js';
import { TypecheckRunnerService } from './lint/typecheck-runner.service.js';
import { TemplateService } from './templates/template.service.js';
import { VscodeSettingsService } from './templates/vscode-settings.service.js';

@Module({
  imports: [CoreModule],
  providers: [
    HelpService,
    FrameworkDetectorService,
    PackageManagerService,
    WorkspacesService,
    TemplateService,
    VscodeSettingsService,
    HardeningService,
    EslintRunnerService,
    BaselineService,
    FixRunnerService,
    TypecheckRunnerService,
    OverrideReportService,
    InitCommand,
    CheckCommand,
    FixCommand,
    DoctorCommand,
    BaselineCommand,
    ExplainCommand,
  ],
})
export class AppModule {}
