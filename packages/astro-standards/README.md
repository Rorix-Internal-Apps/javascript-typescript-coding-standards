# Astro standards: `@rorix/standards/astro`

> Reference for the Astro config in [`@rorix/standards`](https://www.npmjs.com/package/@rorix/standards). This folder is its source; it isn't published on its own. Install `@rorix/standards` (`npx @rorix/standards init`).

ESLint, TypeScript and formatting standards for Astro, built on eslint-plugin-astro and astro/tsconfigs, with React and Vue islands. No Prettier.

Extends [`@rorix/standards/ts-js`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md): everything there applies to `.astro` frontmatter too.

## Quick start

In a project made with `npm create astro@latest`:

```sh
npx @rorix/standards init --fix
npx @rorix/standards check
```

`init` asks whether the project uses React or Vue components (islands; `--island react` answers instead), installs their plugins, and writes:

```js
// eslint.config.mjs
import { astroStandards } from '@rorix/standards/astro';

export default astroStandards({ islands: ['react', 'vue'] });
```

## What's included

| Area | Default |
|---|---|
| Base | Everything in `@rorix/standards/ts-js`, for `.astro` frontmatter too (type-aware rules included) |
| Astro | `eslint-plugin-astro` `recommended` (`.astro` files and their client `<script>` blocks) |
| Accessibility | `eslint-plugin-astro` `jsx-a11y-recommended` (`jsx-a11y-strict` with `strict: true`; off with `a11y: false`) |
| Islands | `islands: ['react']` adds `@rorix/standards/react` for `.jsx`/`.tsx`; `islands: ['vue']` adds `@rorix/standards/vue` for `.vue`. Each layer only touches its own files |
| Formatting | ESLint Stylistic in frontmatter and scripts; the Astro VS Code extension formats the template (Stylistic's JSX rules are off in `.astro`) |
| In `.astro` | `no-undef` and the five `no-unsafe-*` rules off: typescript-eslint can't fully type `Astro` and component props there, and `astro check` covers names |
| tsconfig | `@rorix/standards/astro/tsconfig` = ts-js preset + `astro/tsconfigs/strict`; `@rorix/standards/astro/tsconfig/strictest` uses `astro/tsconfigs/strictest` |
| Type check | `npx @rorix/standards check` runs `astro check` (`init` installs `@astrojs/check`) |
| VS Code | `astro` added to `eslint.validate`; `astro-build.astro-vscode` recommended and formats `.astro` on save |

Accessibility rules come from `eslint-plugin-jsx-a11y-x`, the fork eslint-plugin-astro supports that declares ESLint 10 (the original `eslint-plugin-jsx-a11y` is used instead when it's installed at the project root). eslint-plugin-astro loads it from your project root, so `init` installs it there.

The `AGENTS.md` that create-astro writes has a code fence without a language; `markdown/fenced-code-language` is off for that one file.

## Options and overrides

Same options as [`@rorix/standards/ts-js`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md#options), plus `islands` and `a11y`:

```js
export default astroStandards(
  { islands: ['react'], rules: { 'react/no-danger': 'error' } },
  { files: ['src/pages/legacy/**/*.astro'], rules: { 'astro/jsx-a11y/alt-text': 'warn' } },
);
```

`create-astro`'s `tsconfig.json` already extends `astro/tsconfigs/strict`; `init` keeps it. To use the preset: `"extends": "@rorix/standards/astro/tsconfig"`.

## FAQ

### How do I lint Astro components and React/Vue islands with one ESLint config?

Use `astroStandards({ islands: ['react', 'vue'] })` from `@rorix/standards/astro`. It applies eslint-plugin-astro for `.astro`, the React rules for `.jsx`/`.tsx`, the Vue rules for `.vue` and typescript-eslint everywhere.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
