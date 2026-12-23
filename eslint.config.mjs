import { tsJsStandards } from '@rorix/ts-js-standards';

// The repo lints itself with its own base package (dogfooding).
export default tsJsStandards(
  {
    ignores: ['.claude/**', 'tests/fixtures/**', 'apps/cli/build/**'],
  },
  {
    name: 'repo/scripts',
    files: ['**/scripts/**/*.mjs', 'apps/cli/bin/*.js'],
    languageOptions: { globals: { URL: 'readonly', console: 'readonly', process: 'readonly' } },
  },
);
