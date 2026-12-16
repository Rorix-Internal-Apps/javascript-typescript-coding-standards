# @rorix/react-standards

ESLint, TypeScript and formatting standards for React projects, built on eslint-plugin-react, react-hooks (React Compiler rules) and jsx-a11y. No Prettier.

Extends [`@rorix/ts-js-standards`](https://www.npmjs.com/package/@rorix/ts-js-standards): everything there applies here too.

## Quick start

In a React project (for example one made with `npm create vite@latest -- --template react-ts`):

```sh
npx @rorix/standards init --fix
npx @rorix/standards check
```

`--fix` applies the formatting to your code once (quotes, semicolons, JSX layout). Leave it out to review first, then run `standards fix`.

```js
// eslint.config.mjs
import { reactStandards } from '@rorix/react-standards';

export default reactStandards();
```

## What's included

| Area | Default |
|---|---|
| Base | Everything in `@rorix/ts-js-standards` |
| React | `eslint-plugin-react` `recommended` + `jsx-runtime` (no `import React` needed) |
| Hooks | `eslint-plugin-react-hooks` `recommended`, including the React Compiler rules; `rules-of-hooks` is protected |
| Accessibility | `eslint-plugin-jsx-a11y` `recommended` (`strict` with `strict: true`; off with `a11y: false`) |
| Formatting | ESLint Stylistic with JSX rules |
| TypeScript files | `react/prop-types` off (TypeScript checks props) |
| Globals | browser |
| tsconfig | ts-js preset + `jsx: react-jsx`, DOM libs |

The React plugins ship as dependencies of this package, not peers, like `eslint-config-next` does: eslint-plugin-react and jsx-a11y don't declare ESLint 10 yet, and npm refuses peers with that conflict. They work on ESLint 10; the React version is read from your `node_modules`, because the plugin's own `version: 'detect'` doesn't.

### Vite projects

Vite's `tsconfig.json` only references `tsconfig.app.json` and `tsconfig.node.json`; `init` adds `extends` to `tsconfig.app.json`, and `standards check` type-checks with `tsc -b`. Vite now scaffolds TypeScript 7, which typescript-eslint doesn't support yet, so `init` installs TypeScript 6.0 (same language, with the API linters need) and says so.

## Options and overrides

Same options as [`@rorix/ts-js-standards`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md#options), plus `a11y`:

```js
export default reactStandards(
  { a11y: true, rules: { 'react/no-danger': 'error' } },
  { files: ['src/legacy/**'], rules: { 'react-hooks/exhaustive-deps': 'warn' } },
);
```

## FAQ

### How do I set up ESLint flat config for React with TypeScript?

Use `reactStandards()` from `@rorix/react-standards`. It combines typescript-eslint's type-checked presets with the React, Hooks and accessibility plugins and formatting rules.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
