# JavaScript & TypeScript Coding Standards

ESLint and TypeScript coding standards for Node.js, NestJS, React, Next.js, Vue, Nuxt, Angular and Astro. Official defaults, one-command setup.

[![CI](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/actions/workflows/ci.yml/badge.svg)](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> **Status:** in development. Nothing is published to npm yet; the first public release will be `0.1.0`.

## Quick start

```sh
npx @rorix/standards init
```

`init` detects your framework and package manager, installs the matching standards package and its tools, and writes thin wrapper files (`eslint.config.mjs`, `tsconfig.json`, `.editorconfig`, `.vscode/`) that you can override.

## CLI commands

| Command | What it does | Example |
|---|---|---|
| `standards init` | Sets the project up (`--fix` also applies the formatting to your code): detects the framework and package manager, writes install hardening, installs the standards package and its peer tools, writes `eslint.config.mjs`, `tsconfig.json`, `.editorconfig`, merges `.vscode/settings.json` + `extensions.json`, adds `lint` / `lint:fix` / `typecheck` scripts. Never overwrites a file without `--force`. | `npx @rorix/standards init --yes` |
| `standards check` | Runs ESLint (formatting included, baseline applied) and the type-checker. Exits 1 on errors. `--report-overrides`, `--strict-protected`, `--format json`. | `standards check --report-overrides` |
| `standards fix` | Applies every safe auto-fix (formatting included), then lists what still needs a developer, with a hint per rule. `--dry-run` shows a diff; `--rule` and `--type layout` narrow it down. | `standards fix --dry-run` |
| `standards baseline` | Adopts the standards in an existing project: fixes what it can, records the remaining errors in `eslint-suppressions.json` so CI passes while new code must comply. `--status`, `--prune`. | `standards baseline` |
| `standards explain <rule>` | Shows a rule's final setting, the package default and the config blocks that set it. | `standards explain no-console` |
| `standards doctor` | Checks the setup: Node version, package and peer versions, wrapper files, VS Code settings, install hardening, leftover Prettier or non-ESLint `lint` script. | `standards doctor` |
| `standards help [command]` | Shows all commands, or one command's options and examples. Same as `--help`. | `standards help init` |
| `standards --version` | Prints the CLI version. | `standards -V` |

Every option is listed in the [CLI README](./apps/cli/README.md). In a monorepo, run the commands at the root: they run per workspace package.

## Installing a package directly (without the CLI)

A config package can't apply itself: ESLint, TypeScript and your editor only read configuration from files **in your project**. Installing `@rorix/<framework>-standards` alone gives you the tools, not the setup:

| | `npm install -D @rorix/nest-standards` | `npx @rorix/standards init` |
|---|---|---|
| ESLint, typescript-eslint and the other peer tools | Installed automatically by npm. pnpm installs them too, but not at the top of `node_modules`, so the VS Code ESLint extension can't find them | Installed as your own dev dependencies, with every package manager |
| `eslint.config.mjs` | You create it (2 lines); without it ESLint stops with "couldn't find config" | Written |
| `tsconfig.json` `extends` | You add it; without a tsconfig, type-aware rules can't run | Added (your options still win) |
| `.vscode/settings.json`, `extensions.json` | You copy them from the package | Merged with yours |
| `.editorconfig` | You copy it | Written |
| Install hardening, `lint` scripts | Not set up | Written / added |

We don't use an install script to write these files: pnpm and Bun block install scripts by default, many teams install with `--ignore-scripts`, and a package that edits your project on install is exactly what supply-chain scanners flag. Manual steps: see [Set up without the CLI](./packages/ts-js-standards/README.md#set-up-without-the-cli).

## Packages

| Package | Framework | Extends |
|---|---|---|
| `@rorix/ts-js-standards` | TypeScript / JavaScript (base) | – |
| `@rorix/node-standards` | Node.js | ts-js |
| `@rorix/nest-standards` | NestJS | node |
| `@rorix/react-standards` | React | ts-js |
| `@rorix/next-standards` | Next.js | react |
| `@rorix/vue-standards` | Vue | ts-js |
| `@rorix/nuxt-standards` | Nuxt | vue |
| `@rorix/angular-standards` | Angular | ts-js |
| `@rorix/astro-standards` | Astro | ts-js |
| `@rorix/standards` | CLI: `init`, `check`, `fix`, `baseline`, `doctor`, `explain` | – |

## What's included

Each package ships configuration only, built on each framework's official recommended setup:

- **ESLint flat config**: `@eslint/js` recommended, typescript-eslint `strictTypeChecked` + `stylisticTypeChecked`, plus the official framework preset (`eslint-plugin-n`, `eslint-plugin-react` / `react-hooks` / `jsx-a11y`, `eslint-config-next`, `eslint-plugin-vue`, `@nuxt/eslint`, `angular-eslint`, `eslint-plugin-astro`).
- **Formatting without Prettier**: ESLint Stylistic, EditorConfig, and VS Code's built-in formatters for HTML, CSS and JSON.
- **Markdown and YAML linting**: `@eslint/markdown` and `eslint-plugin-yml`.
- **`tsconfig` presets** and **VS Code workspace settings**.

## Overriding defaults

Every default can be changed in your project. Later items win:

```js
// eslint.config.mjs
import { nestStandards } from '@rorix/nest-standards'

export default nestStandards(
  { rules: { '@typescript-eslint/no-explicit-any': 'warn' } },
  { files: ['scripts/**/*.ts'], rules: { 'n/no-process-exit': 'off' } },
)
```

## FAQ

### How do I use ESLint without Prettier?

Use ESLint Stylistic for code formatting and fix-on-save in VS Code; every `@rorix/*-standards` package sets this up, so Prettier isn't needed.

### How do I set up ESLint flat config for Next.js?

Install `@rorix/next-standards` (or run `npx @rorix/standards init`) and export `nextStandards()` from `eslint.config.mjs`. It builds on `eslint-config-next`.

### How do I lint a NestJS project with typescript-eslint?

Use `@rorix/nest-standards`, which matches the current `nest new` scaffold's type-checked typescript-eslint setup and adds Node rules.

### How is this different from Airbnb, Standard or @antfu/eslint-config?

These packages start from each framework's official ESLint preset and typescript-eslint's type-checked rules instead of a personal or company style guide. Each framework is a separate, small package (`@rorix/next-standards`, `@rorix/vue-standards`, …) that only adds what its framework needs, and the `@rorix/standards` CLI installs, checks and baselines them.

### Can I use these as a Prettier alternative?

Yes. ESLint Stylistic formats JavaScript, TypeScript, JSX, Vue and Astro code, and `eslint --fix` (or fix-on-save in VS Code) applies it, so one tool both lints and formats.

### How do I add ESLint to an existing project without fixing every error first?

Run `npx @rorix/standards init`, then `npx @rorix/standards baseline`. It applies the safe auto-fixes and records the remaining ESLint errors, so only new code has to follow the lint rules. Type errors still need fixing.

## Security

Releases are published from CI with npm Trusted Publishing and provenance. Dependencies must be at least 7 days old before they are installed. See [SECURITY.md](./SECURITY.md) to report a vulnerability.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Every commit needs a DCO sign-off (`git commit -s`).

## License

[MIT](./LICENSE) © Rorix
