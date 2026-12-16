import { describe, expect, it } from 'vitest';
import { lintFixtures } from '../../../tests/lint-fixtures.js';
import { astroStandards } from '../src/index.js';

describe('astro fixtures (with React and Vue islands)', () => {
  it('valid files pass and invalid files fire exactly their expected rules', async () => {
    const r = await lintFixtures('astro', tsconfigRootDir => astroStandards({ tsconfigRootDir, islands: ['react', 'vue'] }));
    expect(r.validFiles).toBeGreaterThanOrEqual(3);
    expect(r.valid).toEqual([]);
    expect(r.invalid.length).toBeGreaterThanOrEqual(6);
    for (const f of r.invalid) expect({ file: f.file, fired: f.fired }).toEqual({ file: f.file, fired: f.expected });
  });
});
