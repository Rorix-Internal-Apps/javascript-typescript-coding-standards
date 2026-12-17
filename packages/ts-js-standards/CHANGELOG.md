# @rorix/ts-js-standards

## 0.1.0

### Minor Changes

- [`2a17996`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/2a17996721d1221277856d9348079b585aa75a8d) Thanks [@ParthRorix](https://github.com/ParthRorix)! - Add `@rorix/astro-standards` (eslint-plugin-astro, React and Vue islands, astro/tsconfigs strict and strictest). ts-js: new `withoutTypes` and `typescriptParser` exports. CLI: Astro setup with island detection and `astro check`; every framework now has its own package.

- [`03e6d56`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/03e6d564f2d7ff97038607667c5a353b2798fe7d) Thanks [@dan74796](https://github.com/dan74796)! - First release of the base layer: ESLint flat config (typescript-eslint, eslint-comments, ESLint Stylistic, Markdown, YAML), tsconfig preset, EditorConfig and VS Code settings.

- [`8e42dff`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/8e42dffb393fd5dab74475a07256e4f13ce1ba89) Thanks [@ParthRorix](https://github.com/ParthRorix)! - Add `@rorix/vue-standards` and `@rorix/nuxt-standards` (with `withNuxtStandards`, which falls back to `createConfigForNuxt` when `.nuxt` isn't prepared). ts-js: new `withoutPlugins` helper. CLI: Vue and Nuxt setup, vue-tsc and nuxi typecheck, `--force` replaces an ESLint config in place, and an existing tsconfig is never replaced.

### Patch Changes

- [`465eeaf`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/commit/465eeaf74e5562342f8eaf57716b416d681fc301) Thanks [@ParthRorix](https://github.com/ParthRorix)! - Add `@rorix/node-standards` and `@rorix/nest-standards`. The CLI now sets up Node and NestJS projects and installs the peer tools of every layer. ts-js: type-aware rules are turned off for plain JS files after all layers.
