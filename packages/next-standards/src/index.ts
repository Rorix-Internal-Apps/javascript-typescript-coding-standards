import { finalize, protectedRules as parentProtected, reactLayer, reactSettings, resolveOptions, type ResolvedOptions, type StandardsOptions, withoutPlugins } from '@rorix/react-standards';
import type { Linter } from 'eslint';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

// Each layer re-exports its parent, so child packages only depend on their direct parent.
export * from '@rorix/react-standards';

/** Rules `standards check` warns about when a project turns them off. */
export const protectedRules: string[] = [...parentProtected];

/**
 * eslint-config-next `core-web-vitals`, adapted so it composes with our layers:
 * - its Babel parser is dropped (typescript-eslint parses every file, so type-aware rules keep working);
 * - its `next/typescript` item is dropped (it registers its own copy of typescript-eslint, which our base already has).
 */
function nextOfficial(): Linter.Config[] {
  return (nextVitals)
    .filter(c => c.name !== 'next/typescript')
    .map((c) => {
      if (!c.languageOptions) return { ...c, name: c.name ?? 'next/ignores' };
      const languageOptions = { ...c.languageOptions };
      delete languageOptions.parser;
      delete languageOptions.parserOptions;
      return { ...c, languageOptions };
    });
}

/** eslint-config-next `typescript`: only Next's own rule choices; typescript-eslint itself comes from our base. */
function nextTypescriptRules(o: ResolvedOptions): Linter.Config[] {
  return (nextTs)
    .filter(c => !c.name && c.rules && Object.keys(c.rules).length)
    .map(c => ({ name: 'next/typescript/rules', files: o.files, rules: c.rules }));
}

/**
 * react (rules only) + eslint-config-next. Next's plugin objects (react, react-hooks, jsx-a11y, import, @next/next)
 * are registered once for every code file and our React rules use them, so no plugin is registered twice (G1).
 */
export function nextLayer(o: ResolvedOptions): Linter.Config[] {
  const official = nextOfficial();
  const plugins = Object.assign({}, ...official.map(c => c.plugins ?? {})) as Linter.Config['plugins'];
  return [
    { name: '@rorix/next/plugins', files: o.files, plugins },
    ...withoutPlugins(reactLayer(o), Object.keys(plugins ?? {})),
    // Next's own choices win over our React layer (e.g. react/no-unknown-property off for styled-jsx).
    ...official,
    ...nextTypescriptRules(o),
    // Next sets react.version 'detect', which crashes eslint-plugin-react on ESLint 10; use the real version.
    reactSettings(o),
  ];
}

/**
 * ESLint flat config for Next.js projects.
 * Order (later wins): our base → React layer → eslint-config-next → `options.rules` → `extra` blocks.
 */
export function nextStandards(options: StandardsOptions = {}, ...extra: Linter.Config[]): Linter.Config[] {
  const o = resolveOptions(options);
  return finalize(o, nextLayer(o), extra);
}
