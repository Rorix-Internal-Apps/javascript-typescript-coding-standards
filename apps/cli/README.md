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
| [`standards doctor`](#standards-doctor) | Verifies the setup and points at anything missing or out of range |
| `standards help [command]` | Shows every command, or one command's options and examples (same as `--help`) |
| `standards --version` | Prints the CLI version (`-V`) |

Until a framework's own package is released, `init` uses its nearest base layer (for example `@rorix/ts-js-standards` for an Astro project) and says so.

### `standards init`

Detects the framework (from `package.json`) and package manager (`packageManager` field, then lockfile), then, in this order: writes install hardening, installs the standards package plus any peer tools of its layers that are missing or out of range, writes `eslint.config.mjs`, adds `extends` to `tsconfig.json` (or creates it), writes `.editorconfig`, merges `.vscode/settings.json` and `extensions.json`, and adds `lint`, `lint:fix` and `typecheck` scripts that don't exist yet.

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

Runs the project's own ESLint over the whole project (code, Markdown, YAML, formatting) and its type-checker: `tsc --noEmit` (`tsc -b` for solution-style tsconfigs), `vue-tsc` for Vue, `nuxi typecheck` for Nuxt, `ngc -p <tsconfig> --noEmit` per config for Angular (templates included). Prints ESLint's report for any problems, then one line per step.

| Option | What it does |
|---|---|
| `--report-overrides` | Lists every rule your project changed compared to the package defaults (`+` added, `~` changed, `-` turned off) and the config block that set it |
| `--strict-protected` | Exits 1 when a protected rule (`no-eval`, `no-new-func`, `no-implied-eval`) is turned off |

```sh
standards check --report-overrides
```

### `standards fix`

Runs ESLint with every safe auto-fix (formatting included) and writes the files. ESLint *suggestions* (changes that may alter behaviour) are never applied; they stay as editor quick fixes. Ends with the files changed and the problems left, grouped by rule. No options yet.

### `standards doctor`

| Check | Fails the command? |
|---|---|
| Node version (`>=22.13`) | Yes |
| Standards package installed | Yes |
| Peer tools of every layer installed and in range | Yes |
| `eslint.config.*` imports the standards package | Yes |
| `tsconfig.json` extends the preset | No (warning) |
| `.editorconfig` present | No (warning) |
| `.vscode/settings.json` present, and which package defaults you overrode | No (warning) |
| Install hardening in `pnpm-workspace.yaml` / `.npmrc` | No (warning) |
| `lint` script runs ESLint (directly or through `lint:*` scripts) | No (warning) |
| Nuxt: `@nuxt/eslint` module enabled | No (warning) |
| No Prettier config or dependency left over | No (warning) |

## Safe by default

- `init` never overwrites an existing file without `--force`; with `--force` it shows a diff and asks first (unless `--yes`).
- Existing `tsconfig.json` files only get an `extends` line; existing `.vscode/*.json` keep every key you set.
- Install hardening: `minimumReleaseAge` / `trustPolicy` / `blockExoticSubdeps` in `pnpm-workspace.yaml`, or `min-release-age=7` in `.npmrc`. Existing values are kept.
- ESLint and TypeScript always run from your project's `node_modules`, so your pinned versions are used.
- The CLI is a single bundled file with no runtime dependencies. Bundled licenses are listed in `THIRD_PARTY_NOTICES.txt`.

## License

[MIT](./LICENSE) © Rorix
