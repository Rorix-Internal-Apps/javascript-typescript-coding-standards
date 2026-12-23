# @rorix/standards

## 0.3.0

### Minor Changes

- Commands show their progress: each step is numbered with a percentage (`[2/4 · 50%]`), and in a terminal a spinner and a ticking timer run while it works (installing, ESLint, the type check, recording a baseline), then ✔ or ✖ and how long it took. `init` shows the package manager's output only when an install fails. Progress goes to stderr, so `check --format json` output stays clean; in CI logs each step is one line when it starts and one when it ends.
- Errors are shown in red and warnings in yellow, with their `Fix:` in bold. Colors are left out when the output isn't a terminal (CI logs, pipes) or `NO_COLOR` is set.
- The technology menu is a list you move through with ↑/↓ and pick with Enter, instead of typing a number.
- The `eslint.config.mjs` that `init` writes has a `rules: {}` section for your own settings, which win over the standards. When `init` offers to replace your own ESLint config, it says what you keep either way, and if you answer no it shows how to add the standards to your config (`export default reactStandards({}, ...yourCurrentConfig)`) instead of only pointing at `--force`.
- Easier first run: `init` offers to replace a project's own ESLint config (Vite, Next.js, NestJS) on the spot, showing the change first, instead of asking you to run it again with `--force`; it ends with numbered next steps (VS Code extensions, `check`, `fix`, commit); and on a Node.js older than 22.13 every command says so and how to update, instead of failing with an import error. The READMEs gained a "Before you start" list.
- `fix` explains the problems it leaves: instead of "(needs a developer)", it says why they can't be fixed automatically, lists them by rule with a link each, and says what to do next (VS Code, one rule at a time, or `baseline`).
- `check` groups more than 50 problems by rule and lists the 10 files with the most, followed by next steps, instead of printing thousands of lines. `check --all` lists every problem, e.g. into a file: `npx @rorix/standards check --all > eslint-report.txt`.

## 0.2.1

### Patch Changes

- Every warning and error now says what is wrong in plain words, followed by `Fix:` and what to do. Errors from ESLint itself (a missing package, an ESLint that is too old) are explained the same way.
- Docs, help and messages always show commands as `npx @rorix/standards <command>`, and the `init` help examples describe the technology menu.
- Require ESLint 10.1.0 or later. Earlier 10.x releases lack the bulk-suppressions API that `check`, `fix` and `baseline` use, so they failed with "Unknown options: applySuppressions". `init` now upgrades an older ESLint 10, and `doctor` reports it.
- `init` checks the chosen technology against `package.json`: picking, say, Next.js in a project without `next` asks you to confirm and shows the list again on "no". With `--framework` or `--yes` it warns under **Action needed** instead. It never picks the technology for you.

## 0.2.0

### Minor Changes

- [#4](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/pull/4) [`39f668c`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/39f668cb2fdf8445a6c37b6d8fbad11b1649872a) Thanks [@ParthRorix](https://github.com/ParthRorix)! - One package for everything. `@rorix/standards` now contains every framework's config: import it from `@rorix/standards/<framework>` (for example `import { reactStandards } from '@rorix/standards/react'`) and extend `@rorix/standards/<framework>/tsconfig`. The separate `@rorix/<framework>-standards` packages are no longer published.
  
  `standards init` asks which technology the project uses (TypeScript / JavaScript, Node.js, NestJS, React, Next.js, Vue, Nuxt, Angular or Astro, plus React/Vue islands for Astro) and installs only that technology's ESLint plugins and tools. Nothing is guessed from `package.json`; in CI, pass `--framework` (and `--island`). The other commands read the technology from your `eslint.config.*`.
  
  To move a project from `0.1.0`: run `npx @rorix/standards init --force`, then remove the old `@rorix/<framework>-standards` dev dependency.

## 0.1.0

### Minor Changes

- [`9d6cbcc`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/9d6cbcc5c07303a5a0b8c92bd0cbabe2df9f54cd) Thanks [@ParthRorix](https://github.com/ParthRorix)! - Add `@rorix/angular-standards` (angular-eslint for TypeScript, external and inline templates; Angular strict mode tsconfig). CLI: Angular setup with `ngc` type-checking, and the `typecheck` script now runs the same command as `standards check` (e.g. `tsc -b` for Vite, `vue-tsc --build` for create-vue).

- [`2a17996`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/2a17996721d1221277856d9348079b585aa75a8d) Thanks [@ParthRorix](https://github.com/ParthRorix)! - Add `@rorix/astro-standards` (eslint-plugin-astro, React and Vue islands, astro/tsconfigs strict and strictest). ts-js: new `withoutTypes` and `typescriptParser` exports. CLI: Astro setup with island detection and `astro check`; every framework now has its own package.

- [`a523d67`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/a523d6704fcddc9be65238a267cb8776f6bff05e) Thanks [@ParthRorix](https://github.com/ParthRorix)! - CLI completion: `explain`, `baseline` (create, `--rule`, `--prune`, `--status`; count shown in `check`), `fix --dry-run/--rule/--type [paths]` with hints for what is left, `check --format json`, monorepo support (per workspace package), and `doctor` checks for the type-check tool and a committed baseline. `init` ends with an "Action needed" block that repeats every warning from the run.

- [`465eeaf`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/465eeaf74e5562342f8eaf57716b416d681fc301) Thanks [@ParthRorix](https://github.com/ParthRorix)! - `standards help` and `<command> --help` now show examples and a link to the docs; `standards --version` (`-V`) prints the version.

- [`03e6d56`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/03e6d564f2d7ff97038607667c5a353b2798fe7d) Thanks [@dan74796](https://github.com/dan74796)! - First release of the `standards` CLI: `init`, `check` (with `--report-overrides` and `--strict-protected`), `fix` and `doctor`, for TypeScript/JavaScript projects.

- [`465eeaf`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/465eeaf74e5562342f8eaf57716b416d681fc301) Thanks [@ParthRorix](https://github.com/ParthRorix)! - Add `@rorix/node-standards` and `@rorix/nest-standards`. The CLI now sets up Node and NestJS projects and installs the peer tools of every layer. ts-js: type-aware rules are turned off for plain JS files after all layers.

- [`09d2199`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/09d2199904c7eaed39e3cc4c5063347485bf131a) Thanks [@ParthRorix](https://github.com/ParthRorix)! - Add `@rorix/react-standards` and `@rorix/next-standards`. The CLI now sets up React (including Vite's solution-style tsconfig) and Next.js projects, adds `init --fix`, and installs a supported TypeScript when the project's is newer than typescript-eslint supports.

- [`8e42dff`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/8e42dffb393fd5dab74475a07256e4f13ce1ba89) Thanks [@ParthRorix](https://github.com/ParthRorix)! - Add `@rorix/vue-standards` and `@rorix/nuxt-standards` (with `withNuxtStandards`, which falls back to `createConfigForNuxt` when `.nuxt` isn't prepared). ts-js: new `withoutPlugins` helper. CLI: Vue and Nuxt setup, vue-tsc and nuxi typecheck, `--force` replaces an ESLint config in place, and an existing tsconfig is never replaced.
