# @rorix/standards

ESLint, TypeScript and formatting standards for TypeScript/JavaScript, Node.js, NestJS, React, Next.js, Vue, Nuxt, Angular and Astro, in one package, with a CLI that sets your project up and installs only the plugins your technology needs. No Prettier.

## Quick start

### Before you start

- **Node.js 22.13 or newer** (check with `node --version`). On an older version the command stops and tells you to update.
- Run it in your **project's folder**, where `package.json` is. In a monorepo, run it in the root: it sets up each package.
- **Commit or stash your work first**, so you can review everything `init` changes with `git diff`.
- The first time, `npx` asks `Ok to proceed? (y)`: press **y**.

```sh
npx @rorix/standards init    # asks which technology the project uses
npx @rorix/standards check
```

`init` ends with numbered next steps: install the recommended VS Code extensions, run `check` and `fix`, and commit.

`init` asks for the technology (TypeScript / JavaScript, Node.js, NestJS, React, Next.js, Vue, Nuxt, Angular or Astro), installs `@rorix/standards` plus that technology's ESLint plugins and tools, and writes an `eslint.config.mjs` that uses its config:

```js
import { reactStandards } from '@rorix/standards/react';

export default reactStandards();
```

## Configs

| Technology | ESLint config | tsconfig preset |
|---|---|---|
| TypeScript / JavaScript | `import { tsJsStandards } from '@rorix/standards/ts-js'` | `@rorix/standards/ts-js/tsconfig` |
| Node.js | `import { nodeStandards } from '@rorix/standards/node'` | `@rorix/standards/node/tsconfig` |
| NestJS | `import { nestStandards } from '@rorix/standards/nest'` | `@rorix/standards/nest/tsconfig` |
| React | `import { reactStandards } from '@rorix/standards/react'` | `@rorix/standards/react/tsconfig` |
| Next.js | `import { nextStandards } from '@rorix/standards/next'` | `@rorix/standards/next/tsconfig` |
| Vue | `import { vueStandards } from '@rorix/standards/vue'` | `@rorix/standards/vue/tsconfig` |
| Nuxt | `import { withNuxtStandards } from '@rorix/standards/nuxt'` | Nuxt generates its own |
| Angular | `import { angularStandards } from '@rorix/standards/angular'` | `@rorix/standards/angular/tsconfig` |
| Astro | `import { astroStandards } from '@rorix/standards/astro'` | `@rorix/standards/astro/tsconfig` (or `.../tsconfig/strictest`) |

Each config's rules and options: [ts-js](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md), [node](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/node-standards/README.md), [nest](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/nest-standards/README.md), [react](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/react-standards/README.md), [next](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/next-standards/README.md), [vue](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/vue-standards/README.md), [nuxt](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/nuxt-standards/README.md), [angular](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/angular-standards/README.md), [astro](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/astro-standards/README.md).

Every ESLint plugin is an **optional** dependency of this package, so installing it downloads none of them; `init` installs the ones for your technology. Using a config without its plugins fails with "Cannot find package", and `npx @rorix/standards doctor` lists what's missing.

## Your own settings

`init` writes an `eslint.config.mjs` with a place for your own rules. They win over the standards:

```js
export default reactStandards({
  // Your own rule settings go here and win over the standards, e.g. 'no-console': 'off'.
  rules: { 'no-console': 'off', '@typescript-eslint/no-explicit-any': 'warn' },
});
```

Settings for some files only go after it, as extra config blocks: `reactStandards({ rules: {} }, { files: ['src/legacy/**'], rules: { '@typescript-eslint/no-explicit-any': 'off' } })`.

**Keeping your own ESLint config instead?** If you answer no when `init` offers to replace it, add the standards to it yourself and pass what it exports today after `{}`. Your settings then win:

```js
import { reactStandards } from '@rorix/standards/react';

export default reactStandards({}, ...yourCurrentConfig);
```

## Commands

| Command | What it does |
|---|---|
| [`npx @rorix/standards init`](#init) | Asks for the technology, then sets the project up: install hardening, `@rorix/standards` and that technology's tools, wrapper files, VS Code settings, scripts |
| [`npx @rorix/standards check`](#check) | Runs ESLint (formatting included) and the type-checker; exits 1 on errors |
| [`npx @rorix/standards fix`](#fix) | Applies every safe auto-fix, then explains what's left for you to fix |
| [`npx @rorix/standards baseline`](#baseline) | Adopts the standards in an existing project: fixes what it can, records the remaining errors so only new code must comply |
| [`npx @rorix/standards explain <rule>`](#explain) | Shows a rule's final setting, the package default and the config blocks that set it |
| [`npx @rorix/standards doctor`](#doctor) | Verifies the setup and points at anything missing or out of range |
| `npx @rorix/standards help [command]` | Shows every command, or one command's options and examples (same as `--help`) |
| `standards --version` | Prints the CLI version (`-V`) |

### `init`

Asks which technology the project uses: a list you move through with ↑/↓ and pick with Enter (TypeScript / JavaScript, Node.js, NestJS, React, Next.js, Vue, Nuxt, Angular, Astro); for Astro it also asks whether you use React or Vue components (islands). Nothing is guessed from `package.json`. `--framework` (and `--island`) answer instead, and are required without a terminal (CI). If `package.json` lacks the chosen technology's main package (`next` for Next.js, `@nestjs/core` for NestJS, `react`, `vue`, `nuxt`, `@angular/core`, `astro`), `init` asks you to confirm and shows the list again on "no"; with `--framework` or `--yes` it warns under **Action needed** instead. Running `init` again keeps the technology your `eslint.config.*` already uses. The package manager is detected (`packageManager` field, then lockfile).

Then, in this order: writes install hardening, installs `@rorix/standards` and the tools its technology needs that are missing or out of range, writes `eslint.config.mjs` (if the project already has its own ESLint config, it shows how that file would change and asks before replacing it; if you say no, it keeps your file and shows how to add the standards to it, see [Your own settings](#your-own-settings); with `--yes`, only `--force` replaces it), adds `extends` to `tsconfig.json` (or creates it), writes `.editorconfig`, merges `.vscode/settings.json` and `extensions.json`, and adds `lint`, `lint:fix` and `typecheck` scripts that don't exist yet.

It ends with an **Action needed** block that repeats everything you should act on (a leftover ESLint config, a `lint` script that doesn't run ESLint, a TypeScript version it had to change, a tsconfig that doesn't use the preset, problems `--fix` couldn't fix), so nothing is lost in the package manager's install output. In a monorepo, each item names its package.

| Option | What it does |
|---|---|
| `--framework <name>` | The technology, instead of asking: `ts-js`, `node`, `nest`, `react`, `next`, `vue`, `nuxt`, `angular`, `astro` |
| `--island <name>` | Astro: a UI framework its islands use, `react` or `vue`, instead of asking (repeatable) |
| `--pm <name>` | Package manager: `pnpm`, `npm`, `yarn`, `bun` (default: detected) |
| `-y, --yes` | Answer yes to every yes/no question (CI) |
| `--force` | Replace existing wrapper files; shows a diff and asks first (unless `--yes`) |
| `--no-install` | Only write files; install nothing |
| `--fix` | After setup, apply safe auto-fixes (formatting included) to your code, like `npx @rorix/standards fix` |
| `--package <spec>` | Install `@rorix/standards` from this spec instead of npm, e.g. a local tarball |

```sh
npx @rorix/standards init
npx @rorix/standards init --yes --framework nest
npx @rorix/standards init --framework astro --island react
npx @rorix/standards init --force --fix   # create-next-app: replace its ESLint config, apply the formatting
```

An existing `tsconfig.json` is never replaced: `init` only adds `extends` when there is none (for create-vue and Vite, in `tsconfig.app.json`; for Angular, in the root `tsconfig.json` that the app and spec configs extend; Nuxt generates its own). The `typecheck` script it adds runs the same command as `npx @rorix/standards check`. `--force` replaces an existing ESLint config in place, keeping its file name (create-vue's `eslint.config.ts`).

If the project's TypeScript is newer than typescript-eslint supports (TypeScript 7, as Vite now scaffolds), `init` installs the newest supported version (6.0) and says so.

### `check`

Runs the project's own ESLint over the whole project (code, Markdown, YAML, formatting) and its type-checker: `tsc --noEmit` (`tsc -b` for solution-style tsconfigs), `vue-tsc` for Vue, `nuxi typecheck` for Nuxt, `ngc -p <tsconfig> --noEmit` per config for Angular (templates included), `astro check` for Astro. Prints ESLint's report for any problems, then one line per step.

| Option | What it does |
|---|---|
| `--all` | Lists every problem. Without it, more than 50 are grouped by rule, with the 10 files that have the most and what to do next. To read them all in VS Code: `npx @rorix/standards check --all > eslint-report.txt` |
| `--report-overrides` | Lists every rule your project changed compared to the package defaults (`+` added, `~` changed, `-` turned off) and the config block that set it |
| `--strict-protected` | Exits 1 when a protected rule (`no-eval`, `no-new-func`, `no-implied-eval`, `react-hooks/rules-of-hooks`...) is turned off |
| `--format <text\|json>` | `json` prints one JSON document (steps and every problem with file, line, rule) for CI and tools |

ESLint runs with the project's bulk suppressions applied, so a [baseline](#baseline) counts; `check` shows how many problems it still holds.

```sh
npx @rorix/standards check --report-overrides
npx @rorix/standards check --format json > lint-report.json
```

### `fix`

Runs ESLint with safe auto-fixes (formatting included) and writes the files. ESLint *suggestions* (changes that may alter behaviour) are never applied; they stay as editor quick fixes. Ends with the files changed and the problems left: why they can't be fixed automatically (the right change depends on what your code is meant to do), then grouped by rule, each with a one-line hint and link from the rule's docs, and what to do next.

| Option | What it does |
|---|---|
| `[paths...]` | Only these files or folders (default: the whole project) |
| `--dry-run` | Show the changes as a diff; write nothing |
| `--rule <name>` | Only fix this rule (repeatable: `--rule a --rule b`) |
| `--type <type>` | Only this fix type, repeatable: `problem`, `suggestion`, `layout` (formatting only), `directive` |

```sh
npx @rorix/standards fix --dry-run
npx @rorix/standards fix --type layout
npx @rorix/standards fix --rule @stylistic/quotes src/
```

### `baseline`

Adopts the standards in an existing project with ESLint's bulk suppressions: runs `eslint . --fix`, then records the remaining **errors** in `eslint-suppressions.json`. `npx @rorix/standards check` then passes, while any new violation still fails. Warnings are not suppressed (ESLint only suppresses errors); the command says when some remain. Commit `eslint-suppressions.json`; `npx @rorix/standards doctor` warns when it isn't tracked by git.

| Option | What it does |
|---|---|
| `--rule <name>` | Only baseline this rule (repeatable) |
| `--prune` | Remove suppressions for problems that are fixed |
| `--status` | Show the remaining baseline per rule |

```sh
npx @rorix/standards baseline
npx @rorix/standards baseline --status
npx @rorix/standards baseline --prune
```

### `explain`

`npx @rorix/standards explain <rule> [--file <path>]` shows, for one file of each type in the project (or the given file): the rule's final setting, the package default, and every config block that sets it, in order (the last one wins). It also says whether the rule is protected.

```text
no-eval (protected: npx @rorix/standards check warns if it is turned off)
  src/index.ts
    setting:         warn
    package default: error
    set by:          @rorix/ts-js/rules → project/rules
```

### `doctor`

| Check | Fails the command? |
|---|---|
| Node version (`>=22.13`) | Yes |
| `@rorix/standards` installed | Yes |
| The tools of its technology (and of Astro islands) installed and in range | Yes |
| The type-check tool (`tsc`, `vue-tsc`, `nuxi`, `ngc` or `astro`) installed | Yes |
| `eslint.config.*` imports `@rorix/standards/<technology>` | Yes |
| `tsconfig.json` extends the preset | No (warning) |
| `.editorconfig` present | No (warning) |
| `.vscode/settings.json` present, and which package defaults you overrode | No (warning) |
| Install hardening in `pnpm-workspace.yaml` / `.npmrc` | No (warning) |
| `lint` script runs ESLint (directly or through `lint:*` scripts) | No (warning) |
| Nuxt: `@nuxt/eslint` module enabled | No (warning) |
| No Prettier config or dependency left over | No (warning) |
| `eslint-suppressions.json` committed, when there is one | No (warning) |

## Without the CLI

ESLint, TypeScript and your editor only read configuration from files in your project, so installing the package alone sets nothing up. To do by hand what `init` does, for example for React:

```sh
npm install -D @rorix/standards eslint typescript typescript-eslint @eslint/js @eslint/markdown @stylistic/eslint-plugin @eslint-community/eslint-plugin-eslint-comments eslint-plugin-yml eslint-plugin-react eslint-plugin-react-hooks eslint-plugin-jsx-a11y --legacy-peer-deps
```

The tools for each technology are listed under `standards.tools` in this package's `package.json`, with their version ranges under `peerDependencies`. Then create `eslint.config.mjs` (see [Configs](#configs)), add `"extends": "@rorix/standards/react/tsconfig"` to `tsconfig.json`, and copy `@rorix/standards/react/editorconfig` and `@rorix/standards/react/vscode/*.json` if you want them. `--legacy-peer-deps` is for npm only: `eslint-plugin-jsx-a11y` doesn't list ESLint 10 as supported yet, though it works with it.

## Monorepos

At the root of a workspace (`pnpm-workspace.yaml` `packages`, or `package.json` `workspaces` for npm, Yarn and Bun) that has no ESLint config of its own, `init`, `check`, `fix` and `doctor` run once per workspace package, each with its own technology (`init` asks for each package). `.editorconfig`, `.vscode/` and the install hardening go in the root, where editors and package managers read them; each package's VS Code defaults are merged in. With a root ESLint config, the root is treated as one project, because that config already lints the whole repo. Run `baseline` and `explain` inside a package.

```text
$ npx @rorix/standards check
▸ packages/api
Preset: @rorix/standards/node (@rorix/standards@0.2.0)
ESLint       ✔ 0 errors, 0 warnings (formatting included)
TypeScript   ✔ no errors (tsc)

▸ packages/web
Preset: @rorix/standards/react (@rorix/standards@0.2.0)
...
```

## Safe by default

- `init` never overwrites an existing file without `--force`; with `--force` it shows a diff and asks first (unless `--yes`).
- Existing `tsconfig.json` files only get an `extends` line; existing `.vscode/*.json` keep every key you set.
- Install hardening: `minimumReleaseAge` / `trustPolicy` / `blockExoticSubdeps` in `pnpm-workspace.yaml`, or `min-release-age=7` in `.npmrc`. Existing values are kept.
- ESLint and TypeScript always run from your project's `node_modules`, so your pinned versions are used.
- The CLI is a single bundled file; its only runtime dependency is `globals`, and every ESLint plugin is optional. Bundled licenses are listed in `THIRD_PARTY_NOTICES.txt`.

## FAQ

### How do I add ESLint and TypeScript checks to a project in one command?

Run `npx @rorix/standards init` in the project folder and pick the technology. It installs `@rorix/standards` with ESLint and that technology's plugins, and writes `eslint.config.mjs`, the `tsconfig.json` `extends`, `.editorconfig`, VS Code settings and the `lint`, `lint:fix` and `typecheck` scripts.

### Which frameworks does the CLI support?

Plain TypeScript or JavaScript, Node.js, NestJS, React, Next.js, Vue, Nuxt, Angular and Astro (with React or Vue islands), with pnpm, npm, Yarn or Bun, in single projects and monorepos.

### How do I adopt coding standards in an existing project with many errors?

Run `npx @rorix/standards baseline`. It applies the safe auto-fixes and records the ESLint errors that remain in `eslint-suppressions.json` (commit it), so `npx @rorix/standards check` only fails on new ones. Type errors are not baselined.

### How do I run the checks in CI?

Run `npx @rorix/standards check`. It runs ESLint (formatting included) and the framework's type-checker and exits with code 1 on errors; add `--format json` for machine-readable output.

### Does the CLI overwrite my existing config?

No. `init` keeps existing files unless you pass `--force`, which shows a diff and asks first, and it only adds an `extends` line to an existing `tsconfig.json`.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
