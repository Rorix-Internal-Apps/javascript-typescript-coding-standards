import { describe, expect, it } from 'vitest';
import { lintFixtures } from '../../../tests/lint-fixtures.js';
import { angularStandards } from '../src/index.js';

describe('angular fixtures', () => {
  it('valid files pass and invalid files fire exactly their expected rules', async () => {
    const r = await lintFixtures('angular', tsconfigRootDir => angularStandards({ tsconfigRootDir }));
    expect(r.validFiles).toBeGreaterThan(0);
    expect(r.valid).toEqual([]);
    expect(r.invalid.length).toBeGreaterThan(0);
    for (const f of r.invalid) expect({ file: f.file, fired: f.fired }).toEqual({ file: f.file, fired: f.expected });
  });
});
