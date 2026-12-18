# Angular standards: `@rorix/standards/angular`

> Reference for the Angular config in [`@rorix/standards`](https://www.npmjs.com/package/@rorix/standards). This folder is its source; it isn't published on its own. Install `@rorix/standards` (`npx @rorix/standards init`).

ESLint, TypeScript and formatting standards for Angular, built on angular-eslint (TypeScript and HTML templates) and Angular strict mode. No Prettier.

Extends [`@rorix/standards/ts-js`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md): everything there applies to your `.ts` files too.

## Quick start

In a project made with `ng new`:

```sh
npx @rorix/standards init --fix
npx @rorix/standards check
```

```js
// eslint.config.mjs
import { angularStandards } from '@rorix/standards/angular';

export default angularStandards();
```

`init` adds `"extends": "@rorix/standards/angular/tsconfig"` to the root `tsconfig.json` (which `tsconfig.app.json` and `tsconfig.spec.json` extend), and sets `typecheck` to `ngc` for each of them.

## What's included

| Area | Default |
|---|---|
| Base | Everything in `@rorix/standards/ts-js` |
| TypeScript | angular-eslint `tsRecommended`, as `ng add angular-eslint` sets it up |
| Selectors | Components `app-*` (kebab-case), directives `app*` (camelCase), like `ng new` |
| Templates | angular-eslint `templateRecommended` + `templateAccessibility` (off with `a11y: false`), for `.html` files and inline `template:` strings |
| tsconfig | ts-js preset + the `ng new` options (`module: preserve`, `importHelpers`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`) + Angular strict mode (`strictTemplates`, `strictInjectionParameters`, `strictInputAccessModifiers`) |
| Type check | `npx @rorix/standards check` runs `ngc -p <tsconfig> --noEmit` for the app and spec configs, which also type-checks templates |
| VS Code | `Angular.ng-template` recommended |

### Formatting templates

TypeScript is formatted by ESLint Stylistic. Templates are **not** formatted on save: VS Code's built-in HTML formatter flattens Angular control flow (`@if`, `@for`, `@defer`) by pulling their content back to the block's level, so the package's VS Code settings turn it off for `.html`. EditorConfig and angular-eslint's template rules keep templates consistent instead.

`verbatimModuleSyntax` stays off, like the `ng new` scaffold, which imports types such as `ApplicationConfig` without `import type`.

## Options and overrides

Same options as [`@rorix/standards/ts-js`](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/packages/ts-js-standards/README.md#options), plus `a11y`. Custom selector prefix:

```js
export default angularStandards({
  rules: {
    '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'acme', style: 'kebab-case' }],
    '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'acme', style: 'camelCase' }],
  },
});
```

## FAQ

### How do I lint Angular templates with ESLint flat config?

Use `angularStandards()` from `@rorix/standards/angular`: it lints `.html` templates and inline `template:` strings with angular-eslint's template parser, including the accessibility rules.

## License

[MIT](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/blob/main/LICENSE) © Rorix
