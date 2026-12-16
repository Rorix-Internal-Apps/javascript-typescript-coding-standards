import { finalize, protectedRules as parentProtected, resolveOptions, type ResolvedOptions, scoped, type StandardsOptions, tsJsLayer } from '@rorix/ts-js-standards';
import type { Linter } from 'eslint';
import n from 'eslint-plugin-n';

// Each layer re-exports its parent, so child packages only depend on their direct parent.
export * from '@rorix/ts-js-standards';

/** Rules `standards check` warns about when a project turns them off. */
export const protectedRules: string[] = [...parentProtected];

/** ts-js + eslint-plugin-n `flat/recommended` (ESM or CommonJS, from the project's package.json `type`). */
export function nodeLayer(o: ResolvedOptions): Linter.Config[] {
  return [
    ...tsJsLayer(o),
    ...scoped(o.files, [n.configs['flat/recommended']]),
    {
      name: '@rorix/node/typescript',
      files: ['**/*.{ts,mts,cts,tsx}'],
      // tsc already reports missing modules, and resolves type-only paths (e.g. `pkg/types.js`) that n can't.
      rules: { 'n/no-missing-import': 'off' },
    },
  ];
}

/**
 * ESLint flat config for Node.js projects.
 * Order (later wins): official presets → our rules → `options.rules` → `extra` blocks.
 */
export function nodeStandards(options: StandardsOptions = {}, ...extra: Linter.Config[]): Linter.Config[] {
  const o = resolveOptions(options);
  return finalize(o, nodeLayer(o), extra);
}
