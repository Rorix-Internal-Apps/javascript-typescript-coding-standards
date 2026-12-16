import { join } from 'node:path';
import { Command, CommandRunner, Option } from 'nest-commander';
import { satisfies } from 'semver';
import { FsService } from '../core/fs.service.js';
import { installed, layerPeers } from '../core/installed.js';
import { LoggerService } from '../core/logger.service.js';
import { ProcessService } from '../core/process.service.js';
import { FrameworkDetectorService } from '../detection/framework-detector.service.js';
import { PackageManagerService } from '../detection/package-manager.service.js';
import { FRAMEWORKS, type Framework, PACKAGE_MANAGERS, type PackageManager, packageName, type Project } from '../frameworks.js';
import { HardeningService } from '../hardening/hardening.service.js';
import { TemplateService } from '../templates/template.service.js';

interface InitOptions {
  framework?: Framework;
  pm?: PackageManager;
  yes?: boolean;
  force?: boolean;
  install?: boolean;
  package?: string[];
}

@Command({ name: 'init', description: 'Install the standards package for this project and write its wrapper files' })
export class InitCommand extends CommandRunner {
  constructor(
    private readonly detector: FrameworkDetectorService,
    private readonly pms: PackageManagerService,
    private readonly templates: TemplateService,
    private readonly hardening: HardeningService,
    private readonly process: ProcessService,
    private readonly fs: FsService,
    private readonly log: LoggerService,
  ) {
    super();
  }

  async run(_: string[], o: InitOptions): Promise<void> {
    const project = this.detector.detect(process.cwd(), { framework: o.framework, pm: o.pm });
    if (project.framework !== project.detected) {
      this.log.warn(`${packageName(project.detected)} isn't released yet; using ${packageName(project.framework)}, its base layer.`);
    }
    this.log.info(`Framework: ${project.detected} → ${packageName(project.framework)} · package manager: ${project.pm}`);

    const done = [this.hardening.apply(project)];
    if (o.install !== false) done.push(...(await this.install(project, o.package ?? [packageName(project.framework)])));
    done.push(
      await this.templates.eslintConfig(project, o),
      await this.templates.tsconfig(project, o),
      await this.templates.editorconfig(project, o),
      ...this.templates.vscodeFiles(project),
      this.templates.scripts(project),
    );
    for (const line of done) this.log.success(line);
    const lint = this.fs.readJson<{ scripts?: Record<string, string> }>(join(project.cwd, 'package.json'))?.scripts?.lint;
    if (lint && !lint.includes('eslint')) this.log.warn(`Your "lint" script runs \`${lint}\`, not ESLint. Change it to \`eslint .\` to use the standards.`);
    this.log.info('\nNext: commit the changes (including .vscode/) and run `standards check`.');
  }

  /** Installs the standards package, then any peer tools of its layers that are missing or out of range. */
  private async install(project: Project, specs: string[]): Promise<string[]> {
    const add = async (specs: string[]) => {
      const { code } = await this.process.run(project.pm, this.pms.addDevArgs(project.pm, specs), { cwd: project.cwd });
      if (code !== 0) throw new Error(`${project.pm} failed to install ${specs.join(' ')}`);
    };
    const name = packageName(project.framework);
    await add(specs);
    const peers = Object.entries(layerPeers(this.fs, project.cwd, name));
    const needed = peers.filter(([peer, range]) => {
      const version = installed(this.fs, project.cwd, peer)?.version;
      return !version || !satisfies(version, range);
    });
    if (needed.length) await add(needed.map(([peer, range]) => `${peer}@${range}`));
    return [`installed ${name}${needed.length ? ` + ${String(needed.length)} peer tool(s)` : ''}`];
  }

  @Option({ flags: '--framework <name>', description: 'Skip detection', choices: [...FRAMEWORKS] })
  parseFramework(value: string): Framework {
    return value as Framework;
  }

  @Option({ flags: '--pm <name>', description: 'Package manager (default: detected)', choices: PACKAGE_MANAGERS })
  parsePm(value: string): PackageManager {
    return value as PackageManager;
  }

  @Option({ flags: '-y, --yes', description: 'Answer yes to every question' })
  parseYes(): boolean {
    return true;
  }

  @Option({ flags: '--force', description: 'Replace existing wrapper files (shows a diff and asks first)' })
  parseForce(): boolean {
    return true;
  }

  @Option({ flags: '--no-install', description: 'Only write files; install nothing' })
  parseInstall(): boolean {
    return false;
  }

  @Option({ flags: '--package <spec...>', description: 'Install the standards package from these specs, e.g. local tarballs' })
  parsePackage(value: string, previous: string[] = []): string[] {
    return [...previous, value];
  }
}
