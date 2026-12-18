import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Tools always come from the consuming project (its pinned versions), never from the CLI bundle.
 * Returns undefined when the project doesn't have the module installed.
 */
export function resolveFromProject(cwd: string, specifier: string): string | undefined {
  try {
    return createRequire(join(cwd, 'package.json')).resolve(specifier);
  }
  catch {
    return undefined;
  }
}

export async function importFromProject<T>(cwd: string, specifier: string): Promise<T> {
  const path = resolveFromProject(cwd, specifier);
  if (!path) throw new Error(`"${specifier}" isn't installed in this project (${cwd}). Fix: run \`npx @rorix/standards init\`.`);
  return (await import(pathToFileURL(path).href)) as T;
}
