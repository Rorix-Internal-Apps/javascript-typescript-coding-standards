import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { parse } from 'jsonc-parser';

@Injectable()
export class FsService {
  exists(path: string): boolean {
    return existsSync(path);
  }

  readText(path: string): string | undefined {
    return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
  }

  /** Parses JSON with comments and trailing commas (tsconfig, VS Code settings). */
  readJson<T>(path: string): T | undefined {
    const text = this.readText(path);
    return text === undefined ? undefined : (parse(text, [], { allowTrailingComma: true }) as T);
  }

  /** The first `cwd/rel`, `cwd/../rel`, ... that exists (workspace packages use the root's node_modules and lockfile). */
  findUp(cwd: string, rel: string): string | undefined {
    for (let dir = cwd; ; dir = dirname(dir)) {
      if (this.exists(join(dir, rel))) return join(dir, rel);
      if (dirname(dir) === dir) return undefined;
    }
  }

  /** Sub-folders, skipping node_modules and dot-folders; empty when `path` isn't a folder. */
  listDirs(path: string): string[] {
    try {
      return readdirSync(path, { withFileTypes: true }).filter(e => e.isDirectory() && e.name !== 'node_modules' && !e.name.startsWith('.')).map(e => e.name);
    }
    catch {
      return [];
    }
  }

  writeText(path: string, content: string): void {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
}
