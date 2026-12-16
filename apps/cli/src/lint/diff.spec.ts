import { describe, expect, it } from 'vitest';
import { unifiedDiff } from './diff.js';

describe('unifiedDiff', () => {
  it('shows changed lines with context and their position', () => {
    const before = 'a\nb\nconst x = "1"\nc\nd\ne\nf\ng\nconst y = "2"\nh';
    const after = "a\nb\nconst x = '1';\nc\nd\ne\nf\ng\nconst y = '2';\nh";
    expect(unifiedDiff(before, after, 'src/x.ts', 1)).toBe([
      '--- src/x.ts',
      '+++ src/x.ts (fixed)',
      '@@ line 2 @@',
      ' b',
      '-const x = "1"',
      "+const x = '1';",
      ' c',
      '@@ line 8 @@',
      ' g',
      '-const y = "2"',
      "+const y = '2';",
      ' h',
    ].join('\n'));
  });

  it('handles added and removed lines', () => {
    expect(unifiedDiff('a\nb', 'a\nx\nb', 'f', 0)).toBe('--- f\n+++ f (fixed)\n@@ line 2 @@\n+x');
    expect(unifiedDiff('a\nb\nc', 'a\nc', 'f', 0)).toBe('--- f\n+++ f (fixed)\n@@ line 2 @@\n-b');
  });
});
