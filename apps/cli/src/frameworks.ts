export const FRAMEWORKS = ['ts-js', 'node', 'nest', 'react', 'next', 'vue', 'nuxt', 'angular', 'astro'] as const;
export type Framework = (typeof FRAMEWORKS)[number];
export type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun';
export const PACKAGE_MANAGERS: PackageManager[] = ['pnpm', 'npm', 'yarn', 'bun'];

/** Names shown in the `init` menu. */
export const FRAMEWORK_LABELS: Record<Framework, string> = {
  'ts-js': 'TypeScript / JavaScript',
  'node': 'Node.js',
  'nest': 'NestJS',
  'react': 'React',
  'next': 'Next.js',
  'vue': 'Vue',
  'nuxt': 'Nuxt',
  'angular': 'Angular',
  'astro': 'Astro',
};

/**
 * The package a project of this technology (or Astro island) always has. `init` never picks the technology
 * from it; it only warns when the chosen one is missing (e.g. Next.js picked for a NestJS app).
 * TypeScript/JavaScript and Node.js need none.
 */
const MAIN_PACKAGE: Partial<Record<Framework, string>> = {
  nest: '@nestjs/core',
  react: 'react',
  next: 'next',
  vue: 'vue',
  nuxt: 'nuxt',
  angular: '@angular/core',
  astro: 'astro',
};

/** The main package the chosen technology expects but package.json doesn't list, if any. */
export function missingMainPackage(manifest: { dependencies?: object; devDependencies?: object } | undefined, f: Framework): string | undefined {
  const main = MAIN_PACKAGE[f];
  return main && !(main in { ...manifest?.dependencies, ...manifest?.devDependencies }) ? main : undefined;
}

/** The one published package: the CLI plus every framework's configs. */
export const PACKAGE = '@rorix/standards';

/** Where a framework's config lives inside it: `@rorix/standards/react`, `.../react/tsconfig`, ... */
export const configModule = (f: Framework): string => `${PACKAGE}/${f}`;
export const factoryName = (f: Framework): string => `${f.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())}Standards`;

/** The function a project's eslint.config.* calls: Nuxt's wraps Nuxt's generated config. */
export const configFunction = (f: Framework): string => (f === 'nuxt' ? 'withNuxtStandards' : factoryName(f));

/** UI frameworks an Astro project uses for islands. */
export type Island = 'react' | 'vue';

export interface Project {
  cwd: string;
  /** Astro islands the project uses (chosen in `init`, then read from its ESLint config). */
  islands?: Island[];
  framework: Framework;
  pm: PackageManager;
}

export interface StepResult {
  name: string;
  ok: boolean;
  summary: string;
  details?: string;
  /** A failed check that shouldn't fail the command (shown as `!`). */
  warn?: boolean;
}

/** Exit code for a list of steps: 1 if any non-warning step failed. */
export const exitCode = (results: StepResult[]): number => (results.some(r => !r.ok && !r.warn) ? 1 : 0);

/** Whether `lint` runs ESLint, directly or through `lint:*` scripts (e.g. create-vue's `run-s "lint:*"`). */
export function lintRunsEslint(scripts: Record<string, string> = {}): boolean {
  const lint = scripts.lint;
  if (!lint) return false;
  return lint.includes('eslint') || (lint.includes('lint:*') && Object.entries(scripts).some(([k, v]) => k.startsWith('lint:') && v.includes('eslint')));
}
