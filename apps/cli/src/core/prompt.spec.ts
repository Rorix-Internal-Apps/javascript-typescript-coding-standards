import { describe, expect, it } from 'vitest';
import { pickIndex } from './prompt.service.js';

describe('pickIndex', () => {
  it('keeps the default on Enter', () => {
    expect(pickIndex('', 9, 3)).toBe(3);
    expect(pickIndex('  ', 9, 3)).toBe(3);
  });

  it('turns 1..count into a 0-based index', () => {
    expect(pickIndex('1', 9, 3)).toBe(0);
    expect(pickIndex(' 9 ', 9, 3)).toBe(8);
  });

  it('has no answer for Enter without a default', () => {
    expect(pickIndex('', 9)).toBeUndefined();
    expect(pickIndex('2', 9)).toBe(1);
  });

  it('rejects anything else', () => {
    for (const answer of ['0', '10', '-1', '2.5', 'vue', '1e0x']) expect(pickIndex(answer, 9, 3)).toBeUndefined();
  });
});
