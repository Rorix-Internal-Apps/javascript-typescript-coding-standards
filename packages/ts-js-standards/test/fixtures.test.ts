import { describe, expect, it } from 'vitest';
import { lintFixtures } from '../../../tests/lint-fixtures.js';
import { tsJsStandards } from '../src/index.js';

describe('ts-js fixtures', () => {
  it('valid files pass and invalid files fire exactly their expected rules', async () => {
    const r = await lintFixtures('ts-js', tsconfigRootDir => tsJsStandards({ tsconfigRootDir }));
    expect(r.validFiles).toBeGreaterThanOrEqual(4);
    expect(r.valid).toEqual([]);
    expect(r.invalid.length).toBeGreaterThanOrEqual(7);
    for (const f of r.invalid) expect({ file: f.file, fired: f.fired }).toEqual({ file: f.file, fired: f.expected });
  });
});
