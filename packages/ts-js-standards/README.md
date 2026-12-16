# @rorix/ts-js-standards

ESLint, TypeScript and formatting standards for TypeScript and JavaScript projects, built on the official ESLint and typescript-eslint presets. No Prettier.

It's the base layer of the [Rorix coding standards](../../README.md); every framework package extends it.

## Quick start

```sh
npx @rorix/standards init
```

Or by hand:

```sh
pnpm add -D @rorix/ts-js-standards eslint @eslint/js typescript typescript-eslint @stylistic/eslint-plugin @eslint/markdown eslint-plugin-yml @eslint-community/eslint-plugin-eslint-comments
```

```js
// eslint.config.mjs
import { tsJsStandards } from '@rorix/ts-js-standards';

export default tsJsStandards();
```

```json
// tsconfig.json
{
  "extends": "@rorix/ts-js-standards/tsconfig",
  "include": ["src"]
}
```

Copy `node_modules/@rorix/ts-js-standards/editorconfig` to `.editorconfig`, and `vscode/settings.json` + `vscode/extensions.json` into `.vscode/` (the CLI does this for you and keeps your own keys).

## What's included

| Area | Default |
|---|---|
| JavaScript | `@eslint/js` `recommended` |
| TypeScript | typescript-eslint `recommendedTypeChecked` + `stylisticTypeChecked` (`strictTypeChecked` with `strict: true`; non-type-checked variants with `typeChecked: false`) |
| Type info | `parserOptions.projectService: true`; plain `.js/.mjs/.cjs` files are linted without type info |
| Disable comments | `@eslint-community/eslint-comments` `recommended` + `require-description` (every `eslint-disable` needs `-- reason`) |
| Security | `no-eval`, `no-new-func`, `no-implied-eval` (protected: `standards check` warns if you turn them off) |
| Formatting | ESLint Stylistic `customize()`: 2 spaces, single quotes, semicolons |
| Markdown | `@eslint/markdown` `recommended` (GFM) + `no-duplicate-headings` |
| YAML | `eslint-plugin-yml` `standard` (formatting included, same quotes and indent as code) + `.yml` extension |
| Ignored | `**/dist/**`, `**/coverage/**`, `**/CHANGELOG.md`, `**/pnpm-lock.yaml` |
| tsconfig | `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `verbatimModuleSyntax`, `moduleResolution: bundler` |

## Options

| Option | Default | What it does |
|---|---|---|
| `typeChecked` | `true` | Type-aware rules via the TypeScript project service |
| `strict` | `false` | typescript-eslint strict presets |
| `ignores` | `[]` | Added to the default ignores |
| `rules` | `{}` | Project-wide overrides; `markdown/*` and `yml/*` rules go to those files automatically |
| `stylistic` | `true` | `false`, or `{ indent, quotes, semi }` |
| `markdown` | `true` | `false`, or `{ lintCodeBlocks, rules }` |
| `yaml` | `true` | `false`, or `{ rules }` |
| `tsconfigRootDir` | `process.cwd()` | Root for the project service |

## Overriding defaults

Later wins: official presets → our rules → `options.rules` → extra blocks.

```js
export default tsJsStandards(
  {
    stylistic: { indent: 4, semi: false },
    ignores: ['charts/**/templates/**'],
    rules: { '@typescript-eslint/no-explicit-any': 'warn', 'markdown/no-html': ['error', { allowed: ['img', 'p'] }] },
  },
  { files: ['scripts/**'], rules: { 'no-console': 'off' } },
);
```

One-off exceptions need a reason:

```ts
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- third-party SDK has no types
```

## FAQ

### How do I use ESLint without Prettier?

Use ESLint Stylistic for formatting and enable `source.fixAll.eslint` on save. This package ships both the rules and the VS Code settings.

### Why do I get "file not found in project" errors?

With `typeChecked: true`, every `.ts` file must be in a `tsconfig.json`. Add it to `include`, or set `typeChecked: false`.

### Are HTML, CSS and JSON formatted?

Only in VS Code, by its built-in formatters. They aren't checked in CI. EditorConfig keeps whitespace consistent in other editors.

## License

[MIT](./LICENSE) © Rorix
