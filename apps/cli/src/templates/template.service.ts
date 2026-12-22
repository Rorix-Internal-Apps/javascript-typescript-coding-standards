import { join } from 'node:path';
import { styleText } from 'node:util';
import { Injectable } from '@nestjs/common';
import { applyEdits, modify } from 'jsonc-parser';
import { FsService } from '../core/fs.service.js';
import { LoggerService } from '../core/logger.service.js';
import { resolveFromProject } from '../core/project-require.js';
import { PromptService } from '../core/prompt.service.js';
import { configFunction, configModule, type Framework, type Island, PACKAGE, type Project } from '../frameworks.js';
import { VscodeSettingsService } from './vscode-settings.service.js';

export const ESLINT_CONFIG_FILES = ['eslint.config.js', 'eslint.config.mjs', 'eslint.config.cjs', 'eslint.config.ts', 'eslint.config.mts', 'eslint.config.cts'];

export interface WriteOptions {
  force?: boolean;
  yes?: boolean;
}

/** Lines only in `before` get `-`, lines only in `after` get `+`. Enough for small wrapper files. */
export function lineDiff(before: string, after: string): string {
  const a = before.split('\n');
  const b = after.split('\n');
  return [...a.filter(l => !b.includes(l)).map(l => `- ${l}`), ...b.filter(l => !a.includes(l)).map(l => `+ ${l}`)].join('\n');
}

export function eslintConfigTemplate(f: Framework, islands: Island[] = []): string {
  const docs = `// Defaults and every option: https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/tree/main/packages/${f}-standards#readme`;
  // Shows where the project's own settings go, so overriding the standards needs no docs.
  const options = [
    ...(islands.length ? [`  islands: [${islands.map(i => `'${i}'`).join(', ')}],`] : []),
    "  // Your own rule settings go here and win over the standards, e.g. 'no-console': 'off'.",
    '  rules: {},',
  ].join('\n');
  // Nuxt: our items go into Nuxt's generated withNuxt (or its CI fallback when .nuxt isn't prepared).
  const factory = configFunction(f);
  return `import { ${factory} } from '${configModule(f)}';\n\n${docs}\nexport default ${factory}({\n${options}\n});\n`;
}

const JSON_FORMAT = { formattingOptions: { insertSpaces: true, tabSize: 2, eol: '\n' } };

@Injectable()
export class TemplateService {
  constructor(
    private readonly fs: FsService,
    private readonly prompt: PromptService,
    private readonly log: LoggerService,
    private readonly vscode: VscodeSettingsService,
  ) {}

  findEslintConfig(cwd: string): string | undefined {
    return ESLINT_CONFIG_FILES.find(f => this.fs.exists(join(cwd, f)));
  }

  /** Never overwrites without --force; with --force, shows a diff and asks (unless --yes). */
  private async write(cwd: string, file: string, content: string, opts: WriteOptions): Promise<string> {
    const path = join(cwd, file);
    const current = this.fs.readText(path);
    if (current === undefined) {
      this.fs.writeText(path, content);
      return `created ${file}`;
    }
    if (current === content) return `kept ${file} (already up to date)`;
    if (!opts.force) return `kept ${file} (it already exists; add --force to replace it)`;
    const diff = lineDiff(current, content).split('\n').map(l => styleText(l.startsWith('-') ? 'red' : 'green', l)).join('\n');
    this.log.info(`\n${file}:\n${diff}\n`);
    if (!(await this.prompt.confirm(`Replace ${file}?`, opts.yes))) return `kept ${file}`;
    this.fs.writeText(path, content);
    return `replaced ${file}`;
  }

  /** Writes eslint.config.mjs; with --force, replaces an existing config in place (e.g. create-vue's eslint.config.ts). */
  async eslintConfig(project: Project, opts: WriteOptions): Promise<string> {
    const existing = this.findEslintConfig(project.cwd);
    // A project's own config (create-vite, create-next-app, nest new) would leave the standards unused: in a terminal,
    // offer to replace it right away (the diff is shown and the answer defaults to no) instead of asking for a re-run.
    // --yes without --force never replaces it.
    const own = existing !== undefined && !opts.yes && this.prompt.interactive && !this.fs.readText(join(project.cwd, existing))?.includes(configModule(project.framework));
    if (own && !opts.force) this.log.info(`\nThis project already has its own ESLint config, ${existing}, so the standards wouldn't be applied. Replacing it applies them. Your current settings are removed, but you can put any of them back later under \`rules\` in the new file, where your settings win over the standards. If you answer no, you'll be shown how to add the standards to your own config instead.`);
    return this.write(project.cwd, existing ?? 'eslint.config.mjs', eslintConfigTemplate(project.framework, project.islands), { ...opts, force: own || opts.force });
  }

  /** A solution-style tsconfig (Vite) only references other configs: `files: []` + `references`. */
  solutionReferences(cwd: string): string[] {
    const config = this.fs.readJson<{ files?: unknown[]; references?: { path: string }[] }>(join(cwd, 'tsconfig.json'));
    if (!config?.references?.length || config.files?.length !== 0) return [];
    return config.references.map(r => (r.path.endsWith('.json') ? r.path : join(r.path, 'tsconfig.json')));
  }

  /** Adds `extends` to an existing tsconfig that has none; never replaces a tsconfig. Undefined when the file is missing. */
  private addExtends(cwd: string, file: string, preset: string): string | undefined {
    const path = join(cwd, file);
    const text = this.fs.readText(path);
    if (text === undefined) return undefined;
    const current = this.fs.readJson<{ extends?: unknown }>(path)?.extends;
    if (current !== undefined) {
      return JSON.stringify(current).includes(preset) ? `kept ${file} (already extends ${preset})` : `kept ${file}: it already extends ${JSON.stringify(current)}. Fix: add "${preset}" to its "extends" to use the standards' TypeScript settings.`;
    }
    this.fs.writeText(path, applyEdits(text, modify(text, ['extends'], preset, { ...JSON_FORMAT, getInsertionIndex: () => 0 })));
    return `updated ${file} (extends ${preset})`;
  }

  /**
   * Creates tsconfig.json, or adds `extends` to an existing one that has none. For a solution-style
   * tsconfig without compilerOptions (Vite, create-vue), adds it to the referenced app config
   * (e.g. tsconfig.app.json) instead.
   * Nuxt generates its tsconfig in .nuxt/, so it's left alone.
   */
  async tsconfig(project: Project, opts: WriteOptions): Promise<string> {
    if (project.framework === 'nuxt') return 'kept tsconfig.json (Nuxt generates its tsconfig in .nuxt/)';
    const preset = `${configModule(project.framework)}/tsconfig`;
    const references = this.solutionReferences(project.cwd);
    // A root with compilerOptions (Angular) is the base its references extend, so the preset goes there.
    const rootIsBase = this.fs.readJson<{ compilerOptions?: object }>(join(project.cwd, 'tsconfig.json'))?.compilerOptions !== undefined;
    if (references.length && !rootIsBase) {
      const app = references.filter(r => /(^|[./])app\.json$|app\/tsconfig\.json$/.test(r));
      const done = app.map(r => this.addExtends(project.cwd, r, preset)).filter(Boolean);
      if (done.length) return done.join(', ');
      return `kept tsconfig.json: it only points to ${references.join(', ')}. Fix: add "extends": "${preset}" to the one for your source code.`;
    }
    return this.addExtends(project.cwd, 'tsconfig.json', preset)
      ?? this.write(project.cwd, 'tsconfig.json', `${JSON.stringify({ extends: preset }, null, 2)}\n`, opts);
  }

  private packageFile(project: Project, file: string): string {
    const path = resolveFromProject(project.cwd, `${configModule(project.framework)}/${file}`);
    const text = path && this.fs.readText(path);
    if (!text) throw new Error(`${PACKAGE} isn't installed in this project, so its ${file} can't be copied. Fix: run \`npx @rorix/standards init\` (without --no-install).`);
    return text;
  }

  /** `dir`: where to write (the repo root for a workspace package: editors read it from there). */
  async editorconfig(project: Project, opts: WriteOptions, dir = project.cwd): Promise<string> {
    return this.write(dir, '.editorconfig', this.packageFile(project, 'editorconfig'), opts);
  }

  vscodeDefaults(project: Project, file: 'settings.json' | 'extensions.json'): string {
    return this.packageFile(project, `vscode/${file}`);
  }

  /** Merges package defaults into `dir`/.vscode/*.json (the repo root for a workspace package); project keys win. */
  vscodeFiles(project: Project, dir = project.cwd): string[] {
    return (['settings.json', 'extensions.json'] as const).map((file) => {
      const path = join(dir, '.vscode', file);
      const before = this.fs.readText(path);
      const after = this.vscode.merge(before, this.vscodeDefaults(project, file));
      if (after === before) return `kept .vscode/${file} (already up to date)`;
      this.fs.writeText(path, after);
      return `${before === undefined ? 'created' : 'merged'} .vscode/${file}`;
    });
  }

  /** Adds lint/lint:fix/typecheck scripts that don't exist yet. `typecheck`: the command(s) `npx @rorix/standards check` runs. */
  scripts(project: Project, typecheck = 'tsc --noEmit'): string {
    const path = join(project.cwd, 'package.json');
    let text = this.fs.readText(path) ?? '{}';
    const existing = this.fs.readJson<{ scripts?: Record<string, string> }>(path)?.scripts ?? {};
    const wanted: Record<string, string> = { 'lint': 'eslint .', 'lint:fix': 'eslint . --fix', typecheck };
    const added = Object.keys(wanted).filter(name => !(name in existing));
    for (const name of added) text = applyEdits(text, modify(text, ['scripts', name], wanted[name], JSON_FORMAT));
    if (added.length) this.fs.writeText(path, text);
    return added.length ? `added scripts: ${added.join(', ')}` : 'kept package.json scripts';
  }
}
