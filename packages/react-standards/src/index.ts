import { finalize, protectedRules as parentProtected, resolveOptions, type ResolvedOptions, scoped, type StandardsOptions, tsJsLayer } from '@rorix/ts-js-standards';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type { ESLint, Linter } from 'eslint';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

// Each layer re-exports its parent, so child packages only depend on their direct parent.
export * from '@rorix/ts-js-standards';

/** Rules `standards check` warns about when a project turns them off. */
export const protectedRules: string[] = [...parentProtected, 'react-hooks/rules-of-hooks'];

export interface ReactLayerOptions {
  /**
   * false: add rules only, without plugin objects, for presets that already register
   * react, react-hooks and jsx-a11y (eslint-config-next). Flat config throws when one plugin
   * name is registered with two different objects.
   */
  registerPlugins?: boolean;
}

/** The plugin objects this layer registers, for presets that want to reuse them. */
export const reactPlugins: Record<string, ESLint.Plugin> = {
  'react': react,
  'react-hooks': reactHooks as ESLint.Plugin,
  'jsx-a11y': jsxA11y,
};

/**
 * The project's React version. eslint-plugin-react's `version: 'detect'` crashes on ESLint 10
 * (it calls the removed `context.getFilename()`), so we resolve it ourselves. Without React installed,
 * we use the plugin's own default, which means "latest".
 */
export function reactVersion(cwd: string): string {
  try {
    const manifest = createRequire(join(cwd, 'package.json')).resolve('react/package.json');
    return (JSON.parse(readFileSync(manifest, 'utf8')) as { version: string }).version;
  }
  catch {
    return '999.999.999';
  }
}

/** React settings and browser globals. Presets that set `react.version: 'detect'` must be followed by this. */
export const reactSettings = (o: ResolvedOptions): Linter.Config => ({
  name: '@rorix/react/settings',
  files: o.files,
  settings: { react: { version: reactVersion(o.tsconfigRootDir) } },
  languageOptions: { globals: globals.browser },
});

/** ts-js (with JSX formatting) + eslint-plugin-react, react-hooks (React Compiler rules) and jsx-a11y. */
export function reactLayer(options: ResolvedOptions, { registerPlugins = true }: ReactLayerOptions = {}): Linter.Config[] {
  const o = { ...options, jsx: true };
  const presets: [string, Linter.Config][] = [
    ['react/recommended', react.configs.flat.recommended as Linter.Config],
    ['react/jsx-runtime', react.configs.flat['jsx-runtime'] as Linter.Config],
    ['react-hooks/recommended', reactHooks.configs.flat.recommended],
    ...(o.a11y ? [[`jsx-a11y/${o.strict ? 'strict' : 'recommended'}`, jsxA11y.flatConfigs[o.strict ? 'strict' : 'recommended']] as [string, Linter.Config]] : []),
  ];
  return [
    ...tsJsLayer(o),
    ...scoped(o.files, presets.map(([name, { plugins, ...rest }]) => ({ ...rest, name, ...(registerPlugins && { plugins }) }))),
    reactSettings(o),
    // TypeScript checks component props; prop-types only duplicates that.
    { name: '@rorix/react/typescript', files: ['**/*.{ts,mts,cts,tsx}'], rules: { 'react/prop-types': 'off' } },
  ];
}

/**
 * ESLint flat config for React projects.
 * Order (later wins): official presets → our rules → `options.rules` → `extra` blocks.
 */
export function reactStandards(options: StandardsOptions = {}, ...extra: Linter.Config[]): Linter.Config[] {
  const o = resolveOptions(options);
  return finalize(o, reactLayer(o), extra);
}
