# @rorix/vue-standards

ESLint, TypeScript and formatting standards for Vue projects, built on eslint-plugin-vue and @vue/tsconfig. ESLint formats whole .vue files. No Prettier.

Extends [`@rorix/ts-js-standards`](https://www.npmjs.com/package/@rorix/ts-js-standards): everything there applies here too, in `.vue` files as well.

## Quick start

In a project made with `npm create vue@latest`:

```sh
npx @rorix/standards init --force --fix
npx @rorix/standards check
```

`--force` replaces create-vue's `eslint.config.ts` in place (you see a diff first, unless `--yes`). `--fix` applies the formatting to your code once.

```js
// eslint.config.mjs (or .ts)
import { vueStandards } from '@rorix/vue-standards';

export default vueStandards();
```

## What's included

| Area | Default |
|---|---|
| Base | Everything in `@rorix/ts-js-standards`, applied to `.vue` files too (type-aware rules included) |
| Vue | `eslint-plugin-vue` `flat/recommended`, including template formatting rules |
| TypeScript in SFCs | From `@vue/eslint-config-typescript`: `<script lang="ts">` required (`vue/block-lang`), the project service for `.vue`, type-aware rules off for SFCs without TypeScript, and the `no-unsafe-*` rules that misfire on idiomatic Vue code turned off |
| Formatting | ESLint Stylistic in `<script>`; `vue/html-indent` uses the same indent in `<template>` |
| `no-undef` | Off in `.vue` (vue-tsc checks names, and it understands auto-imports) |
| tsconfig | ts-js preset + `@vue/tsconfig/tsconfig.dom.json` |
| Type check | `standards check` runs `vue-tsc --build` (create-vue's solution-style tsconfig) or `vue-tsc --noEmit` |
| VS Code | `vue` added to `eslint.validate`; `Vue.volar` recommended |

create-vue's `tsconfig.app.json` already extends `@vue/tsconfig`; `init` keeps it and tells you how to add the preset.

## Options and overrides

Same options as [`@rorix/ts-js-standards`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md#options):

```js
export default vueStandards(
  { stylistic: { indent: 4 }, rules: { 'vue/no-v-html': 'off' } },
  { files: ['src/legacy/**/*.vue'], rules: { 'vue/block-lang': 'off' } },
);
```

## FAQ

### How do I lint Vue single-file components with TypeScript and ESLint flat config?

Use `vueStandards()` from `@rorix/vue-standards`. It sets up vue-eslint-parser with typescript-eslint inside `<script lang="ts">`, including type-aware rules.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
