import { join } from 'node:path';
import { Command, CommandRunner, Option } from 'nest-commander';
import { gtr, satisfies } from 'semver';
import { FsService } from '../core/fs.service.js';
import { installed, projectPeers } from '../core/installed.js';
import { LoggerService } from '../core/logger.service.js';
import { ProcessService } from '../core/process.service.js';
import { FrameworkDetectorService } from '../detection/framework-detector.service.js';
import { PackageManagerService } from '../detection/package-manager.service.js';
import { WorkspacesService } from '../detection/workspaces.service.js';
import { FRAMEWORKS, type Framework, lintRunsEslint, PACKAGE_MANAGERS, type PackageManager, packageName, type Project } from '../frameworks.js';
import { HardeningService } from '../hardening/hardening.service.js';
import { FixRunnerService } from '../lint/fix-runner.service.js';
import { TypecheckRunnerService } from '../lint/typecheck-runner.service.js';
import { TemplateService } from '../templates/template.service.js';

interface InitOptions {
  framework?: Framework;
  pm?: PackageManager;
  yes?: boolean;
  force?: boolean;
  install?: boolean;
  package?: string[];
  fix?: boolean;
}

@Command({ name: 'init', description: 'Install the standards package for this project and write its wrapper files' })
export class InitCommand extends CommandRunner {
  constructor(
    private readonly detector: FrameworkDetectorService,
    private readonly pms: PackageManagerService,
    private readonly templates: TemplateService,
    private readonly hardening: HardeningService,
    private readonly fixer: FixRunnerService,
    private readonly typecheck: TypecheckRunnerService,
    private readonly process: ProcessService,
    private readonly fs: FsService,
    private readonly log: LoggerService,
    private readonly workspaces: WorkspacesService,
  ) {
    super();
  }

  /** Everything the user should act on, repeated at the end so it isn't lost in install output. */
  private actions: string[] = [];
  private label = '';

  /** Prints a warning now and keeps it for the "Action needed" block. */
  private warn(message: string): void {
    this.log.warn(message);
    this.actions.push(this.label ? `${this.label}: ${message}` : message);
  }

  async run(_: string[], o: InitOptions): Promise<void> {
    const root = process.cwd();
    const targets = this.workspaces.targets(root);
    const perPackage = targets.length > 1 || targets[0] !== root;
    this.actions = [];
    if (perPackage) this.log.info(`Workspace: setting up ${String(targets.length)} package(s); .editorconfig and .vscode/ go in the root.`);
    for (const dir of targets) {
      this.label = perPackage ? this.workspaces.label(root, dir) : '';
      if (perPackage) this.log.info(`\n▸ ${this.label}`);
      await this.initOne(this.detector.detect(dir, { framework: o.framework, pm: o.pm }), o, root);
    }
    this.log.actions(this.actions);
    this.log.info(`\nNext: commit the changes (including .vscode/) and run \`standards check\`${o.fix ? '' : ' (`standards fix` applies the formatting)'}.`);
  }

  private async initOne(project: Project, o: InitOptions, root: string): Promise<void> {
    const islands = project.islands?.length ? ` · islands: ${project.islands.join(', ')}` : '';
    this.log.info(`Framework: ${project.framework} → ${packageName(project.framework)}${islands} · package manager: ${project.pm}`);

    const done = [this.hardening.apply(project)];
    if (o.install !== false) done.push(...(await this.install(project, o.package ?? [project.framework, ...(project.islands ?? [])].map(packageName))));
    done.push(
      await this.templates.eslintConfig(project, o),
      await this.templates.tsconfig(project, o),
      await this.templates.editorconfig(project, o, root),
      ...this.templates.vscodeFiles(project, root),
      this.templates.scripts(project, this.typecheckScript(project)),
    );
    for (const line of done) this.log.success(line);
    // Outcomes that leave a decision to the user: a tsconfig that doesn't use the preset, no hardening.
    for (const line of done.filter(l => /^kept .*\badd "/.test(l) || l.startsWith('no install hardening'))) this.actions.push(this.label ? `${this.label}: ${line}` : line);
    const eslintFile = this.templates.findEslintConfig(project.cwd);
    if (eslintFile && !this.fs.readText(join(project.cwd, eslintFile))?.includes(packageName(project.framework))) {
      this.warn(`${eslintFile} doesn't use ${packageName(project.framework)}. Run \`standards init --force\` to replace it (you'll see a diff first).`);
    }
    const scripts = this.fs.readJson<{ scripts?: Record<string, string> }>(join(project.cwd, 'package.json'))?.scripts;
    const lint = scripts?.lint;
    if (lint && !lintRunsEslint(scripts)) this.warn(`Your "lint" script runs \`${lint}\`, not ESLint. Change it to \`eslint .\` to use the standards.`);
    if (o.fix) {
      this.log.info('\nApplying safe auto-fixes (formatting included):');
      const fixed = await this.fixer.fix(project);
      this.log.summary(fixed);
      const open = fixed.find(r => r.name === 'Still open' && !r.ok);
      if (open) this.actions.push(`${this.label ? `${this.label}: ` : ''}${open.summary}: see "Still open" above, fix them, or record them with \`standards baseline\``);
    }
  }

  /** The `typecheck` script: the same command(s) `standards check` runs (tsc -b, vue-tsc, nuxi typecheck, ngc...). */
  private typecheckScript(project: Project): string {
    const commands = this.typecheck.commands(project);
    return commands.length ? commands.map(c => [c.bin, ...c.args].join(' ')).join(' && ') : 'tsc --noEmit';
  }

  /** Installs the standards package, then any peer tools of its layers that are missing or out of range. */
  private async install(project: Project, specs: string[]): Promise<string[]> {
    const add = async (list: string[], options?: { skipPeers: boolean }) => {
      const { code } = await this.process.run(project.pm, this.pms.addDevArgs(project.pm, list, options), { cwd: project.cwd });
      if (code !== 0) throw new Error(`${project.pm} failed to install ${list.join(' ')}`);
    };
    const name = packageName(project.framework);
    // Peers are resolved in the second step, once we can read the ranges from the installed package.
    await add(specs, { skipPeers: true });
    const peers = Object.entries(projectPeers(this.fs, project));
    const needed = peers.filter(([peer, range]) => {
      const version = installed(this.fs, project.cwd, peer)?.version;
      return !version || !satisfies(version, range);
    });
    for (const [peer, range] of needed) {
      const version = installed(this.fs, project.cwd, peer)?.version;
      if (version && gtr(version, range)) {
        const why = peer === 'typescript' ? ' typescript-eslint, which every type-aware rule needs, supports TypeScript up to 6.0; 6.0 compiles the same code as 7.' : '';
        this.warn(`${peer} ${version} is newer than the standards support (${range}); installing ${peer}@${range}.${why}`);
      }
    }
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

  @Option({ flags: '--fix', description: 'Apply safe auto-fixes (formatting included) after setup' })
  parseFix(): boolean {
    return true;
  }

  @Option({ flags: '--package <spec...>', description: 'Install the standards package from these specs, e.g. local tarballs' })
  parsePackage(value: string, previous: string[] = []): string[] {
    return [...previous, value];
  }
}
