import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { eslintFor, fixtures } from './helpers.js';

// A plugin upgrade that changes rules shows up here as a reviewable snapshot diff.
describe('resolved rule snapshot', () => {
  it.each(['valid/user.ts', 'valid/config.mjs', 'valid/README.md', 'valid/settings.yml'])('%s', async (file) => {
    const config = (await eslintFor().calculateConfigForFile(join(fixtures, file))) as { rules: Record<string, unknown> };
    expect(Object.fromEntries(Object.entries(config.rules).sort(([a], [b]) => a.localeCompare(b)))).toMatchSnapshot();
  });
});
