# NestJS standards: `@rorix/standards/nest`

> Reference for the NestJS config in [`@rorix/standards`](https://www.npmjs.com/package/@rorix/standards). This folder is its source; it isn't published on its own. Install `@rorix/standards` (`npx @rorix/standards init`).

ESLint, TypeScript and formatting standards for NestJS projects, matching the official `nest new` setup. No Prettier.

Extends [`@rorix/standards/node`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/node-standards/README.md) and [`@rorix/standards/ts-js`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md).

## Quick start

In a project made with `nest new`:

```sh
npx @rorix/standards init
npx @rorix/standards check
```

`init` adds `extends` to your existing `tsconfig.json` (your options still win) and keeps your scripts. It warns when your `lint` script still runs oxlint or when a Prettier config is left over. Change `lint` to `eslint .` and remove Prettier when you're ready.

```js
// eslint.config.mjs
import { nestStandards } from '@rorix/standards/nest';

export default nestStandards();
```

## What's included

| Area | Default |
|---|---|
| Base | Everything in `@rorix/standards/node` and `@rorix/standards/ts-js` |
| Classes | `@typescript-eslint/no-extraneous-class` with `allowWithDecorator` (empty `@Module()` classes are fine) |
| Same as `nest new` | `no-explicit-any` off, `no-floating-promises` error |
| Scaffold README | `markdown/no-unused-definitions` off for the root `README.md` (the generated one has unused links) |
| tsconfig | node preset + the scaffold's `module`/`moduleResolution: nodenext`, decorators with metadata, `isolatedModules`, `strictPropertyInitialization: false`, `verbatimModuleSyntax: false` |

Never `import type` a class you inject: Nest reads constructor parameter types at run time.

## Options and overrides

Same options as [`@rorix/standards/ts-js`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md#options):

```js
export default nestStandards(
  { strict: true, rules: { '@typescript-eslint/no-explicit-any': 'warn' } },
  { files: ['src/database/seed.ts'], rules: { 'no-console': 'off' } },
);
```

## FAQ

### How do I lint a NestJS project with typescript-eslint?

Use `nestStandards()` from `@rorix/standards/nest`. The current `nest new` scaffold uses oxlint; this config gives you typescript-eslint's type-checked rules with the same choices, plus formatting, Markdown and YAML.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
