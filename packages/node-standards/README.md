# @rorix/node-standards

ESLint, TypeScript and formatting standards for Node.js projects, built on eslint-plugin-n and @tsconfig/node24. No Prettier.

Extends [`@rorix/ts-js-standards`](https://www.npmjs.com/package/@rorix/ts-js-standards): everything there applies here too.

## Quick start

```sh
npx @rorix/standards init
```

Or by hand: install `@rorix/node-standards` plus its peer tools and those of `@rorix/ts-js-standards`, then:

```js
// eslint.config.mjs
import { nodeStandards } from '@rorix/node-standards';

export default nodeStandards();
```

```json
// tsconfig.json
{ "extends": "@rorix/node-standards/tsconfig", "include": ["src"] }
```

## What's included

| Area | Default |
|---|---|
| Base | Everything in `@rorix/ts-js-standards` |
| Node | `eslint-plugin-n` `flat/recommended` (ESM or CommonJS from your `package.json` `type`), Node globals |
| TypeScript files | `n/no-missing-import` off: `tsc` already reports missing modules and understands type-only paths |
| tsconfig | ts-js preset + `@tsconfig/node24` (`module: nodenext`, `target: es2024`, `types: ["node"]`) |

`n/no-unsupported-features/*` reads `engines.node` from your `package.json`, so set it.

## Options and overrides

Same options as [`@rorix/ts-js-standards`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md#options). For example:

```js
export default nodeStandards(
  { rules: { 'n/no-process-exit': 'warn' } },
  { files: ['scripts/**'], rules: { 'n/no-process-exit': 'off' } },
);
```

## FAQ

### How do I lint a Node.js project with ESLint flat config and TypeScript?

Use `nodeStandards()` from `@rorix/node-standards`, which combines typescript-eslint's type-checked presets with eslint-plugin-n.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
