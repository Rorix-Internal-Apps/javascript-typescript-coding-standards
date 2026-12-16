import type { Linter } from 'eslint';

export interface StylisticOptions {
  /** Default 2. */
  indent?: number | 'tab';
  /** Default 'single'. */
  quotes?: 'single' | 'double';
  /** Default true. */
  semi?: boolean;
}

export interface MarkdownOptions {
  /** Lint fenced code blocks inside Markdown files. Default false. */
  lintCodeBlocks?: boolean;
  rules?: Linter.RulesRecord;
}

export interface YamlOptions {
  rules?: Linter.RulesRecord;
}

/** Options accepted by every `@rorix/*-standards` factory. */
export interface StandardsOptions {
  /** Type-aware linting via the TypeScript project service. Default true. */
  typeChecked?: boolean;
  /** Use typescript-eslint's strict presets instead of the recommended ones. Default false. */
  strict?: boolean;
  /** Accessibility rules, where the framework has them. Default true. */
  a11y?: boolean;
  /** Extra global ignores, added to the defaults. */
  ignores?: string[];
  /** Project-wide rule overrides. Win over every preset. */
  rules?: Linter.RulesRecord;
  /** Markdown linting. Default true. */
  markdown?: boolean | MarkdownOptions;
  /** YAML linting and formatting. Default true. */
  yaml?: boolean | YamlOptions;
  /** Root for the TypeScript project service. Default process.cwd(). */
  tsconfigRootDir?: string;
  /** Formatting rules via ESLint Stylistic. Default true. */
  stylistic?: boolean | StylisticOptions;
}

/** Options after defaults are applied. Framework layers read these. */
export interface ResolvedOptions {
  typeChecked: boolean;
  strict: boolean;
  a11y: boolean;
  ignores: string[];
  rules: Linter.RulesRecord;
  markdown: false | MarkdownOptions;
  yaml: false | YamlOptions;
  tsconfigRootDir: string;
  stylistic: false | Required<StylisticOptions>;
  /** Globs of files that hold JS/TS code. Framework layers append (e.g. `**\/*.vue`). */
  files: string[];
  /** Turn on Stylistic's JSX rules. Set by the react/next/astro layers. */
  jsx: boolean;
}

export const CODE_FILES = ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'];
export const JS_FILES = ['**/*.{js,mjs,cjs,jsx}'];
export const DEFAULT_IGNORES = ['**/dist/**', '**/coverage/**', '**/CHANGELOG.md', '**/pnpm-lock.yaml'];

const on = <T extends object>(value: boolean | T | undefined): false | T =>
  value === false ? false : value === true || value === undefined ? ({} as T) : value;

export function resolveOptions(options: StandardsOptions = {}): ResolvedOptions {
  const stylistic = on(options.stylistic);
  return {
    typeChecked: options.typeChecked ?? true,
    strict: options.strict ?? false,
    a11y: options.a11y ?? true,
    ignores: [...DEFAULT_IGNORES, ...(options.ignores ?? [])],
    rules: options.rules ?? {},
    markdown: on(options.markdown),
    yaml: on(options.yaml),
    tsconfigRootDir: options.tsconfigRootDir ?? process.cwd(),
    stylistic: stylistic && { indent: 2, quotes: 'single', semi: true, ...stylistic },
    files: CODE_FILES,
    jsx: false,
  };
}
