# TypeScript / JavaScript standards: `@rorix/standards/ts-js`

> Reference for the TypeScript / JavaScript config in [`@rorix/standards`](https://www.npmjs.com/package/@rorix/standards). This folder is its source; it isn't published on its own. Install `@rorix/standards` (`npx @rorix/standards init`).

ESLint, TypeScript and formatting standards for TypeScript and JavaScript projects, built on the official ESLint and typescript-eslint presets. No Prettier.

It's the base layer of the [Rorix coding standards](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/README.md); every other technology config extends it.

## Quick start

```sh
npx @rorix/standards init
```

`init` installs everything below and writes the files for you. To do it by hand, see [Set up without the CLI](#set-up-without-the-cli).

## What's included

| Area | Default |
|---|---|
| JavaScript | `@eslint/js` `recommended` |
| TypeScript | typescript-eslint `recommendedTypeChecked` + `stylisticTypeChecked` (`strictTypeChecked` with `strict: true`; non-type-checked variants with `typeChecked: false`) |
| Type info | `parserOptions.projectService: true`; plain `.js/.mjs/.cjs` files are linted without type info |
| Disable comments | `@eslint-community/eslint-comments` `recommended` + `require-description` (every `eslint-disable` needs `-- reason`) |
| Security | `no-eval`, `no-new-func`, `no-implied-eval` (protected: `npx @rorix/standards check` warns if you turn them off) |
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

## Set up without the CLI

Installing the package alone doesn't apply anything: ESLint, TypeScript and VS Code only read configuration from files in your project.

1. Install `@rorix/standards` **and its technology's tools as your own dev dependencies** (every plugin is an optional dependency, so nothing else installs them):

   ```sh
   pnpm add -D @rorix/standards eslint @eslint/js typescript typescript-eslint @stylistic/eslint-plugin @eslint/markdown eslint-plugin-yml @eslint-community/eslint-plugin-eslint-comments
   ```

   Other technologies need their own tools too, listed under `standards.tools` in `@rorix/standards`'s `package.json`, e.g. `eslint-plugin-n @tsconfig/node24 @types/node` for node and nest.

2. Create `eslint.config.mjs`:

   ```js
   import { tsJsStandards } from '@rorix/standards/ts-js';

   export default tsJsStandards();
   ```

3. Extend the tsconfig preset (`"extends": "@rorix/standards/ts-js/tsconfig"`); type-aware rules need every `.ts` file in a tsconfig.
4. Copy `node_modules/@rorix/standards/ts-js/editorconfig` to `.editorconfig`, and its `vscode/settings.json` and `vscode/extensions.json` into `.vscode/`.
5. Add scripts: `"lint": "eslint ."`, `"lint:fix": "eslint . --fix"`, `"typecheck": "tsc --noEmit"`.

## FAQ

### How do I use ESLint without Prettier?

Use `@rorix/standards/ts-js`, which formats code with ESLint Stylistic instead of Prettier, and enable `source.fixAll.eslint` on save. `@rorix/standards` ships both the rules and the VS Code settings.

### Why do I get "file not found in project" errors?

With `typeChecked: true`, every `.ts` file must be in a `tsconfig.json`. Add it to `include`, or set `typeChecked: false`.

### Are HTML, CSS and JSON formatted?

Only in VS Code, by its built-in formatters. They aren't checked in CI. EditorConfig keeps whitespace consistent in other editors.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
