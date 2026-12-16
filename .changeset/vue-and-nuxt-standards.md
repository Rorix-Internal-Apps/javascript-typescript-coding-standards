---
'@rorix/vue-standards': minor
'@rorix/nuxt-standards': minor
'@rorix/ts-js-standards': minor
'@rorix/standards': minor
---

Add `@rorix/vue-standards` and `@rorix/nuxt-standards` (with `withNuxtStandards`, which falls back to `createConfigForNuxt` when `.nuxt` isn't prepared). ts-js: new `withoutPlugins` helper. CLI: Vue and Nuxt setup, vue-tsc and nuxi typecheck, `--force` replaces an ESLint config in place, and an existing tsconfig is never replaced.
