import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FRAMEWORKS, type Framework } from '../frameworks.js';

interface Manifest {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  standards?: { tools: Record<Framework, string[]> };
}
const read = (path: string): Manifest => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as Manifest;
const cli = read('../../package.json');
const internal = (f: Framework) => read(`../../../../packages/${f}-standards/package.json`);
const parent = (f: Framework) => Object.keys(internal(f).dependencies ?? {}).map(d => /^@rorix\/(.+)-standards$/.exec(d)?.[1]).find(Boolean) as Framework | undefined;
/** What a framework's internal package (and its parent layers) imports: their dependencies and peers, minus our own layers and the bundled `globals`. */
function needs(f: Framework): Record<string, string> {
  const own = Object.entries({ ...internal(f).dependencies, ...internal(f).peerDependencies }).filter(([n]) => !n.startsWith('@rorix/') && n !== 'globals');
  const up = parent(f);
  return { ...(up ? needs(up) : {}), ...Object.fromEntries(own) };
}

describe('@rorix/standards tool list', () => {
  it.each(FRAMEWORKS)('%s: standards.tools and peer ranges match the internal packages', (f) => {
    const expected = needs(f);
    expect([...(cli.standards?.tools[f] ?? [])].sort()).toEqual(Object.keys(expected).sort());
    for (const [name, range] of Object.entries(expected)) expect(cli.peerDependencies?.[name], name).toBe(range);
  });
});
