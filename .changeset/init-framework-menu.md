---
"@rorix/standards": minor
---

One package for everything. `@rorix/standards` now contains every framework's config: import it from `@rorix/standards/<framework>` (for example `import { reactStandards } from '@rorix/standards/react'`) and extend `@rorix/standards/<framework>/tsconfig`. The separate `@rorix/<framework>-standards` packages are no longer published.

`standards init` asks which technology the project uses (TypeScript / JavaScript, Node.js, NestJS, React, Next.js, Vue, Nuxt, Angular or Astro, plus React/Vue islands for Astro) and installs only that technology's ESLint plugins and tools. Nothing is guessed from `package.json`; in CI, pass `--framework` (and `--island`). The other commands read the technology from your `eslint.config.*`.

To move a project from `0.1.0`: run `npx @rorix/standards init --force`, then remove the old `@rorix/<framework>-standards` dev dependency.
