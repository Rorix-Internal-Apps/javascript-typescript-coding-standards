import { finalize, protectedRules as parentProtected, resolveOptions, type ResolvedOptions, scoped, type StandardsOptions, tsJsLayer } from '@rorix/ts-js-standards';
import { configureVueProject, defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript';
import type { Linter } from 'eslint';
import vue from 'eslint-plugin-vue';

// Each layer re-exports its parent, so child packages only depend on their direct parent.
export * from '@rorix/ts-js-standards';

/** Rules `standards check` warns about when a project turns them off. */
export const protectedRules: string[] = [...parentProtected, 'vue/no-v-text-v-html-on-component'];

export const VUE_FILES = ['**/*.vue'];

/**
 * The Vue parts of @vue/eslint-config-typescript: TypeScript inside `.vue` files, the project service for
 * them, type-aware rules off for SFCs without `<script lang="ts">` (it scans the project for those), and
 * the `no-unsafe-*` rules that misfire on idiomatic Vue code. typescript-eslint itself comes from our base.
 */
function vueTypescript(o: ResolvedOptions): Linter.Config[] {
  configureVueProject({ rootDir: o.tsconfigRootDir, scriptLangs: ['ts'] });
  return (defineConfigWithVueTs(o.typeChecked ? vueTsConfigs.recommendedTypeChecked : vueTsConfigs.recommended) as Linter.Config[])
    .filter(c => c.name?.startsWith('@vue/typescript/') === true || (c.name === 'typescript-eslint/disable-type-checked' && c.files?.some(f => String(f).endsWith('.vue'))))
    .map(c => (c.name === 'typescript-eslint/disable-type-checked' ? { ...c, name: '@vue/typescript/skip-type-checking-for-vue-files-without-ts' } : c));
}

/** Options with `.vue` among the code files, so every rule (project rules included) reaches SFCs. */
export const withVueFiles = (o: ResolvedOptions): ResolvedOptions => ({ ...o, files: [...new Set([...o.files, ...VUE_FILES])] });

/** ts-js for `.vue` files too + eslint-plugin-vue `flat/recommended` (template formatting included). */
export function vueLayer(options: ResolvedOptions): Linter.Config[] {
  const o = withVueFiles(options);
  return [
    ...tsJsLayer(o),
    ...scoped(o.files, vue.configs['flat/recommended']),
    ...vueTypescript(o),
    // `<script lang="ts">` is required (vue/block-lang), and vue-tsc reports undefined names better than
    // no-undef, which doesn't know auto-imports (Nuxt, unplugin-auto-import). Same as typescript-eslint for .ts.
    { name: '@rorix/vue/typescript', files: VUE_FILES, rules: { 'no-undef': 'off' } },
    ...(o.stylistic
      ? [{
          name: '@rorix/vue/formatting',
          files: VUE_FILES,
          // Templates use the same indent as the code; <script> is formatted by ESLint Stylistic.
          rules: { 'vue/html-indent': ['error', o.stylistic.indent] },
        } satisfies Linter.Config]
      : []),
  ];
}

/**
 * ESLint flat config for Vue projects.
 * Order (later wins): official presets → our rules → `options.rules` → `extra` blocks.
 */
export function vueStandards(options: StandardsOptions = {}, ...extra: Linter.Config[]): Linter.Config[] {
  const o = withVueFiles(resolveOptions(options));
  return finalize(o, vueLayer(o), extra);
}
