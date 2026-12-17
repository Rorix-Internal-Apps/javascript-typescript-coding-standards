# AGENTS.md — `@rorix/standards` CLI

NestJS + nest-commander CLI. Nest's docs: https://docs.nestjs.com/llms.txt (this Nest version is likely newer than you know).

- `src/main.ts` runs `CommandFactory.run(AppModule)`. Commands live in `src/commands/`, services in `core/`, `detection/`, `templates/`, `hardening/`, `lint/`.
- `src/frameworks.ts` lists the frameworks, package managers and Astro islands.
- `init` never guesses the framework: `--framework`, the project's `eslint.config.*` (`@rorix/standards/<name>` import, see `detection/framework-detector.service.ts`) or the menu. Other commands read it from the ESLint config.
- Tools (ESLint, TypeScript, `@rorix/standards`) are always loaded **from the consuming project** (`core/project-require.ts`), never bundled.
- `init` never overwrites a file without `--force`; with `--force` it shows a diff and asks unless `--yes`.
- ESM only: relative imports end in `.js`; mocks are `vi.fn()`.
- Build: `tsc` (esbuild can't emit the decorator metadata Nest's DI needs) → `tsup` bundles `build/main.js` and every dependency into `dist/standards.js` → `scripts/bundle-configs.mjs` (copies `packages/*/dist` and their tsconfig/vscode/editorconfig into `dist/configs/` and `configs/`) → `scripts/third-party-notices.mjs`. CLI runtime dependencies go in `devDependencies`; the only real dependency is `globals` (used by the configs), and every ESLint plugin is an optional peer.
- Tests: unit tests beside the code as `*.spec.ts` (`pnpm test`, FsService replaced by `memoryFs` from `src/testing.ts`). `test/e2e/` has one file per framework (plus a monorepo), running the built CLI on real scaffolds in parallel; `global-setup.ts` packs `@rorix/standards` once (`pnpm test:e2e`, needs `pnpm -r build` and network).
- Commander names options after their flags (`--rule` → `rule`): map them explicitly in the command.
- Workspace packages: look things up with `fs.findUp` / `binPath` (node_modules, lockfile live in the root); install hardening only goes up to the workspace root (`HardeningService.root`), never to a user-level file.
