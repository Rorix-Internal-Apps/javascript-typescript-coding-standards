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
| `standards init [--framework <name>] [--pm <pnpm\|npm\|yarn\|bun>] [--yes] [--force] [--no-install]` | Detects the framework and package manager, writes supply-chain hardening, installs the standards package and its peer tools, writes `eslint.config.mjs`, `tsconfig.json`, `.editorconfig`, merges `.vscode/settings.json` + `extensions.json`, and adds `lint`, `lint:fix` and `typecheck` scripts |
| `standards check [--report-overrides] [--strict-protected]` | Runs ESLint (formatting included) and `tsc --noEmit`. `--report-overrides` lists every rule your project changed and where it was set; `--strict-protected` fails when a protected rule (e.g. `no-eval`) is off |
| `standards fix` | Applies every safe auto-fix (never ESLint suggestions) and lists what still needs a developer |
| `standards doctor` | Checks Node, the package and its peers, wrapper files, VS Code settings and install hardening |

Until a framework's own package is released, `init` uses its nearest base layer (for example `@rorix/ts-js-standards` for a Node project) and says so.

## Safe by default

- `init` never overwrites an existing file without `--force`; with `--force` it shows a diff and asks first (unless `--yes`).
- Existing `tsconfig.json` files only get an `extends` line; existing `.vscode/*.json` keep every key you set.
- Install hardening: `minimumReleaseAge` / `trustPolicy` / `blockExoticSubdeps` in `pnpm-workspace.yaml`, or `min-release-age=7` in `.npmrc`. Existing values are kept.
- ESLint and TypeScript always run from your project's `node_modules`, so your pinned versions are used.
- The CLI is a single bundled file with no runtime dependencies. Bundled licenses are listed in `THIRD_PARTY_NOTICES.txt`.

## License

[MIT](./LICENSE) © Rorix
