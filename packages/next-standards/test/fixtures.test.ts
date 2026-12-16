import { describe, expect, it } from 'vitest';
import { lintFixtures } from '../../../tests/lint-fixtures.js';
import { nextStandards } from '../src/index.js';

describe('next fixtures', () => {
  it('valid files pass and invalid files fire exactly their expected rules', async () => {
    const r = await lintFixtures('next', tsconfigRootDir => nextStandards({ tsconfigRootDir }));
    expect(r.validFiles).toBeGreaterThan(0);
    expect(r.valid).toEqual([]);
    expect(r.invalid.length).toBeGreaterThan(0);
    for (const f of r.invalid) expect({ file: f.file, fired: f.fired }).toEqual({ file: f.file, fired: f.expected });
  });
});
