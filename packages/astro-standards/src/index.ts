import { finalize, protectedRules as parentProtected, resolveOptions, type ResolvedOptions, scoped, type StandardsOptions, tsJsLayer, typescriptParser, withoutTypes } from '@rorix/ts-js-standards';
import type { Linter } from 'eslint';
import astro from 'eslint-plugin-astro';

// Each layer re-exports its parent, so child packages only depend on their direct parent.
export * from '@rorix/ts-js-standards';

export type Island = 'react' | 'vue';

export interface AstroStandardsOptions extends StandardsOptions {
  /** UI frameworks used for islands: adds the React (`.jsx`/`.tsx`) and Vue (`.vue`) layers. */
  islands?: Island[];
}

/** Rules `standards check` warns about when a project turns them off. */
export const protectedRules: string[] = [...parentProtected];

const ASTRO_FILES = ['**/*.astro'];
/** Client-side <script> blocks, which the Astro processor turns into virtual files. */
const ASTRO_SCRIPTS = ['**/*.astro/*.{js,ts}'];
const REACT_FILES = ['**/*.{jsx,tsx}'];
const VUE_FILES = ['**/*.vue'];

/** The island layers are optional peers: loaded when installed, required only when `islands` names them. */
const tryImport = async <T>(specifier: string): Promise<T | undefined> => {
  try {
    return (await import(specifier)) as T;
  }
  catch {
    return undefined;
  }
};
const react = await tryImport<typeof import('@rorix/react-standards')>('@rorix/react-standards');
const vue = await tryImport<typeof import('@rorix/vue-standards')>('@rorix/vue-standards');

/** Keep the first item of each name: island layers repeat the base layer, which already covers every file. */
const firstByName = (configs: Linter.Config[]): Linter.Config[] => {
  const seen = new Set<string>();
  return configs.filter(c => !c.name || (!seen.has(c.name) && seen.add(c.name)));
};

/**
 * ts-js (for `.astro` files too) + eslint-plugin-astro `recommended` and `jsx-a11y-recommended`,
 * plus the React and Vue layers for islands, each scoped to its own files.
 */
export function astroLayer(options: ResolvedOptions, islands: Island[] = []): Linter.Config[] {
  const files = [...new Set([...options.files, ...ASTRO_FILES, ...(islands.includes('vue') ? VUE_FILES : [])])];
  const o = { ...options, files, jsx: options.jsx || islands.includes('react') };
  if (islands.includes('react') && !react) throw new Error("islands: ['react'] needs the React ESLint plugins (eslint-plugin-react, eslint-plugin-react-hooks, eslint-plugin-jsx-a11y). Run npx @rorix/standards init --framework astro --island react.");
  if (islands.includes('vue') && !vue) throw new Error("islands: ['vue'] needs the Vue ESLint plugins (eslint-plugin-vue, vue-eslint-parser, @vue/eslint-config-typescript). Run npx @rorix/standards init --framework astro --island vue.");
  const a11y = (astro.configs[o.strict ? 'jsx-a11y-strict' : 'jsx-a11y-recommended'])
    .map(c => ({ ...c, name: c.name ?? `astro/jsx-a11y-${o.strict ? 'strict' : 'recommended'}` }));
  const islandItems = [
    ...(react && islands.includes('react') ? react.reactLayer({ ...o, files: REACT_FILES }) : []),
    ...(vue && islands.includes('vue') ? vue.vueLayer({ ...o, files: VUE_FILES }) : []),
  ];
  // Island plugins registered for every file too (same objects), so project rules like `react/...` work anywhere.
  const islandPlugins = Object.assign({}, ...islandItems.map(c => c.plugins ?? {})) as NonNullable<Linter.Config['plugins']>;
  const base = tsJsLayer(o);
  const jsxFormatting = Object.keys(base.find(c => c.name === '@rorix/ts-js/stylistic')?.rules ?? {}).filter(r => r.startsWith('@stylistic/jsx-'));
  return firstByName([
    ...base,
    ...(Object.keys(islandPlugins).length ? [{ name: '@rorix/astro/island-plugins', plugins: islandPlugins }] : []),
    ...islandItems,
    ...scoped(o.files, astro.configs.recommended),
    ...(o.a11y ? scoped(ASTRO_FILES, a11y) : []),
    {
      name: '@rorix/astro/files',
      files: ASTRO_FILES,
      // Frontmatter is TypeScript; astro-eslint-parser hands it to typescript-eslint. It doesn't support the
      // project service and uses `project: true` (the nearest tsconfig) instead, so say that and skip its warning.
      languageOptions: { parserOptions: { parser: typescriptParser, ...(o.typeChecked && { projectService: false, project: true }) } },
      rules: {
        // `astro check` reports undefined names with full type information.
        'no-undef': 'off',
        // The Astro extension formats the template; Stylistic formats the frontmatter and scripts.
        ...Object.fromEntries(jsxFormatting.map(r => [r, 'off'])),
        // typescript-eslint can't fully type `Astro` and component props in .astro files and falls back to `any`
        // (the same limitation @vue/eslint-config-typescript works around for .vue).
        '@typescript-eslint/no-unsafe-argument': 'off',
        '@typescript-eslint/no-unsafe-assignment': 'off',
        '@typescript-eslint/no-unsafe-call': 'off',
        '@typescript-eslint/no-unsafe-member-access': 'off',
        '@typescript-eslint/no-unsafe-return': 'off',
      },
    },
    {
      name: '@rorix/astro/scaffold-agents-md',
      files: ['AGENTS.md'],
      // The AGENTS.md that create-astro generates has a code fence without a language.
      rules: { 'markdown/fenced-code-language': 'off' },
    },
    // Script blocks are virtual files, outside every tsconfig.
    ...(o.typeChecked ? [withoutTypes('@rorix/astro/scripts-without-types', ASTRO_SCRIPTS)] : []),
  ]);
}

/**
 * ESLint flat config for Astro projects (with optional React and Vue islands).
 * Order (later wins): official presets → our rules → `options.rules` → `extra` blocks.
 */
export function astroStandards(options: AstroStandardsOptions = {}, ...extra: Linter.Config[]): Linter.Config[] {
  const { islands = [], ...rest } = options;
  const resolved = resolveOptions(rest);
  const o = { ...resolved, files: [...new Set([...resolved.files, ...ASTRO_FILES, ...(islands.includes('vue') ? VUE_FILES : [])])] };
  return finalize(o, astroLayer(o, islands), extra);
}
