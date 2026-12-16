# @rorix/next-standards

ESLint, TypeScript and formatting standards for Next.js, built on the official Next.js config (eslint-config-next). No Prettier.

Extends [`@rorix/react-standards`](https://www.npmjs.com/package/@rorix/react-standards) and [`@rorix/ts-js-standards`](https://www.npmjs.com/package/@rorix/ts-js-standards).

## Quick start

In a project made with `create-next-app`:

```sh
npx @rorix/standards init --force --fix
npx @rorix/standards check
```

`--force` replaces the `eslint.config.mjs` that create-next-app wrote (you see a diff and confirm first, unless `--yes`). `--fix` applies the formatting to your code once: create-next-app writes double quotes, the standard is single quotes.

```js
// eslint.config.mjs
import { nextStandards } from '@rorix/next-standards';

export default nextStandards();
```

## What's included

| Area | Default |
|---|---|
| Base | Everything in `@rorix/react-standards` and `@rorix/ts-js-standards` |
| Next.js | `eslint-config-next/core-web-vitals`, including `@next/next` rules, `import` rules and Next's ignores (`.next/`, `out/`, `build/`, `next-env.d.ts`) |
| Next's TypeScript choices | `no-unused-vars` and `no-unused-expressions` as warnings (from `eslint-config-next/typescript`) |
| Precedence | Next's own rule choices win over the React layer (e.g. `react/no-unknown-property` off for styled-jsx) |
| tsconfig | react preset + the create-next-app options (`allowJs`, `noEmit`, `moduleResolution: bundler`, the `next` plugin) |

How it composes with eslint-config-next:

- Next registers its own copies of the `react`, `react-hooks`, `jsx-a11y` and `import` plugins. Flat config refuses one plugin name with two objects, so our React rules use Next's plugin objects instead of registering their own.
- Next's Babel parser is dropped: typescript-eslint parses every file, so type-aware rules work.
- Next sets `react.version: 'detect'`, which crashes eslint-plugin-react on ESLint 10; the real version from `node_modules` is used instead.

## Options and overrides

Same options as [`@rorix/react-standards`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/react-standards/README.md#options-and-overrides):

```js
export default nextStandards(
  { ignores: ['public/vendor/**'], rules: { '@next/next/no-img-element': 'off' } },
);
```

## FAQ

### How do I set up ESLint flat config for Next.js 16?

Install `@rorix/next-standards` (or run `npx @rorix/standards init`) and export `nextStandards()` from `eslint.config.mjs`. It builds on `eslint-config-next`.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
