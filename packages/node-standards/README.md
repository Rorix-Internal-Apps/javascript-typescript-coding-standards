# Node.js standards: `@rorix/standards/node`

> Reference for the Node.js config in [`@rorix/standards`](https://www.npmjs.com/package/@rorix/standards). This folder is its source; it isn't published on its own. Install `@rorix/standards` (`npx @rorix/standards init`).

ESLint, TypeScript and formatting standards for Node.js projects, built on eslint-plugin-n and @tsconfig/node24. No Prettier.

Extends [`@rorix/standards/ts-js`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md): everything there applies here too.

## Quick start

```sh
npx @rorix/standards init
```

Or by hand: install `@rorix/standards` plus the Node.js tools (listed under `standards.tools.node` in its `package.json`), then:

```js
// eslint.config.mjs
import { nodeStandards } from '@rorix/standards/node';

export default nodeStandards();
```

```json
// tsconfig.json
{ "extends": "@rorix/standards/node/tsconfig", "include": ["src"] }
```

## What's included

| Area | Default |
|---|---|
| Base | Everything in `@rorix/standards/ts-js` |
| Node | `eslint-plugin-n` `flat/recommended` (ESM or CommonJS from your `package.json` `type`), Node globals |
| TypeScript files | `n/no-missing-import` off: `tsc` already reports missing modules and understands type-only paths |
| tsconfig | ts-js preset + `@tsconfig/node24` (`module: nodenext`, `target: es2024`, `types: ["node"]`) |

`n/no-unsupported-features/*` reads `engines.node` from your `package.json`, so set it.

## Options and overrides

Same options as [`@rorix/standards/ts-js`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md#options). For example:

```js
export default nodeStandards(
  { rules: { 'n/no-process-exit': 'warn' } },
  { files: ['scripts/**'], rules: { 'n/no-process-exit': 'off' } },
);
```

## FAQ

### How do I lint a Node.js project with ESLint flat config and TypeScript?

Use `nodeStandards()` from `@rorix/standards/node`, which combines typescript-eslint's type-checked presets with eslint-plugin-n.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
