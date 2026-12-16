import { join, matchesGlob, relative } from 'node:path';
import { Injectable } from '@nestjs/common';
import { FsService } from '../core/fs.service.js';
import { ESLINT_CONFIG_FILES } from '../templates/template.service.js';

/** Workspace packages: pnpm-workspace.yaml `packages`, or package.json `workspaces` (npm, Yarn, Bun). */
@Injectable()
export class WorkspacesService {
  constructor(private readonly fs: FsService) {}

  patterns(root: string): string[] {
    const yaml = this.fs.readText(join(root, 'pnpm-workspace.yaml'));
    if (yaml) {
      // The `packages:` list: indented `- 'glob'` lines right after it.
      const block = /^packages:\s*\n((?:[ \t]+-.*\n?|[ \t]*#.*\n?)*)/m.exec(yaml)?.[1] ?? '';
      return [...block.matchAll(/^[ \t]+-\s*['"]?([^'"\n#]+?)['"]?\s*(?:#.*)?$/gm)].map(m => m[1] ?? '').filter(Boolean);
    }
    const workspaces = this.fs.readJson<{ workspaces?: string[] | { packages?: string[] } }>(join(root, 'package.json'))?.workspaces;
    return Array.isArray(workspaces) ? workspaces : (workspaces?.packages ?? []);
  }

  /** Folders of the workspace packages under `root` (with a package.json), sorted. */
  packages(root: string): string[] {
    const patterns = this.patterns(root).map(p => p.replace(/^\.\//, '').replace(/\/$/, ''));
    const exclude = patterns.filter(p => p.startsWith('!')).map(p => p.slice(1));
    const found = new Set<string>();
    for (const pattern of patterns.filter(p => !p.startsWith('!'))) {
      const segments = pattern.split('/');
      const firstGlob = segments.findIndex(s => s.includes('*'));
      if (firstGlob < 0) {
        if (this.fs.exists(join(root, pattern, 'package.json'))) found.add(pattern);
        continue;
      }
      // Walk from the fixed part: one level per glob segment, every level for `**`.
      const maxDepth = pattern.includes('**') ? Infinity : segments.length - firstGlob;
      const walk = (rel: string, depth: number): void => {
        if (depth > 0 && matchesGlob(rel, pattern) && this.fs.exists(join(root, rel, 'package.json'))) found.add(rel);
        if (depth >= maxDepth) return;
        for (const name of this.fs.listDirs(join(root, rel))) walk(rel ? `${rel}/${name}` : name, depth + 1);
      };
      walk(segments.slice(0, firstGlob).join('/'), 0);
    }
    return [...found].filter(rel => !exclude.some(p => matchesGlob(rel, p))).sort().map(rel => join(root, rel));
  }

  /**
   * Where commands run: a workspace root without its own ESLint config runs per package; otherwise the
   * folder itself (a root config already lints the whole repo).
   */
  targets(cwd: string): string[] {
    if (ESLINT_CONFIG_FILES.some(f => this.fs.exists(join(cwd, f)))) return [cwd];
    const packages = this.packages(cwd);
    return packages.length ? packages : [cwd];
  }

  label(root: string, dir: string): string {
    return relative(root, dir) || '.';
  }
}
