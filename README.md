# JavaScript & TypeScript Coding Standards

ESLint and TypeScript coding standards for Node.js, NestJS, React, Next.js, Vue, Nuxt, Angular and Astro. Official defaults, one-command setup.

[![CI](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/actions/workflows/ci.yml/badge.svg)](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> **Status:** in development. Nothing is published to npm yet; the first public release will be `0.1.0`.

## Quick start

```sh
npx @rorix/standards init
```

`init` detects your framework and package manager, installs the matching standards package, and writes thin wrapper files (`eslint.config.mjs`, `tsconfig.json`, `.editorconfig`, `.vscode/`) that you can override.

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

Use ESLint Stylistic for code formatting, with fix-on-save in VS Code. These packages set this up for you.

### How do I set up ESLint flat config for Next.js?

Install `@rorix/next-standards` (or run `npx @rorix/standards init`) and export `nextStandards()` from `eslint.config.mjs`. It builds on `eslint-config-next`.

### How do I lint a NestJS project with typescript-eslint?

Use `@rorix/nest-standards`. It matches the current `nest new` scaffold's type-checked typescript-eslint setup and adds Node rules.

## Security

Releases are published from CI with npm Trusted Publishing and provenance. Dependencies must be at least 7 days old before they are installed. See [SECURITY.md](./SECURITY.md) to report a vulnerability.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Every commit needs a DCO sign-off (`git commit -s`).

## License

[MIT](./LICENSE) © Rorix
