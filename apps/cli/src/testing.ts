import { dirname, join } from 'node:path';
import { parse } from 'jsonc-parser';
import type { FsService } from './core/fs.service.js';

/** In-memory FsService for unit tests. Paths are relative to `root`. */
export function memoryFs(files: Record<string, string> = {}, root = '/project'): FsService & { files: Map<string, string> } {
  const map = new Map(Object.entries(files).map(([p, c]) => [join(root, p), c]));
  const dirs = () => new Set([...map.keys()].flatMap(p => [p, dirname(p)]));
  return {
    files: map,
    exists: (p: string) => dirs().has(p),
    readText: (p: string) => map.get(p),
    readJson: <T>(p: string) => (map.has(p) ? (parse(map.get(p) ?? '') as T) : undefined),
    writeText: (p: string, c: string) => {
      map.set(p, c);
    },
  };
}
