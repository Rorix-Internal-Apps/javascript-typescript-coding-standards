import { finalize, nodeLayer, protectedRules as parentProtected, resolveOptions, type ResolvedOptions, type StandardsOptions } from '@rorix/node-standards';
import type { Linter } from 'eslint';

export * from '@rorix/node-standards';

/** Rules `standards check` warns about when a project turns them off. */
export const protectedRules: string[] = [...parentProtected];

/** node + the choices of the current `nest new` scaffold. */
export function nestLayer(o: ResolvedOptions): Linter.Config[] {
  return [
    ...nodeLayer(o),
    {
      name: '@rorix/nest/rules',
      files: o.files,
      rules: {
        // Modules, controllers and providers are often empty classes with a decorator.
        '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
        // Same as the `nest new` scaffold's lint config (its other choice, no-floating-promises: error,
        // already comes from typescript-eslint's type-checked preset).
        '@typescript-eslint/no-explicit-any': 'off',
      },
    },
    {
      name: '@rorix/nest/scaffold-readme',
      files: ['README.md'],
      // The README that `nest new` generates ships unused link definitions (circleci-image, circleci-url).
      rules: { 'markdown/no-unused-definitions': 'off' },
    },
  ];
}

/**
 * ESLint flat config for NestJS projects.
 * Order (later wins): official presets → our rules → `options.rules` → `extra` blocks.
 */
export function nestStandards(options: StandardsOptions = {}, ...extra: Linter.Config[]): Linter.Config[] {
  const o = resolveOptions(options);
  return finalize(o, nestLayer(o), extra);
}
