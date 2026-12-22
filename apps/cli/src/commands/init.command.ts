import { join } from 'node:path';
import { styleText } from 'node:util';
import { Command, CommandRunner, Option } from 'nest-commander';
import { gtr, satisfies } from 'semver';
import { FsService } from '../core/fs.service.js';
import { installed, projectTools } from '../core/installed.js';
import { LoggerService } from '../core/logger.service.js';
import { ProcessService } from '../core/process.service.js';
import { PromptService } from '../core/prompt.service.js';
import { FrameworkDetectorService } from '../detection/framework-detector.service.js';
import { PackageManagerService } from '../detection/package-manager.service.js';
import { WorkspacesService } from '../detection/workspaces.service.js';
import { configFunction, configModule, FRAMEWORK_LABELS, FRAMEWORKS, type Framework, type Island, lintRunsEslint, missingMainPackage, PACKAGE, PACKAGE_MANAGERS, type PackageManager, type Project } from '../frameworks.js';
import { HardeningService } from '../hardening/hardening.service.js';
import { FixRunnerService } from '../lint/fix-runner.service.js';
import { TypecheckRunnerService } from '../lint/typecheck-runner.service.js';
import { TemplateService } from '../templates/template.service.js';

interface InitOptions {
  framework?: Framework;
  island?: Island[];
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
    private readonly prompt: PromptService,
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
      // Nothing is guessed from package.json: --framework, the project's existing config (a re-run), or the user's answer.
      const configured = this.detector.configured(dir);
      const manifest = this.fs.readJson<{ dependencies?: object; devDependencies?: object }>(join(dir, 'package.json'));
      const given = o.framework ?? configured?.framework;
      const framework = given ?? (await this.chooseFramework(manifest, o.yes));
      // An explicit choice (--framework, or the existing config) isn't questioned, only flagged.
      if (given) this.warnIfMissing(manifest, framework);
      const islands = framework !== 'astro' ? [] : o.island ?? (framework === configured?.framework ? configured.islands : await this.chooseIslands());
      for (const island of islands) this.warnIfMissing(manifest, island);
      await this.initOne(this.detector.detect(dir, { framework, islands, pm: o.pm }), o, root);
    }
    this.log.actions(this.actions);
    const next = [
      'Open the project in VS Code and install the recommended extensions when it asks (ESLint, EditorConfig): problems then show as you type, and files are formatted on save.',
      'Run `npx @rorix/standards check` to see what the standards find.',
      ...(o.fix ? [] : ['Run `npx @rorix/standards fix` to apply the safe fixes, formatting included.']),
      'Commit the changes, including .vscode/, so your whole team gets the same setup.',
    ];
    this.log.info(`\n${styleText('green', 'Setup done.')} Next steps:\n${next.map((line, i) => `  ${String(i + 1)}. ${line}`).join('\n')}`);
    this.log.info('Many problems in an existing project? `npx @rorix/standards baseline` accepts them for now, so only new code must follow the rules.');
  }

  private async initOne(project: Project, o: InitOptions, root: string): Promise<void> {
    const islands = project.islands?.length ? ` · islands: ${project.islands.join(', ')}` : '';
    this.log.info(`Framework: ${project.framework} → ${configModule(project.framework)}${islands} · package manager: ${project.pm}`);

    this.log.steps((o.install !== false ? 2 : 0) + 1 + (o.fix ? 1 : 0));
    const done = [this.hardening.apply(project)];
    if (o.install !== false) done.push(...(await this.install(project, o.package ?? [PACKAGE])));
    // Not live: with --force, writing a file may first ask before replacing it.
    done.push(...await this.log.task('Writing the config files', async () => [
      await this.templates.eslintConfig(project, o),
      await this.templates.tsconfig(project, o),
      await this.templates.editorconfig(project, o, root),
      ...this.templates.vscodeFiles(project, root),
      this.templates.scripts(project, this.typecheckScript(project)),
    ], { done: 'Wrote the config files', live: false }));
    for (const line of done) this.log.success(line);
    // Outcomes that leave a decision to the user: a tsconfig that doesn't use the preset, no hardening.
    for (const line of done.filter(l => /^kept .*\badd "/.test(l) || l.startsWith('no install hardening'))) this.actions.push(this.label ? `${this.label}: ${line}` : line);
    const eslintFile = this.templates.findEslintConfig(project.cwd);
    if (eslintFile && !this.fs.readText(join(project.cwd, eslintFile))?.includes(configModule(project.framework))) {
      const fn = configFunction(project.framework);
      this.warn([
        `${eslintFile} doesn't use ${configModule(project.framework)}, so the standards aren't applied yet. Fix: choose one:`,
        `    • Keep your config and add the standards to it. In ${eslintFile}, import them and pass what the file exports today after \`{}\`; your settings then win over the standards:`,
        `        import { ${fn} } from '${configModule(project.framework)}';`,
        `        export default ${fn}({}, ...yourCurrentConfig);`,
        '    • Or replace it with the standards\' config: run `npx @rorix/standards init --force` (it shows the change and asks first).',
      ].join('\n'));
    }
    const scripts = this.fs.readJson<{ scripts?: Record<string, string> }>(join(project.cwd, 'package.json'))?.scripts;
    const lint = scripts?.lint;
    if (lint && !lintRunsEslint(scripts)) this.warn(`The "lint" script runs \`${lint}\`, not ESLint, so \`npm run lint\` skips the standards. Fix: change it to "eslint ." in package.json.`);
    if (o.fix) {
      this.log.info('\nApplying safe auto-fixes (formatting included):');
      const fixed = await this.fixer.fix(project);
      this.log.summary(fixed);
      const open = fixed.find(r => r.name === 'Still open' && !r.ok);
      if (open) this.actions.push(`${this.label ? `${this.label}: ` : ''}Some problems can't be fixed automatically (${open.summary}, listed under "Still open" above). Fix: correct them by hand, or accept them for now with \`npx @rorix/standards baseline\`.`);
    }
  }

  /**
   * Asks which technology the project uses. Without a terminal (CI), --framework is required.
   * When package.json lacks the technology's main package (Next.js picked for a NestJS app), asks to confirm
   * and shows the menu again on "no"; with --yes it only warns.
   */
  private async chooseFramework(manifest: Parameters<typeof missingMainPackage>[0], yes?: boolean): Promise<Framework> {
    const options = FRAMEWORKS.map(f => ({ value: f, label: FRAMEWORK_LABELS[f] }));
    for (;;) {
      const picked = await this.prompt.choose(
        'Which technology does this project use? Only its ESLint plugins and tools are installed.',
        options,
        `Can't ask which technology this project uses: there's no terminal to answer in (for example in CI). Fix: add --framework, e.g. \`npx @rorix/standards init --framework react\` (choices: ${FRAMEWORKS.join(', ')}).`,
      );
      const missing = missingMainPackage(manifest, picked);
      if (!missing) return picked;
      if (yes) {
        this.warnIfMissing(manifest, picked);
        return picked;
      }
      if (await this.prompt.confirm(`${FRAMEWORK_LABELS[picked]} projects have "${missing}" in package.json, but this one doesn't. Use ${FRAMEWORK_LABELS[picked]} anyway?`)) return picked;
    }
  }

  /** Flags a technology (or Astro island) whose main package isn't in package.json; kept for the "Action needed" block. */
  private warnIfMissing(manifest: Parameters<typeof missingMainPackage>[0], f: Framework): void {
    const missing = missingMainPackage(manifest, f);
    if (missing) this.warn(`You chose ${FRAMEWORK_LABELS[f]}, but "${missing}" isn't in package.json, so this may not be a ${FRAMEWORK_LABELS[f]} project. Fix: if it isn't, run \`npx @rorix/standards init --framework <name> --force\` with the right technology.`);
  }

  /** Astro: which UI frameworks its islands use (each needs its own ESLint plugins). Without a terminal: none, unless --island. */
  private async chooseIslands(): Promise<Island[]> {
    const islands: Island[] = [];
    for (const island of ['react', 'vue'] as const) {
      if (await this.prompt.confirm(`Does this Astro project use ${FRAMEWORK_LABELS[island]} components (islands)?`)) islands.push(island);
    }
    return islands;
  }

  /** The `typecheck` script: the same command(s) `npx @rorix/standards check` runs (tsc -b, vue-tsc, nuxi typecheck, ngc...). */
  private typecheckScript(project: Project): string {
    const commands = this.typecheck.commands(project);
    return commands.length ? commands.map(c => [c.bin, ...c.args].join(' ')).join(' && ') : 'tsc --noEmit';
  }

  /** Installs the standards package, then the tools its framework needs that are missing or out of range. */
  private async install(project: Project, specs: string[]): Promise<string[]> {
    // The package manager's own output is shown only when it fails; the spinner and timer show it's working.
    const add = async (what: string, list: string[], options?: { skipPeers: boolean }) => {
      let output = '';
      try {
        await this.log.task(`Installing ${what} with ${project.pm}`, async () => {
          const result = await this.process.run(project.pm, this.pms.addDevArgs(project.pm, list, options), { cwd: project.cwd, quiet: true });
          output = result.output;
          if (result.code !== 0) throw new Error(`${project.pm} failed`);
        }, { done: `Installed ${what}` });
      }
      catch {
        this.log.info(output.trim());
        throw new Error(`${project.pm} couldn't install ${list.join(' ')} (its output is above). Fix: check your internet connection and access to the npm registry, then run \`npx @rorix/standards init\` again.`);
      }
    };
    // Tools are resolved in the second step, once we can read the list and ranges from the installed package.
    await add(PACKAGE, specs, { skipPeers: true });
    const manifest = this.fs.readJson<{ dependencies?: object; devDependencies?: object }>(join(project.cwd, 'package.json'));
    const declared = new Set(Object.keys({ ...manifest?.dependencies, ...manifest?.devDependencies }));
    // A tool another workspace package hoisted to the root isn't this package's: declare it here too.
    const needed = Object.entries(projectTools(this.fs, project)).filter(([peer, range]) => {
      const version = installed(this.fs, project.cwd, peer)?.version;
      return !declared.has(peer) || !version || !satisfies(version, range);
    });
    for (const [peer, range] of needed) {
      const version = installed(this.fs, project.cwd, peer)?.version;
      if (version && gtr(version, range)) {
        const why = peer === 'typescript' ? ' The linter (typescript-eslint) supports TypeScript up to 6.0, which understands the same code as 7.' : '';
        this.warn(`${peer} ${version} is newer than these standards support (${range}), so ${peer}@${range} is installed instead.${why}`);
      }
    }
    // Some plugins still declare an older ESLint peer range (jsx-a11y: up to 9); npm would add its own ESLint for them.
    const tools = `${String(needed.length)} tool(s) for ${FRAMEWORK_LABELS[project.framework]}`;
    if (needed.length) await add(tools, needed.map(([peer, range]) => `${peer}@${range}`), { skipPeers: true });
    else await this.log.task(`Checking the tools for ${FRAMEWORK_LABELS[project.framework]}`, () => Promise.resolve(), { done: `The tools for ${FRAMEWORK_LABELS[project.framework]} are already installed`, live: false });
    return [`installed ${PACKAGE}${needed.length ? ` + ${tools}` : ''}`];
  }

  @Option({ flags: '--framework <name>', description: 'The technology, instead of asking', choices: [...FRAMEWORKS] })
  parseFramework(value: string): Framework {
    return value as Framework;
  }

  @Option({ flags: '--island <name>', description: 'Astro: a UI framework its islands use, instead of asking (repeatable)', choices: ['react', 'vue'] })
  parseIsland(value: string, previous: Island[] = []): Island[] {
    return [...previous, value as Island];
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
