import { join } from 'node:path';
import { Command, CommandRunner } from 'nest-commander';
import { satisfies } from 'semver';
import { FsService } from '../core/fs.service.js';
import { binPath, installed, projectTools } from '../core/installed.js';
import { ProcessService } from '../core/process.service.js';
import { LoggerService } from '../core/logger.service.js';
import { FrameworkDetectorService } from '../detection/framework-detector.service.js';
import { WorkspacesService } from '../detection/workspaces.service.js';
import { configModule, exitCode, FRAMEWORK_LABELS, lintRunsEslint, PACKAGE, type Project, type StepResult } from '../frameworks.js';
import { HardeningService } from '../hardening/hardening.service.js';
import { SUPPRESSIONS_FILE } from '../lint/eslint-runner.service.js';
import { TypecheckRunnerService } from '../lint/typecheck-runner.service.js';
import { TemplateService } from '../templates/template.service.js';
import { VscodeSettingsService } from '../templates/vscode-settings.service.js';

export const NODE_RANGE = '>=22.13';
const PRETTIER_FILES = ['.prettierrc', '.prettierrc.json', '.prettierrc.yaml', '.prettierrc.yml', '.prettierrc.js', '.prettierrc.mjs', '.prettierrc.cjs', 'prettier.config.js', 'prettier.config.mjs'];

@Command({ name: 'doctor', description: 'Verify the standards setup of this project' })
export class DoctorCommand extends CommandRunner {
  constructor(
    private readonly detector: FrameworkDetectorService,
    private readonly templates: TemplateService,
    private readonly vscode: VscodeSettingsService,
    private readonly hardening: HardeningService,
    private readonly fs: FsService,
    private readonly log: LoggerService,
    private readonly typecheck: TypecheckRunnerService,
    private readonly process: ProcessService,
    private readonly workspaces: WorkspacesService,
  ) {
    super();
  }

  async run(): Promise<void> {
    const root = process.cwd();
    const targets = this.workspaces.targets(root);
    let failed = false;
    for (const dir of targets) {
      if (targets.length > 1 || dir !== root) this.log.info(`\n▸ ${this.workspaces.label(root, dir)}`);
      const project = this.detector.detect(dir);
      const results = [...this.checks(project), ...(await this.baselineCommitted(project))];
      this.log.summary(results);
      failed ||= exitCode(results) !== 0;
    }
    process.exitCode = failed ? 1 : 0;
  }

  /** eslint-suppressions.json must be committed, or CI won't know the baseline. */
  private async baselineCommitted(project: Project): Promise<StepResult[]> {
    if (!this.fs.exists(join(project.cwd, SUPPRESSIONS_FILE))) return [];
    const { code } = await this.process.run('git', ['ls-files', '--error-unmatch', SUPPRESSIONS_FILE], { cwd: project.cwd, quiet: true }).catch(() => ({ code: 1 }));
    return [{ name: 'Baseline', ok: code === 0, warn: true, summary: code === 0 ? `${SUPPRESSIONS_FILE} is committed` : `${SUPPRESSIONS_FILE} is not tracked by git: commit it, or CI won't apply the baseline` }];
  }

  checks(project: Project): StepResult[] {
    const { cwd } = project;
    const name = configModule(project.framework);
    const pkg = installed(this.fs, cwd, PACKAGE);
    const results: StepResult[] = [
      { name: 'Node', ok: satisfies(process.version, NODE_RANGE), summary: `${process.version} (needs ${NODE_RANGE})` },
      { name: 'Package', ok: !!pkg, summary: pkg ? `${PACKAGE}@${pkg.version} (${FRAMEWORK_LABELS[project.framework]})` : `${PACKAGE} is not installed (run npx @rorix/standards init)` },
    ];
    if (!pkg) return results;

    const peerProblems = Object.entries(projectTools(this.fs, project)).flatMap(([peer, range]) => {
      const version = installed(this.fs, cwd, peer)?.version;
      if (!version) return [`${peer} missing (needs ${range})`];
      return satisfies(version, range) ? [] : [`${peer}@${version} (needs ${range})`];
    });
    results.push({ name: 'Tools', ok: !peerProblems.length, summary: peerProblems.length ? peerProblems.join('; ') : 'all installed and in range' });

    const eslintFile = this.templates.findEslintConfig(cwd);
    const usesPackage = !!eslintFile && !!this.fs.readText(join(cwd, eslintFile))?.includes(name);
    results.push({ name: 'ESLint', ok: usesPackage, summary: !eslintFile ? 'no eslint.config.* found' : usesPackage ? `${eslintFile} uses ${name}` : `${eslintFile} doesn't import ${name}` });

    if (project.framework === 'nuxt') {
      const nuxtConfig = ['nuxt.config.ts', 'nuxt.config.js', 'nuxt.config.mjs'].map(f => this.fs.readText(join(cwd, f))).find(Boolean) ?? '';
      const hasModule = nuxtConfig.includes('@nuxt/eslint');
      results.push({ name: 'Nuxt ESLint', ok: hasModule, warn: true, summary: hasModule ? '@nuxt/eslint module enabled' : 'add the @nuxt/eslint module (npx nuxi module add eslint) so the config knows your app dirs and auto-imports; until then the CI fallback is used' });
    }
    else {
      // Solution-style tsconfigs (Vite, create-vue) put `extends` in the referenced app config.
      const files = ['tsconfig.json', ...this.templates.solutionReferences(cwd)];
      const extendsPreset = files.some(f => JSON.stringify(this.fs.readJson<{ extends?: unknown }>(join(cwd, f))?.extends ?? '').includes(name));
      const exists = this.fs.exists(join(cwd, 'tsconfig.json'));
      results.push({ name: 'tsconfig', ok: extendsPreset, warn: true, summary: !exists ? 'no tsconfig.json' : extendsPreset ? `extends ${name}/tsconfig` : `doesn't extend ${name}/tsconfig` });
    }

    const missingTools = this.typecheck.commands(project).filter(c => !binPath(this.fs, cwd, c.bin)).map(c => c.bin);
    const tools = this.typecheck.commands(project).map(c => c.label).join(', ') || 'none (no tsconfig.json)';
    results.push({ name: 'Type check', ok: !missingTools.length, summary: missingTools.length ? `${[...new Set(missingTools)].join(', ')} not installed (run npx @rorix/standards init)` : tools });

    // A workspace package uses the root's .editorconfig and .vscode/.
    const shared = [cwd, this.hardening.root(cwd)];
    const editorconfig = shared.some(dir => this.fs.exists(join(dir, '.editorconfig')));
    results.push({ name: 'EditorConfig', ok: editorconfig, warn: true, summary: editorconfig ? '.editorconfig present' : '.editorconfig missing' });

    const settings = shared.map(dir => this.fs.readText(join(dir, '.vscode', 'settings.json'))).find(text => text !== undefined);
    const overridden = settings === undefined ? [] : this.vscode.overridden(settings, this.templates.vscodeDefaults(project, 'settings.json'));
    results.push({
      name: 'VS Code',
      ok: settings !== undefined,
      warn: true,
      summary: settings === undefined ? '.vscode/settings.json missing' : `settings present, ${String(overridden.length)} package default(s) overridden`,
      details: overridden.length ? overridden.map(k => `  ~ ${k}`).join('\n') : undefined,
    });

    const hardening = this.hardening.missing(project);
    results.push({
      name: 'Hardening',
      ok: !!hardening && !hardening.missing.length,
      warn: true,
      summary: !hardening ? `not available for ${project.pm}` : hardening.missing.length ? `${hardening.file} is missing: ${hardening.missing.map(m => m.split(/[:=]/)[0]).join(', ')}` : `${hardening.file} has the supply-chain settings`,
    });

    const manifest = this.fs.readJson<{ scripts?: Record<string, string>; devDependencies?: Record<string, string>; dependencies?: Record<string, string> }>(join(cwd, 'package.json'));
    const lint = manifest?.scripts?.lint;
    const runsEslint = lintRunsEslint(manifest?.scripts);
    results.push({ name: 'Scripts', ok: runsEslint, warn: true, summary: !lint ? 'no "lint" script' : runsEslint ? `lint: ${lint}` : `"lint" runs \`${lint}\`, not ESLint` });

    const prettier = PRETTIER_FILES.find(f => this.fs.exists(join(cwd, f))) ?? (['prettier'].find(d => d in { ...manifest?.dependencies, ...manifest?.devDependencies }));
    results.push({ name: 'Formatter', ok: !prettier, warn: true, summary: prettier ? `found ${prettier}: formatting comes from ESLint Stylistic, so remove Prettier to avoid two formatters` : 'ESLint Stylistic only (no Prettier)' });
    return results;
  }
}
