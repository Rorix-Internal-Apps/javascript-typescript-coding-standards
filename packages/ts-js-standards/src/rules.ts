import type { Linter } from 'eslint';
import type { ResolvedOptions } from './options.js';

/** Our additions on top of the official presets. */
export function ownRules(o: ResolvedOptions): Linter.RulesRecord {
  return {
    'no-eval': 'error',
    'no-new-func': 'error',
    // With type info, typescript-eslint's version replaces the core rule.
    ...(o.typeChecked ? {} : { 'no-implied-eval': 'error' }),
    // Every eslint-disable comment must say why: `// eslint-disable-next-line rule -- reason`.
    '@eslint-community/eslint-comments/require-description': 'error',
  };
}
