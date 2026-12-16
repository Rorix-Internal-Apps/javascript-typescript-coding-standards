import { dirname, join } from 'node:path';
import { parse } from 'jsonc-parser';
import type { FsService } from './core/fs.service.js';

/** In-memory FsService for unit tests. Paths are relative to `root`. */
export function memoryFs(files: Record<string, string> = {}, root = '/project'): FsService & { files: Map<string, string> } {
  const map = new Map(Object.entries(files).map(([p, c]) => [join(root, p), c]));
  const dirs = () => new Set([...map.keys()].flatMap(p => [p, dirname(p)]));
  const exists = (p: string) => dirs().has(p);
  return {
    files: map,
    findUp: (cwd: string, rel: string) => {
      for (let dir = cwd; ; dir = dirname(dir)) {
        if (exists(join(dir, rel))) return join(dir, rel);
        if (dirname(dir) === dir) return undefined;
      }
    },
    exists,
    readText: (p: string) => map.get(p),
    listDirs: (p: string) => [...new Set([...map.keys()]
      .filter(f => f.startsWith(`${p}/`))
      .map(f => f.slice(p.length + 1).split('/'))
      .filter(parts => parts.length > 1)
      .map(parts => parts[0] ?? ''))]
      .filter(n => n !== 'node_modules' && !n.startsWith('.')),
    readJson: <T>(p: string) => (map.has(p) ? (parse(map.get(p) ?? '') as T) : undefined),
    writeText: (p: string, c: string) => {
      map.set(p, c);
    },
  };
}
