import { extname, join, matchesGlob, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Injectable } from '@nestjs/common';
import type { Linter } from 'eslint';
import { importFromProject } from '../core/project-require.js';
import { factoryName, packageName, type Project, type StepResult } from '../frameworks.js';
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

/** The config item that last set `rule` for `file` (its name, or its `files` globs). */
export function setBy(configs: Linter.Config[], file: string, rule: string): string {
  for (const c of [...configs].reverse()) {
    if (!c.rules || !(rule in c.rules)) continue;
    const files = patterns(c.files);
    if (files.length && !files.some(p => matchesGlob(file, p))) continue;
    if (patterns(c.ignores).some(p => matchesGlob(file, p))) continue;
    return c.name ?? (files.join(', ') || 'unnamed block');
  }
  return 'unknown';
}

const MARK = { added: '+', changed: '~', disabled: '-' };

@Injectable()
export class OverrideReportService {
  constructor(
    private readonly eslint: EslintRunnerService,
    private readonly templates: TemplateService,
  ) {}

  /** `files`: lint results; one representative file per extension is compared. */
  async report(project: Project, files: string[], strictProtected = false): Promise<StepResult> {
    const { cwd } = project;
    const { ESLint } = await this.eslint.load(cwd);
    const std = await importFromProject<Record<string, unknown>>(cwd, packageName(project.framework));
    const factory = std[factoryName(project.framework)] as (o: object) => Linter.Config[];
    const protectedRules = new Set((std.protectedRules as string[] | undefined) ?? []);
    const pristine = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: factory({ tsconfigRootDir: cwd }) });
    const actual = new ESLint({ cwd });
    const configFile = this.templates.findEslintConfig(cwd);
    const configs = configFile && /\.[mc]?js$/.test(configFile)
      ? ((await import(pathToFileURL(join(cwd, configFile)).href)) as { default: Linter.Config[] }).default.flat()
      : [];

    const byExt = new Map<string, string>();
    for (const f of files) if (!byExt.has(extname(f))) byExt.set(extname(f), f);

    const seen = new Map<string, RuleDiff & { by: string }>();
    for (const file of byExt.values()) {
      const rules = async (e: InstanceType<typeof ESLint>) => ((await e.calculateConfigForFile(file)) as { rules?: RuleMap } | undefined)?.rules ?? {};
      for (const d of diffRules(await rules(pristine), await rules(actual))) {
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
      summary: `${String(diffs.length)} rule(s) differ from ${packageName(project.framework)} defaults`,
      details: lines.join('\n'),
    };
  }
}
