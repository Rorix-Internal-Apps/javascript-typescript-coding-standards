import { finalize, protectedRules as parentProtected, resolveOptions, type ResolvedOptions, type StandardsOptions, tsJsLayer } from '@rorix/ts-js-standards';
import angular from 'angular-eslint';
import type { Linter } from 'eslint';

// Each layer re-exports its parent, so child packages only depend on their direct parent.
export * from '@rorix/ts-js-standards';

/** Rules `standards check` warns about when a project turns them off. */
export const protectedRules: string[] = [...parentProtected, '@angular-eslint/template/no-negated-async'];

const TS_FILES = ['**/*.ts'];
/** External templates, and inline ones (the processor turns `template:` strings into virtual .html files). */
const TEMPLATE_FILES = ['**/*.html'];

const scope = (files: string[], configs: Linter.Config[]): Linter.Config[] => configs.map(c => ({ ...c, files }));

/**
 * ts-js + angular-eslint, as `ng add angular-eslint` sets it up: `tsRecommended` with inline templates for
 * `*.ts`, `templateRecommended` + `templateAccessibility` for templates, and the `app` selector prefix.
 */
export function angularLayer(o: ResolvedOptions): Linter.Config[] {
  return [
    ...tsJsLayer(o),
    // Registered for every file (same objects as the presets below), so project rules such as a custom
    // selector prefix work wherever they land, inline templates and .js files included.
    { name: '@rorix/angular/plugins', plugins: { '@angular-eslint': angular.tsPlugin, '@angular-eslint/template': angular.templatePlugin } },
    ...scope(TS_FILES, angular.configs.tsRecommended),
    {
      name: '@rorix/angular/ts',
      files: TS_FILES,
      processor: angular.processInlineTemplates,
      rules: {
        // Same as `ng new` + `ng add angular-eslint`; change the prefix with `rules` (see the README).
        '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'app', style: 'camelCase' }],
        '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'app', style: 'kebab-case' }],
      },
    },
    ...scope(TEMPLATE_FILES, angular.configs.templateRecommended),
    ...(o.a11y ? scope(TEMPLATE_FILES, angular.configs.templateAccessibility) : []),
  ];
}

/**
 * ESLint flat config for Angular projects (TypeScript and HTML templates).
 * Order (later wins): official presets → our rules → `options.rules` → `extra` blocks.
 */
export function angularStandards(options: StandardsOptions = {}, ...extra: Linter.Config[]): Linter.Config[] {
  const o = resolveOptions(options);
  return finalize(o, angularLayer(o), extra);
}
