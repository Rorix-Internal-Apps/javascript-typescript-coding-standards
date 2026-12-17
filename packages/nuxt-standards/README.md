# Nuxt standards: `@rorix/standards/nuxt`

> Reference for the Nuxt config in [`@rorix/standards`](https://www.npmjs.com/package/@rorix/standards). This folder is its source; it isn't published on its own. Install `@rorix/standards` (`npx @rorix/standards init`).

ESLint, TypeScript and formatting standards for Nuxt, built on the official @nuxt/eslint module. No Prettier.

Extends [`@rorix/standards/vue`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/vue-standards/README.md) and [`@rorix/standards/ts-js`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md).

## Quick start

In a Nuxt project with the ESLint module (`npx nuxi module add eslint`):

```sh
npx @rorix/standards init --force --fix
npx @rorix/standards check
```

`init` replaces the `eslint.config.mjs` the module wrote with:

```js
import { withNuxtStandards } from '@rorix/standards/nuxt';

export default withNuxtStandards();
```

Or keep Nuxt's own form and pass our items in:

```js
import withNuxt from './.nuxt/eslint.config.mjs';
import { nuxtStandards } from '@rorix/standards/nuxt';

export default withNuxt(...nuxtStandards({ rules: { 'vue/no-v-html': 'warn' } }));
```

`withNuxtStandards` is the safer choice: it also works when `.nuxt` isn't prepared (see below), and keeps Nuxt's path-specific choices (such as single-word names in `app/pages`) ahead of the Vue rules.

## What's included

| Area | Default |
|---|---|
| Nuxt | Nuxt's generated config (`@nuxt/eslint`): its dirs, auto-import globals, `nuxt/*` rules |
| Base + Vue | Everything in `@rorix/standards/vue`, using Nuxt's plugin objects (`@typescript-eslint`, `vue`, `import`, `nuxt`), so no plugin is registered twice |
| Formatting | Ours only. Keep `eslint: { config: { stylistic: false } }` (the default) in `nuxt.config`; `withNuxtStandards` stops with a clear message otherwise |
| Precedence | Nuxt's general rules → our base and Vue layer → Nuxt's path-specific choices → `options.rules` → extra blocks |
| tsconfig | Nuxt's own (generated in `.nuxt/`); `init` leaves it alone |
| Type check | `npx @rorix/standards check` runs `nuxi typecheck` |

### CI without a prepared `.nuxt` folder

`nuxt prepare` (the `postinstall` script) writes `.nuxt/eslint.config.mjs`. When it's missing, `withNuxtStandards` uses `createConfigForNuxt` from `@nuxt/eslint-config` with Nuxt's default directories instead, and lints **without type information**, because Nuxt's tsconfig points into `.nuxt/`. It prints a warning. Run `nuxt prepare` before linting in CI for the full checks.

## Options and overrides

Same options as [`@rorix/standards/ts-js`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md#options):

```js
export default withNuxtStandards(
  { rules: { 'vue/no-v-html': 'warn' } },
  { files: ['server/**'], rules: { 'no-console': 'off' } },
);
```

## FAQ

### How do I use @nuxt/eslint without Prettier, with shared rules?

Use `withNuxtStandards()` from `@rorix/standards/nuxt`. It combines Nuxt's config with typescript-eslint's type-checked presets, the Vue layer and ESLint Stylistic formatting.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
