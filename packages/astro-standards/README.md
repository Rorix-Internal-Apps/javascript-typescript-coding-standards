# @rorix/astro-standards

ESLint, TypeScript and formatting standards for Astro, built on eslint-plugin-astro and astro/tsconfigs, with React and Vue islands. No Prettier.

Extends [`@rorix/ts-js-standards`](https://www.npmjs.com/package/@rorix/ts-js-standards): everything there applies to `.astro` frontmatter too.

## Quick start

In a project made with `npm create astro@latest`:

```sh
npx @rorix/standards init --fix
npx @rorix/standards check
```

`init` detects React and Vue islands from your dependencies and writes:

```js
// eslint.config.mjs
import { astroStandards } from '@rorix/astro-standards';

export default astroStandards({ islands: ['react', 'vue'] });
```

## What's included

| Area | Default |
|---|---|
| Base | Everything in `@rorix/ts-js-standards`, for `.astro` frontmatter too (type-aware rules included) |
| Astro | `eslint-plugin-astro` `recommended` (`.astro` files and their client `<script>` blocks) |
| Accessibility | `eslint-plugin-astro` `jsx-a11y-recommended` (`jsx-a11y-strict` with `strict: true`; off with `a11y: false`) |
| Islands | `islands: ['react']` adds `@rorix/react-standards` for `.jsx`/`.tsx`; `islands: ['vue']` adds `@rorix/vue-standards` for `.vue`. Each layer only touches its own files |
| Formatting | ESLint Stylistic in frontmatter and scripts; the Astro VS Code extension formats the template (Stylistic's JSX rules are off in `.astro`) |
| In `.astro` | `no-undef` and the five `no-unsafe-*` rules off: typescript-eslint can't fully type `Astro` and component props there, and `astro check` covers names |
| tsconfig | `@rorix/astro-standards/tsconfig` = ts-js preset + `astro/tsconfigs/strict`; `@rorix/astro-standards/tsconfig/strictest` uses `astro/tsconfigs/strictest` |
| Type check | `standards check` runs `astro check` (`@astrojs/check` is a peer) |
| VS Code | `astro` added to `eslint.validate`; `astro-build.astro-vscode` recommended and formats `.astro` on save |

Accessibility rules come from `eslint-plugin-jsx-a11y-x`, the fork eslint-plugin-astro supports that declares ESLint 10 (the original `eslint-plugin-jsx-a11y` is used instead when it's installed at the project root). eslint-plugin-astro loads it from your project root, so it's a peer.

The `AGENTS.md` that create-astro writes has a code fence without a language; `markdown/fenced-code-language` is off for that one file.

## Options and overrides

Same options as [`@rorix/ts-js-standards`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md#options), plus `islands` and `a11y`:

```js
export default astroStandards(
  { islands: ['react'], rules: { 'react/no-danger': 'error' } },
  { files: ['src/pages/legacy/**/*.astro'], rules: { 'astro/jsx-a11y/alt-text': 'warn' } },
);
```

`create-astro`'s `tsconfig.json` already extends `astro/tsconfigs/strict`; `init` keeps it. To use the preset: `"extends": "@rorix/astro-standards/tsconfig"`.

## FAQ

### How do I lint Astro components and React/Vue islands with one ESLint config?

Use `astroStandards({ islands: ['react', 'vue'] })` from `@rorix/astro-standards`. It applies eslint-plugin-astro for `.astro`, the React rules for `.jsx`/`.tsx`, the Vue rules for `.vue` and typescript-eslint everywhere.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
