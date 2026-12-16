import { defineConfig } from 'tsup';

// tsc compiles first (esbuild can't emit the decorator metadata Nest needs); tsup then bundles that
// output and every dependency into one file (tsup bundles devDependencies; the CLI has no others), so installing the CLI pulls in nothing else.
export default defineConfig({
  entry: { standards: 'build/main.js' },
  format: 'esm',
  platform: 'node',
  target: 'node22',
  // Lazily required modules the CLI never loads: optional Nest integrations, nest-commander's
  // shell completion (pulls in Prettier) and cosmiconfig's TypeScript loader (plugins are off).
  external: [/^@nestjs\/(microservices|websockets|platform-express)/, /^class-(validator|transformer)/, '@fig/complete-commander', 'typescript'],
  // CommonJS dependencies (nest-commander, commander, inquirer) call require().
  banner: { js: "#!/usr/bin/env node\nimport { createRequire as __createRequire } from 'node:module';\nconst require = __createRequire(import.meta.url);" },
  splitting: false,
  metafile: true,
  clean: true,
});
