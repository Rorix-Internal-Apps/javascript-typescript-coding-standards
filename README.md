# JavaScript & TypeScript Coding Standards

ESLint, TypeScript and formatting standards for TypeScript/JavaScript, Node.js, NestJS, React, Next.js, Vue, Nuxt, Angular and Astro, in **one package**: [`@rorix/standards`](https://www.npmjs.com/package/@rorix/standards). Official defaults, one-command setup, no Prettier.

[![npm](https://img.shields.io/npm/v/@rorix/standards.svg)](https://www.npmjs.com/package/@rorix/standards)
[![CI](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/actions/workflows/ci.yml/badge.svg)](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

## Quick start

### Before you start

- **Node.js 22.13 or newer** (check with `node --version`). On an older version the command stops and tells you to update.
- Run it in your **project's folder**, where `package.json` is. In a monorepo, run it in the root: it sets up each package.
- **Commit or stash your work first**, so you can review everything `init` changes with `git diff`.
- The first time, `npx` asks `Ok to proceed? (y)`: press **y**.

Then, in your project folder:

```sh
npx @rorix/standards init
```

`init` asks which technology the project uses:

```text
? Which technology does this project use? Only its ESLint plugins and tools are installed. (Use arrow keys)
  TypeScript / JavaScript
  Node.js
  NestJS
❯ React
  Next.js
  Vue
  Nuxt
  Angular
  Astro
```

Move with ↑/↓ and press Enter.

It installs `@rorix/standards` plus **only the ESLint plugins and tools that technology needs** (React gets the React plugins, Angular gets angular-eslint, and so on), and writes small files you can override: `eslint.config.mjs`, `tsconfig.json`, `.editorconfig`, `.vscode/`. If the project already has its own ESLint config (Vite, Next.js and NestJS projects do), `init` shows how it would change and asks before replacing it; if you say no, it shows how to add the standards to your own config instead ([Your own settings](apps/cli/README.md#your-own-settings)). Nothing is guessed from your `package.json`. In CI, pass the technology instead: `npx @rorix/standards init --framework react`.

Then:

```sh
npx @rorix/standards check   # ESLint (formatting included) + the type-checker
npx @rorix/standards fix     # apply the safe auto-fixes
```

## What you get

`eslint.config.mjs` imports the config for the technology you picked:

```js
import { reactStandards } from '@rorix/standards/react';

export default reactStandards();
```

| Technology | Config | Built on |
|---|---|---|
| TypeScript / JavaScript | `@rorix/standards/ts-js` | `@eslint/js` + typescript-eslint `recommendedTypeChecked` + `stylisticTypeChecked` (`strictTypeChecked` with `strict: true`) |
| Node.js | `@rorix/standards/node` | ts-js + `eslint-plugin-n`, `@tsconfig/node24` |
| NestJS | `@rorix/standards/nest` | node + the `nest new` scaffold's choices |
| React | `@rorix/standards/react` | ts-js + `eslint-plugin-react`, `react-hooks` (React Compiler rules), `jsx-a11y` |
| Next.js | `@rorix/standards/next` | react + `eslint-config-next` (core web vitals) |
| Vue | `@rorix/standards/vue` | ts-js + `eslint-plugin-vue`, `@vue/eslint-config-typescript`, `@vue/tsconfig` |
| Nuxt | `@rorix/standards/nuxt` | vue + `@nuxt/eslint` |
| Angular | `@rorix/standards/angular` | ts-js + `angular-eslint` (TypeScript and templates), Angular strict mode |
| Astro | `@rorix/standards/astro` | ts-js + `eslint-plugin-astro`, `astro/tsconfigs`; optional React/Vue islands |

Every technology also gets:

- **Formatting without Prettier**: ESLint Stylistic (2 spaces, single quotes, semicolons), EditorConfig, and VS Code's built-in formatters for HTML, CSS and JSON.
- **Markdown and YAML linting**: `@eslint/markdown` and `eslint-plugin-yml`.
- **A `tsconfig` preset**: `"extends": "@rorix/standards/react/tsconfig"` (Nuxt generates its own).
- **VS Code settings**: format and fix on save, recommended extensions.

The rules for each technology are listed in its reference: [ts-js](./packages/ts-js-standards/README.md), [node](./packages/node-standards/README.md), [nest](./packages/nest-standards/README.md), [react](./packages/react-standards/README.md), [next](./packages/next-standards/README.md), [vue](./packages/vue-standards/README.md), [nuxt](./packages/nuxt-standards/README.md), [angular](./packages/angular-standards/README.md), [astro](./packages/astro-standards/README.md).

## CLI commands

| Command | What it does | Example |
|---|---|---|
| `npx @rorix/standards init` | Asks for the technology, installs `@rorix/standards` and that technology's tools, writes `eslint.config.mjs`, `tsconfig.json`, `.editorconfig`, `.vscode/`, install hardening and the `lint` / `lint:fix` / `typecheck` scripts. Never overwrites a file without `--force`. `--fix` also applies the formatting to your code. | `npx @rorix/standards init` |
| `npx @rorix/standards check` | Runs ESLint (formatting included, baseline applied) and the type-checker. Exits 1 on errors. More than 50 problems are grouped by rule and file; `--all` lists each one. `--report-overrides`, `--strict-protected`, `--format json`. | `npx @rorix/standards check --report-overrides` |
| `npx @rorix/standards fix` | Applies every safe auto-fix (formatting included), then lists the problems it can't fix automatically, why you have to fix them yourself, and a hint and link per rule. `--dry-run` shows a diff. | `npx @rorix/standards fix --dry-run` |
| `npx @rorix/standards baseline` | Adopts the standards in an existing project: fixes what it can and records the remaining errors in `eslint-suppressions.json`, so only new code must comply. | `npx @rorix/standards baseline` |
| `npx @rorix/standards explain <rule>` | Shows a rule's final setting, the default and the config blocks that set it. | `npx @rorix/standards explain no-console` |
| `npx @rorix/standards doctor` | Checks the setup: Node version, package and tool versions, wrapper files, VS Code settings, install hardening, a leftover Prettier config. | `npx @rorix/standards doctor` |
| `npx @rorix/standards help [command]` | Shows all commands, or one command's options and examples. | `npx @rorix/standards help init` |

Every option is in the [`@rorix/standards` README](./apps/cli/README.md). In a monorepo, run the commands at the root: `init` asks once per workspace package, and the other commands run per package.

## Overriding defaults

Every default can be changed in your project. Later items win:

```js
// eslint.config.mjs
import { nestStandards } from '@rorix/standards/nest';

export default nestStandards(
  { rules: { '@typescript-eslint/no-explicit-any': 'warn' } },
  { files: ['scripts/**/*.ts'], rules: { 'n/no-process-exit': 'off' } },
);
```

## FAQ

### How do I use ESLint without Prettier?

Run `npx @rorix/standards init`: it sets up ESLint Stylistic for code formatting and fix-on-save in VS Code, so Prettier isn't needed.

### Why one package instead of one per framework?

You install and update a single package, `@rorix/standards`, and it never downloads plugins your project doesn't use: every framework plugin is an optional dependency, and `init` installs only the ones for the technology you pick.

### How do I set up ESLint flat config for Next.js?

Run `npx @rorix/standards init --framework next`. It installs `@rorix/standards` and `eslint-config-next`, and writes an `eslint.config.mjs` that exports `nextStandards()` from `@rorix/standards/next`.

### How is this different from Airbnb, Standard or @antfu/eslint-config?

The rules start from each framework's official ESLint preset and typescript-eslint's type-checked rules instead of a personal or company style guide, and the CLI installs, checks and baselines them for you.

### How do I add ESLint to an existing project without fixing every error first?

Run `npx @rorix/standards init`, then `npx @rorix/standards baseline`. It applies the safe auto-fixes and records the remaining ESLint errors, so only new code has to follow the lint rules. Type errors still need fixing.

## Repository layout

| Folder | What it is |
|---|---|
| `apps/cli` | `@rorix/standards`, the published package: the CLI plus every technology's config, copied in at build time |
| `packages/<technology>-standards` | The source and tests of each technology's config. **Internal**: not published, bundled into `@rorix/standards` |
| `tests/fixtures` | Sample projects with valid and invalid code per technology |

## Security

Releases are published from CI with npm Trusted Publishing and provenance. Dependencies must be at least 7 days old before they are installed. See [SECURITY.md](./SECURITY.md) to report a vulnerability.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Every commit needs a DCO sign-off (`git commit -s`).

## License

[MIT](./LICENSE) © Rorix
