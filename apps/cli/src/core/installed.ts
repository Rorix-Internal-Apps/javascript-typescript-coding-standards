import { join } from 'node:path';
import { type Framework, PACKAGE, type Project } from '../frameworks.js';
import type { FsService } from './fs.service.js';

export interface InstalledPackage {
  version: string;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
  /** `@rorix/standards` only: the tools each framework needs. */
  standards?: { tools: Record<Framework, string[]> };
}

/** node_modules/<name>/package.json, in cwd or a parent (works even when `exports` hides package.json). */
const manifestOf = (fs: FsService, cwd: string, name: string): string | undefined => fs.findUp(cwd, join('node_modules', name, 'package.json'));

export const installed = (fs: FsService, cwd: string, name: string): InstalledPackage | undefined => {
  const manifest = manifestOf(fs, cwd, name);
  return manifest === undefined ? undefined : fs.readJson<InstalledPackage>(manifest);
};

/** A tool's executable in node_modules/.bin, in cwd or a parent (workspace packages use the root's). */
export const binPath = (fs: FsService, cwd: string, bin: string): string | undefined => fs.findUp(cwd, join('node_modules', '.bin', bin));

/**
 * The tools a project needs for its framework (and Astro islands), with the version ranges
 * `@rorix/standards` supports: listed per framework in its package.json (`standards.tools`), ranges from
 * its optional peer dependencies. Empty when the package isn't installed yet.
 */
export function projectTools(fs: FsService, project: Project): Record<string, string> {
  const pkg = installed(fs, project.cwd, PACKAGE);
  const names = new Set([project.framework, ...(project.islands ?? [])].flatMap(f => pkg?.standards?.tools[f] ?? []));
  return Object.fromEntries([...names].map(name => [name, pkg?.peerDependencies?.[name] ?? '*']));
}
