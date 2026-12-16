import markdown from '@eslint/markdown';
import type { Linter } from 'eslint';
import yml from 'eslint-plugin-yml';
import tseslint from 'typescript-eslint';
import type { ResolvedOptions } from './options.js';

const MD_FILES = ['**/*.md'];
const YAML_FILES = ['**/*.{yml,yaml}'];

export function markdownConfig(o: ResolvedOptions): Linter.Config[] {
  if (!o.markdown) return [];
  return [
    ...markdown.configs.recommended.map(c => ({ ...c, language: 'markdown/gfm' })),
    {
      name: '@rorix/ts-js/markdown',
      files: MD_FILES,
      rules: { 'markdown/no-duplicate-headings': 'error', ...o.markdown.rules },
    },
    ...(o.markdown.lintCodeBlocks
      ? [
          ...markdown.configs.processor,
          // Code blocks are virtual files outside any tsconfig.
          { ...tseslint.configs.disableTypeChecked, name: '@rorix/ts-js/markdown/code-blocks', files: ['**/*.md/**'] },
        ]
      : []),
  ] as Linter.Config[];
}

export function yamlConfig(o: ResolvedOptions): Linter.Config[] {
  if (!o.yaml) return [];
  // 'standard' = recommended + YAML formatting rules; without Stylistic we only keep 'recommended'.
  const preset = o.stylistic ? yml.configs.standard : yml.configs.recommended;
  return [
    // Upstream items have no names, and one sets rules without `files`; plugin-only items stay global.
    ...preset.map((c, i) => ({
      name: `yml/${o.stylistic ? 'standard' : 'recommended'}/${String(i)}`,
      ...('rules' in c && { files: YAML_FILES }),
      ...c,
    })),
    {
      name: '@rorix/ts-js/yaml',
      files: YAML_FILES,
      rules: {
        'yml/file-extension': ['error', { extension: 'yml' }],
        // Same quote style and indent as the code (YAML forbids tab indentation).
        ...(o.stylistic && {
          'yml/quotes': ['error', { prefer: o.stylistic.quotes, avoidEscape: true }],
          ...(typeof o.stylistic.indent === 'number' && { 'yml/indent': ['error', o.stylistic.indent] }),
        }),
        ...o.yaml.rules,
      },
    },
    // GitHub Actions uses empty values such as `on: { pull_request: }`.
    { name: '@rorix/ts-js/yaml/github-workflows', files: ['**/.github/workflows/*.{yml,yaml}'], rules: { 'yml/no-empty-mapping-value': 'off' } },
    // pnpm only reads this exact file name.
    { name: '@rorix/ts-js/yaml/pnpm-workspace', files: ['**/pnpm-workspace.yaml'], rules: { 'yml/file-extension': 'off' } },
  ] as Linter.Config[];
}
