# AGENTS.md

pnpm monorepo publishing one package, `@rorix/standards`: the CLI plus every framework's coding-standard config (ESLint flat config, tsconfig, VS Code, EditorConfig).

- `packages/<name>-standards/`: the configs, as **private** packages (never published); `apps/cli/scripts/bundle-configs.mjs` copies them into `@rorix/standards` as `@rorix/standards/<name>`. Each layer calls its parent factory and never copies its rules (ts-js → node → nest, ts-js → react → next, ts-js → vue → nuxt, ts-js → angular, ts-js → astro).
- `apps/cli/`: `@rorix/standards`, the NestJS CLI and the published package. Read `apps/cli/AGENTS.md` before working there. Its `package.json` lists the tools each framework needs (`standards.tools`, ranges in optional `peerDependencies`); `src/core/tools.spec.ts` checks they match `packages/`.
- `tests/fixtures/`: sample projects per package (valid + invalid code).

Rules:

- pnpm 11, Node `>=22.13`, ESM only. Run `pnpm install --frozen-lockfile`, `pnpm -r build`, `pnpm lint`, `pnpm -r typecheck`, `pnpm test`.
- Defaults come from each framework's official setup; check the plugin's current docs for export names before wiring it.
- No Prettier. Formatting is ESLint Stylistic + EditorConfig + VS Code built-in formatters.
- Don't add a dependency without a one-line reason. pnpm refuses versions younger than 7 days, and install scripts must be ruled on in `allowBuilds` (`pnpm-workspace.yaml`).
- Never publish, push tags or change registry settings. Never commit secrets.
- `LICENSE` is copied into each package by `scripts/copy-license.mjs` at build time; don't commit the copies.
