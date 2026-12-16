# @rorix/standards

CLI that installs, applies and checks the Rorix ESLint, TypeScript and formatting standards in any JavaScript/TypeScript project.

## Quick start

```sh
npx @rorix/standards init
npx @rorix/standards check
```

## Commands

| Command | What it does |
|---|---|
| [`standards init`](#standards-init) | Sets the project up: install hardening, the standards package and its peer tools, wrapper files, VS Code settings, scripts |
| [`standards check`](#standards-check) | Runs ESLint (formatting included) and the type-checker; exits 1 on errors |
| [`standards fix`](#standards-fix) | Applies every safe auto-fix, then lists what still needs a developer |
| [`standards baseline`](#standards-baseline) | Adopts the standards in an existing project: fixes what it can, records the remaining errors so only new code must comply |
| [`standards explain <rule>`](#standards-explain) | Shows a rule's final setting, the package default and the config blocks that set it |
| [`standards doctor`](#standards-doctor) | Verifies the setup and points at anything missing or out of range |
| `standards help [command]` | Shows every command, or one command's options and examples (same as `--help`) |
| `standards --version` | Prints the CLI version (`-V`) |

### `standards init`

Detects the framework (from `package.json`; for Astro also its React/Vue islands) and package manager (`packageManager` field, then lockfile), then, in this order: writes install hardening, installs the standards package plus any peer tools of its layers that are missing or out of range, writes `eslint.config.mjs`, adds `extends` to `tsconfig.json` (or creates it), writes `.editorconfig`, merges `.vscode/settings.json` and `extensions.json`, and adds `lint`, `lint:fix` and `typecheck` scripts that don't exist yet.

It ends with an **Action needed** block that repeats everything you should act on (a leftover ESLint config, a `lint` script that doesn't run ESLint, a TypeScript version it had to change, a tsconfig that doesn't use the preset, problems `--fix` couldn't fix), so nothing is lost in the package manager's install output. In a monorepo, each item names its package.

| Option | What it does |
|---|---|
| `--framework <name>` | Skip detection: `ts-js`, `node`, `nest`, `react`, `next`, `vue`, `nuxt`, `angular`, `astro` |
| `--pm <name>` | Package manager: `pnpm`, `npm`, `yarn`, `bun` (default: detected) |
| `-y, --yes` | Answer yes to every question (CI) |
| `--force` | Replace existing wrapper files; shows a diff and asks first (unless `--yes`) |
| `--no-install` | Only write files; install nothing |
| `--fix` | After setup, apply safe auto-fixes (formatting included) to your code, like `standards fix` |
| `--package <spec...>` | Install the standards package from these specs instead of npm, e.g. local tarballs |

```sh
npx @rorix/standards init
npx @rorix/standards init --yes --framework nest
npx @rorix/standards init --force --fix   # create-next-app: replace its ESLint config, apply the formatting
```

An existing `tsconfig.json` is never replaced: `init` only adds `extends` when there is none (for create-vue and Vite, in `tsconfig.app.json`; for Angular, in the root `tsconfig.json` that the app and spec configs extend; Nuxt generates its own). The `typecheck` script it adds runs the same command as `standards check`. `--force` replaces an existing ESLint config in place, keeping its file name (create-vue's `eslint.config.ts`).

If the project's TypeScript is newer than typescript-eslint supports (TypeScript 7, as Vite now scaffolds), `init` installs the newest supported version (6.0) and says so.

### `standards check`

Runs the project's own ESLint over the whole project (code, Markdown, YAML, formatting) and its type-checker: `tsc --noEmit` (`tsc -b` for solution-style tsconfigs), `vue-tsc` for Vue, `nuxi typecheck` for Nuxt, `ngc -p <tsconfig> --noEmit` per config for Angular (templates included), `astro check` for Astro. Prints ESLint's report for any problems, then one line per step.

| Option | What it does |
|---|---|
| `--report-overrides` | Lists every rule your project changed compared to the package defaults (`+` added, `~` changed, `-` turned off) and the config block that set it |
| `--strict-protected` | Exits 1 when a protected rule (`no-eval`, `no-new-func`, `no-implied-eval`, `react-hooks/rules-of-hooks`...) is turned off |
| `--format <text\|json>` | `json` prints one JSON document (steps and every problem with file, line, rule) for CI and tools |

ESLint runs with the project's bulk suppressions applied, so a [baseline](#standards-baseline) counts; `check` shows how many problems it still holds.

```sh
standards check --report-overrides
standards check --format json > lint-report.json
```

### `standards fix`

Runs ESLint with safe auto-fixes (formatting included) and writes the files. ESLint *suggestions* (changes that may alter behaviour) are never applied; they stay as editor quick fixes. Ends with the files changed and the problems left, grouped by rule, each with a one-line hint and link from the rule's docs.

| Option | What it does |
|---|---|
| `[paths...]` | Only these files or folders (default: the whole project) |
| `--dry-run` | Show the changes as a diff; write nothing |
| `--rule <name>` | Only fix this rule (repeatable: `--rule a --rule b`) |
| `--type <type>` | Only this fix type, repeatable: `problem`, `suggestion`, `layout` (formatting only), `directive` |

```sh
standards fix --dry-run
standards fix --type layout
standards fix --rule @stylistic/quotes src/
```

### `standards baseline`

Adopts the standards in an existing project with ESLint's bulk suppressions: runs `eslint . --fix`, then records the remaining **errors** in `eslint-suppressions.json`. `standards check` then passes, while any new violation still fails. Warnings are not suppressed (ESLint only suppresses errors); the command says when some remain. Commit `eslint-suppressions.json`; `standards doctor` warns when it isn't tracked by git.

| Option | What it does |
|---|---|
| `--rule <name>` | Only baseline this rule (repeatable) |
| `--prune` | Remove suppressions for problems that are fixed |
| `--status` | Show the remaining baseline per rule |

```sh
standards baseline
standards baseline --status
standards baseline --prune
```

### `standards explain`

`standards explain <rule> [--file <path>]` shows, for one file of each type in the project (or the given file): the rule's final setting, the package default, and every config block that sets it, in order (the last one wins). It also says whether the rule is protected.

```text
no-eval (protected: standards check warns if it is turned off)
  src/index.ts
    setting:         warn
    package default: error
    set by:          @rorix/ts-js/rules → project/rules
```

### `standards doctor`

| Check | Fails the command? |
|---|---|
| Node version (`>=22.13`) | Yes |
| Standards package installed | Yes |
| Peer tools of every layer (and of Astro islands) installed and in range | Yes |
| The type-check tool (`tsc`, `vue-tsc`, `nuxi`, `ngc` or `astro`) installed | Yes |
| `eslint.config.*` imports the standards package | Yes |
| `tsconfig.json` extends the preset | No (warning) |
| `.editorconfig` present | No (warning) |
| `.vscode/settings.json` present, and which package defaults you overrode | No (warning) |
| Install hardening in `pnpm-workspace.yaml` / `.npmrc` | No (warning) |
| `lint` script runs ESLint (directly or through `lint:*` scripts) | No (warning) |
| Nuxt: `@nuxt/eslint` module enabled | No (warning) |
| No Prettier config or dependency left over | No (warning) |
| `eslint-suppressions.json` committed, when there is one | No (warning) |

## Monorepos

At the root of a workspace (`pnpm-workspace.yaml` `packages`, or `package.json` `workspaces` for npm, Yarn and Bun) that has no ESLint config of its own, `init`, `check`, `fix` and `doctor` run once per workspace package, each with its own framework. `.editorconfig`, `.vscode/` and the install hardening go in the root, where editors and package managers read them; each package's VS Code defaults are merged in. With a root ESLint config, the root is treated as one project, because that config already lints the whole repo. Run `baseline` and `explain` inside a package.

```text
$ standards check
▸ packages/api
Preset: @rorix/node-standards@0.1.0
ESLint       ✔ 0 errors, 0 warnings (formatting included)
TypeScript   ✔ no errors (tsc)

▸ packages/web
Preset: @rorix/react-standards@0.1.0
...
```

## Safe by default

- `init` never overwrites an existing file without `--force`; with `--force` it shows a diff and asks first (unless `--yes`).
- Existing `tsconfig.json` files only get an `extends` line; existing `.vscode/*.json` keep every key you set.
- Install hardening: `minimumReleaseAge` / `trustPolicy` / `blockExoticSubdeps` in `pnpm-workspace.yaml`, or `min-release-age=7` in `.npmrc`. Existing values are kept.
- ESLint and TypeScript always run from your project's `node_modules`, so your pinned versions are used.
- The CLI is a single bundled file with no runtime dependencies. Bundled licenses are listed in `THIRD_PARTY_NOTICES.txt`.

## FAQ

### How do I add ESLint and TypeScript checks to a project in one command?

Run `npx @rorix/standards init` in the project folder. It detects the framework and package manager, installs the matching `@rorix/*-standards` package with ESLint and its plugins, and writes `eslint.config.mjs`, the `tsconfig.json` `extends`, `.editorconfig`, VS Code settings and the `lint`, `lint:fix` and `typecheck` scripts.

### Which frameworks does the CLI support?

Plain TypeScript or JavaScript, Node.js, NestJS, React, Next.js, Vue, Nuxt, Angular and Astro (with React or Vue islands), with pnpm, npm, Yarn or Bun, in single projects and monorepos.

### How do I adopt coding standards in an existing project with many errors?

Run `npx @rorix/standards baseline`. It applies the safe auto-fixes and records the ESLint errors that remain in `eslint-suppressions.json` (commit it), so `standards check` only fails on new ones. Type errors are not baselined.

### How do I run the checks in CI?

Run `npx @rorix/standards check`. It runs ESLint (formatting included) and the framework's type-checker and exits with code 1 on errors; add `--format json` for machine-readable output.

### Does the CLI overwrite my existing config?

No. `init` keeps existing files unless you pass `--force`, which shows a diff and asks first, and it only adds an `extends` line to an existing `tsconfig.json`.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
