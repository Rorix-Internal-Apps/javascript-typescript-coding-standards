import { describe, expect, it } from 'vitest';
import { eslintFor, expectedRules } from './helpers.js';

const eslint = eslintFor();

describe('ts-js fixtures', () => {
  it('valid files produce no messages', async () => {
    const results = await eslint.lintFiles(['valid']);
    expect(results.length).toBeGreaterThanOrEqual(4);
    const messages = results.flatMap(r => r.messages.map(m => `${r.filePath}: ${m.ruleId ?? 'fatal'} ${m.message}`));
    expect(messages).toEqual([]);
  });

  it('invalid files fire exactly their expected rules', async () => {
    const results = await eslint.lintFiles(['invalid']);
    expect(results.length).toBeGreaterThanOrEqual(7);
    for (const r of results) {
      const fired = [...new Set(r.messages.map(m => m.ruleId ?? `fatal: ${m.message}`))].sort();
      expect({ file: r.filePath, fired }).toEqual({ file: r.filePath, fired: expectedRules(r.filePath) });
    }
  });
});
