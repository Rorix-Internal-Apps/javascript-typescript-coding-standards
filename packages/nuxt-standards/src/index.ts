import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createConfigForNuxt } from '@nuxt/eslint-config/flat';
import { finalize, protectedRules as parentProtected, resolveOptions, type ResolvedOptions, type StandardsOptions, scoped, vueLayer, withoutPlugins, withVueFiles } from '@rorix/vue-standards';
import type { Linter } from 'eslint';

// Each layer re-exports its parent, so child packages only depend on their direct parent.
export * from '@rorix/vue-standards';

/** Rules `standards check` warns about when a project turns them off. */
export const protectedRules: string[] = [...parentProtected];

/** Plugins Nuxt's config registers itself; our rules use Nuxt's objects for them (flat config refuses duplicates). */
export const NUXT_PLUGINS = ['@typescript-eslint', 'vue', 'import', 'nuxt'];

/** The vue layer without the plugins Nuxt registers. Formatting stays ours: keep Nuxt's `stylistic` feature off. */
export function nuxtLayer(o: ResolvedOptions): Linter.Config[] {
  return withoutPlugins(vueLayer(o), NUXT_PLUGINS);
}

/**
 * Config items to pass to Nuxt's `withNuxt(...)` (from `.nuxt/eslint.config.mjs`).
 * Order (later wins): Nuxt's config → our base → Vue layer → `options.rules` → `extra` blocks.
 */
export function nuxtStandards(options: StandardsOptions = {}, ...extra: Linter.Config[]): Linter.Config[] {
  const o = withVueFiles(resolveOptions(options));
  return finalize(o, nuxtLayer(o), extra);
}

/** Nuxt's path-specific choices (e.g. `nuxt/pages`: single-word page names are fine) win over our layers. */
function pathChoicesLast(configs: Linter.Config[]): Linter.Config[] {
  const generic = (glob: unknown) => typeof glob === 'string' && /^(\*\*\/)?\*\./.test(glob);
  const isPathChoice = (c: Linter.Config) => !!c.name?.startsWith('nuxt/') && !!c.files?.length && !c.files.every(generic);
  const lastOurs = configs.findLastIndex(c => c.name?.startsWith('@rorix/'));
  const moved = configs.filter(isPathChoice);
  const rest = configs.filter(c => !isPathChoice(c));
  const at = rest.findLastIndex(c => c.name?.startsWith('@rorix/'));
  return lastOurs < 0 ? configs : [...rest.slice(0, at + 1), ...moved, ...rest.slice(at + 1)];
}

type WithNuxt = (...configs: Linter.Config[]) => PromiseLike<Linter.Config[]>;

/**
 * The whole ESLint config for a Nuxt project: Nuxt's generated `withNuxt` (from `nuxt prepare`) plus our items.
 * Without a prepared `.nuxt` folder (e.g. CI that skips postinstall), falls back to `createConfigForNuxt`
 * from @nuxt/eslint-config with Nuxt's default directories, and lints without type information
 * (Nuxt's tsconfig points into .nuxt/).
 */
export async function withNuxtStandards(options: StandardsOptions = {}, ...extra: Linter.Config[]): Promise<Linter.Config[]> {
  const root = options.tsconfigRootDir ?? process.cwd();
  const generated = join(root, '.nuxt', 'eslint.config.mjs');
  const prepared = existsSync(generated);
  if (!prepared && options.typeChecked !== false) {
    // Nuxt's tsconfig points into .nuxt/, so without it there is no type information to lint with.
    console.warn('@rorix/nuxt-standards: no prepared .nuxt folder, so linting without type information. Run `nuxt prepare` first for the full checks.');
    options = { ...options, typeChecked: false };
  }
  const withNuxt: WithNuxt = prepared
    ? ((await import(pathToFileURL(generated).href)) as { default: WithNuxt }).default
    : (...configs) => createConfigForNuxt({ features: { stylistic: false } }, ...(configs as never[]));
  const stylisticError = new Error('Nuxt registers ESLint Stylistic too: set `eslint: { config: { stylistic: false } }` in nuxt.config, because formatting comes from @rorix/nuxt-standards.');
  let configs: Linter.Config[];
  try {
    configs = await withNuxt(...nuxtStandards(options, ...extra));
  }
  catch (error) {
    throw error instanceof Error && error.message.includes('"@stylistic"') ? stylisticError : error;
  }
  if (configs.some(c => c.plugins?.['@stylistic'] && c.name !== '@rorix/ts-js/stylistic')) throw stylisticError;
  // Some Nuxt items set JS rules without `files`; scope them to code, so they don't run on Markdown or YAML.
  const { files } = withVueFiles(resolveOptions(options));
  return pathChoicesLast(configs.map(c => (c.name?.startsWith('nuxt/') ? (scoped(files, [c])[0] ?? c) : c)));
}
