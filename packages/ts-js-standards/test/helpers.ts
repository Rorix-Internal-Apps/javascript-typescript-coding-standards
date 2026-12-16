import { join } from 'node:path';
import type { ESLint, Linter } from 'eslint';
import { fixtureEslint, fixturesRoot } from '../../../tests/lint-fixtures.js';
import { tsJsStandards, type StandardsOptions } from '../src/index.js';

export const fixtures = join(fixturesRoot, 'ts-js');

export const eslintFor = (options: StandardsOptions = {}, ...extra: Linter.Config[]): ESLint =>
  fixtureEslint('ts-js', tsconfigRootDir => tsJsStandards({ tsconfigRootDir, ...options }, ...extra));
