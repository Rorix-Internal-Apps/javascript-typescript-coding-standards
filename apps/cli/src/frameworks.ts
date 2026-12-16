export const FRAMEWORKS = ['ts-js', 'node', 'nest', 'react', 'next', 'vue', 'nuxt', 'angular', 'astro'] as const;
export type Framework = (typeof FRAMEWORKS)[number];
export type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun';
export const PACKAGE_MANAGERS: PackageManager[] = ['pnpm', 'npm', 'yarn', 'bun'];

/** Each standards package extends its parent's. */
export const PARENT: Record<Framework, Framework | null> = {
  'ts-js': null,
  'node': 'ts-js',
  'nest': 'node',
  'react': 'ts-js',
  'next': 'react',
  'vue': 'ts-js',
  'nuxt': 'vue',
  'angular': 'ts-js',
  'astro': 'ts-js',
};

/** Frameworks whose standards package exists. Grows phase by phase. */
export const AVAILABLE: ReadonlySet<Framework> = new Set<Framework>(['ts-js', 'node', 'nest', 'react', 'next', 'vue', 'nuxt', 'angular']);

export const packageName = (f: Framework): string => `@rorix/${f}-standards`;
export const factoryName = (f: Framework): string => `${f.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())}Standards`;

/** The nearest framework (itself or an ancestor) that has a published package. */
export function nearestAvailable(f: Framework): Framework {
  let current: Framework | null = f;
  while (current && !AVAILABLE.has(current)) current = PARENT[current];
  return current ?? 'ts-js';
}

export interface Project {
  cwd: string;
  /** What the project looks like. */
  detected: Framework;
  /** The standards package we use (nearest available). */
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
