import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import type { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { markdownConfig, yamlConfig } from './files.js';
import { JS_FILES, resolveOptions, type ResolvedOptions, type StandardsOptions } from './options.js';
import { ownRules } from './rules.js';

export * from './options.js';
export { protectedRules } from './protected.js';
export { markdownConfig, yamlConfig };

/** Scope items that have no `files` to the given globs, so JS/TS rules never run on Markdown or YAML. */
export const scoped = (files: string[], configs: Linter.Config[]): Linter.Config[] =>
  configs.map(c => (c.files || !(c.rules ?? c.languageOptions) ? c : { ...c, files }));

/**
 * Removes the named plugins from config items, for presets that already register them (eslint-config-next,
 * Nuxt): flat config refuses one plugin name with two different objects. The rules keep working with the
 * preset's plugin objects. Items left with only a name are dropped.
 */
export function withoutPlugins(configs: Linter.Config[], names: string[]): Linter.Config[] {
  return configs.flatMap((c) => {
    if (!c.plugins || !names.some(n => n in (c.plugins ?? {}))) return [c];
    const plugins = Object.fromEntries(Object.entries(c.plugins).filter(([n]) => !names.includes(n)));
    const result: Linter.Config = { ...c, plugins };
    if (!Object.keys(plugins).length) delete result.plugins;
    return Object.keys(result).some(k => k !== 'name' && k !== 'files') ? [result] : [];
  });
}

/** typescript-eslint's parser, for presets that embed it (astro-eslint-parser, vue-eslint-parser). */
export const typescriptParser: Linter.Parser = tseslint.parser;

/** Turns type-aware rules off for files outside every tsconfig (plain JS, virtual code blocks). */
export const withoutTypes = (name: string, files: string[]): Linter.Config => ({ ...tseslint.configs.disableTypeChecked, name, files });

export function stylisticConfig(o: ResolvedOptions): Linter.Config[] {
  if (!o.stylistic) return [];
  const preset = stylistic.configs.customize({ ...o.stylistic, jsx: o.jsx });
  return [{
    name: '@rorix/ts-js/stylistic',
    files: o.files,
    ...preset,
    // Allow the other quote style to avoid escaping ("don't"), as in the YAML rules.
    rules: { ...preset.rules, '@stylistic/quotes': ['error', o.stylistic.quotes, { allowTemplateLiterals: 'always', avoidEscape: true }] },
  }];
}

/**
 * The ts-js layer without global ignores and project rules. Framework layers call this,
 * add their own items, and pass the result to `finalize`.
 */
export function tsJsLayer(o: ResolvedOptions): Linter.Config[] {
  const ts = o.typeChecked
    ? [...(o.strict ? tseslint.configs.strictTypeChecked : tseslint.configs.recommendedTypeChecked), ...tseslint.configs.stylisticTypeChecked]
    : [...(o.strict ? tseslint.configs.strict : tseslint.configs.recommended), ...tseslint.configs.stylistic];

  return [
    { ...js.configs.recommended, name: '@eslint/js/recommended', files: o.files },
    ...scoped(o.files, ts),
    ...(o.typeChecked
      ? [
          {
            name: '@rorix/ts-js/type-checked',
            files: o.files,
            languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: o.tsconfigRootDir } },
          },
        ]
      : []),
    { ...comments.recommended, files: o.files },
    { name: '@rorix/ts-js/rules', files: o.files, rules: ownRules(o) },
    ...stylisticConfig(o),
    ...markdownConfig(o),
    ...yamlConfig(o),
  ] as Linter.Config[];
}

/** Send each project rule to the files its plugin understands (a JS rule can't run on Markdown, and vice versa). */
function projectRules(o: ResolvedOptions): Linter.Config[] {
  const groups = { code: o.files, markdown: ['**/*.md'], yml: ['**/*.{yml,yaml}'] };
  const byGroup: Record<string, Linter.RulesRecord> = {};
  for (const [rule, value] of Object.entries(o.rules)) {
    const group = rule.startsWith('markdown/') ? 'markdown' : rule.startsWith('yml/') ? 'yml' : 'code';
    (byGroup[group] ??= {})[rule] = value;
  }
  return Object.entries(byGroup).map(([group, rules]) => ({
    name: group === 'code' ? 'project/rules' : `project/rules/${group}`,
    files: groups[group as keyof typeof groups],
    rules,
  }));
}

/**
 * Wrap layer items with global ignores, project rules and extra blocks, in that precedence order.
 * Plain JS files are usually outside every tsconfig, so type-aware rules are turned off for them
 * after all layers (a framework layer may turn some on again).
 */
export function finalize(o: ResolvedOptions, layers: Linter.Config[], extra: Linter.Config[]): Linter.Config[] {
  return [
    { name: 'project/ignores', ignores: o.ignores },
    ...layers,
    ...(o.typeChecked ? [withoutTypes('@rorix/ts-js/js-without-types', JS_FILES)] : []),
    ...projectRules(o),
    ...extra,
  ];
}

/**
 * ESLint flat config for TypeScript/JavaScript projects.
 * Order (later wins): official presets → our rules → `options.rules` → `extra` blocks.
 */
export function tsJsStandards(options: StandardsOptions = {}, ...extra: Linter.Config[]): Linter.Config[] {
  const o = resolveOptions(options);
  return finalize(o, tsJsLayer(o), extra);
}
