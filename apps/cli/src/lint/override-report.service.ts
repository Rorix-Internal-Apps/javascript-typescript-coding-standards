import { readdirSync } from 'node:fs';
import { extname, join, matchesGlob, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Injectable } from '@nestjs/common';
import type { Linter } from 'eslint';
import { importFromProject } from '../core/project-require.js';
import { factoryName, configModule, type Project, type StepResult } from '../frameworks.js';
import { TemplateService } from '../templates/template.service.js';
import { EslintRunnerService } from './eslint-runner.service.js';

type RuleMap = Record<string, unknown>;
export interface RuleDiff {
  rule: string;
  kind: 'added' | 'changed' | 'disabled';
  detail: string;
}

const SEVERITY = ['off', 'warn', 'error'];
export const severity = (value: unknown): number => {
  const s: unknown = Array.isArray(value) ? value[0] : value;
  return s === 'error' || s === 2 ? 2 : s === 'warn' || s === 1 ? 1 : 0;
};
const ruleOptions = (value: unknown): string => JSON.stringify(Array.isArray(value) ? value.slice(1) : []);

/** How the project's resolved rules differ from a pristine call of the factory. */
export function diffRules(pristine: RuleMap, project: RuleMap): RuleDiff[] {
  const diffs: RuleDiff[] = [];
  for (const rule of new Set([...Object.keys(pristine), ...Object.keys(project)])) {
    const before = severity(pristine[rule]);
    const after = severity(project[rule]);
    if (before === 0 && after === 0) continue;
    if (after === 0) diffs.push({ rule, kind: 'disabled', detail: 'off' });
    else if (before === 0) diffs.push({ rule, kind: 'added', detail: SEVERITY[after] ?? '' });
    else if (before !== after) diffs.push({ rule, kind: 'changed', detail: `${SEVERITY[before] ?? ''} → ${SEVERITY[after] ?? ''}` });
    else if (ruleOptions(pristine[rule]) !== ruleOptions(project[rule])) diffs.push({ rule, kind: 'changed', detail: 'options changed' });
  }
  return diffs;
}

const patterns = (list: unknown): string[] => (Array.isArray(list) ? list.flat().filter((p): p is string => typeof p === 'string') : []);

/** Every config item that sets `rule` for `file`, in order (the last one wins): its name, or its `files` globs. */
export function chain(configs: Linter.Config[], file: string, rule: string): string[] {
  return configs.flatMap((c) => {
    if (!c.rules || !(rule in c.rules)) return [];
    const files = patterns(c.files);
    if (files.length && !files.some(p => matchesGlob(file, p))) return [];
    if (patterns(c.ignores).some(p => matchesGlob(file, p))) return [];
    return [c.name ?? (files.join(', ') || 'unnamed block')];
  });
}

/** The config item that last set `rule` for `file`. */
export const setBy = (configs: Linter.Config[], file: string, rule: string): string => chain(configs, file, rule).at(-1) ?? 'unknown';

const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage', 'out']);

/** The first file of each extension in the project (skipping dependencies, build output and dot-folders). */
export function representativeFiles(cwd: string, limit = 5000): string[] {
  const byExt = new Map<string, string>();
  const queue = [cwd];
  let seen = 0;
  while (queue.length && seen < limit) {
    const dir = queue.shift() ?? '';
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      seen++;
      if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) queue.push(path);
      else if (extname(entry.name) && !byExt.has(extname(entry.name))) byExt.set(extname(entry.name), path);
    }
  }
  return [...byExt.values()];
}

const SEVERITY_NAME = ['off', 'warn', 'error'];
const describeSetting = (value: unknown): string => {
  if (value === undefined) return 'not set';
  if (severity(value) === 0) return 'off';
  const options = Array.isArray(value) ? value.slice(1) : [];
  return `${SEVERITY_NAME[severity(value)] ?? 'off'}${options.length ? ` ${JSON.stringify(options)}` : ''}`;
};

const MARK = { added: '+', changed: '~', disabled: '-' };

@Injectable()
export class OverrideReportService {
  constructor(
    private readonly eslint: EslintRunnerService,
    private readonly templates: TemplateService,
  ) {}

  /** The project's ESLint, the package defaults (a pristine factory call), protected rules and the config items. */
  private async load(project: Project) {
    const { cwd } = project;
    const { ESLint } = await this.eslint.load(cwd);
    const std = await importFromProject<Record<string, unknown>>(cwd, configModule(project.framework));
    const factory = std[factoryName(project.framework)] as (o: object) => Linter.Config[] | Promise<Linter.Config[]>;
    const protectedRules = new Set((std.protectedRules as string[] | undefined) ?? []);
    const options = { tsconfigRootDir: cwd, ...(project.islands?.length && { islands: project.islands }) };
    const pristine = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: await factory(options) });
    const actual = new ESLint({ cwd });
    const configFile = this.templates.findEslintConfig(cwd);
    const exported = configFile && /\.[mc]?js$/.test(configFile)
      ? ((await import(pathToFileURL(join(cwd, configFile)).href)) as { default: Linter.Config[] | Promise<Linter.Config[]> }).default
      : [];
    const configs = (await exported).flat();
    const rulesOf = async (e: InstanceType<typeof ESLint>, file: string) => ((await e.calculateConfigForFile(file)) as { rules?: RuleMap } | undefined)?.rules;
    return { pristine, actual, protectedRules, configs, rulesOf };
  }

  /** A rule's final setting per file type, the config items that set it, and the package default. */
  async explain(project: Project, rule: string, file?: string): Promise<string> {
    const { pristine, actual, protectedRules, configs, rulesOf } = await this.load(project);
    const files = file ? [join(project.cwd, file)] : representativeFiles(project.cwd);
    const lines = [`${rule}${protectedRules.has(rule) ? ' (protected: npx @rorix/standards check warns if it is turned off)' : ''}`];
    for (const path of files) {
      if (await actual.isPathIgnored(path)) continue;
      const rules = await rulesOf(actual, path);
      if (!rules || !(rule in rules)) continue;
      const rel = relative(project.cwd, path);
      const defaults = (await rulesOf(pristine, path))?.[rule];
      const by = chain(configs, rel, rule);
      lines.push(`  ${rel}`);
      lines.push(`    setting:         ${describeSetting(rules[rule])}`);
      lines.push(`    package default: ${describeSetting(defaults)}`);
      if (by.length) lines.push(`    set by:          ${by.join(' → ')}`);
    }
    if (lines.length === 1) lines.push(`  not used for ${file ?? 'any file type in this project'}`);
    return lines.join('\n');
  }

  /** `files`: lint results; one representative file per extension is compared. */
  async report(project: Project, files: string[], strictProtected = false): Promise<StepResult> {
    const { cwd } = project;
    const { pristine, actual, protectedRules, configs, rulesOf } = await this.load(project);

    const byExt = new Map<string, string>();
    for (const f of files) if (!byExt.has(extname(f))) byExt.set(extname(f), f);

    const seen = new Map<string, RuleDiff & { by: string }>();
    for (const file of byExt.values()) {
      for (const d of diffRules((await rulesOf(pristine, file)) ?? {}, (await rulesOf(actual, file)) ?? {})) {
        const key = `${d.rule}|${d.detail}`;
        if (!seen.has(key)) seen.set(key, { ...d, by: setBy(configs, relative(cwd, file), d.rule) });
      }
    }

    const diffs = [...seen.values()];
    const protectedOff = diffs.filter(d => d.kind === 'disabled' && protectedRules.has(d.rule)).map(d => d.rule);
    const lines = diffs.map(d => `  ${MARK[d.kind]} ${d.rule.padEnd(42)} ${d.detail.padEnd(17)} (${d.by})`);
    lines.push(`Protected rules turned off: ${protectedOff.length ? protectedOff.join(', ') : 'none ✔'}`);
    return {
      name: 'Overrides',
      ok: !(strictProtected && protectedOff.length),
      summary: `${String(diffs.length)} rule(s) differ from ${configModule(project.framework)} defaults`,
      details: lines.join('\n'),
    };
  }
}
