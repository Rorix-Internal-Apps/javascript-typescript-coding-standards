import { stripVTControlCharacters } from 'node:util';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoggerService } from './logger.service.js';

describe('LoggerService.task', () => {
  afterEach(() => vi.restoreAllMocks());

  it('numbers the steps with a percentage, says when each ends, and rethrows a failure', async () => {
    const lines: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((line: string) => lines.push(stripVTControlCharacters(line)));
    const log = new LoggerService();
    log.steps(2);
    expect(await log.task('Installing', () => Promise.resolve(42), { done: 'Installed' })).toBe(42);
    await expect(log.task('Checking', () => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    expect(lines).toEqual([
      '[1/2 · 50%] … Installing',
      '[1/2 · 50%] ✔ Installed (0s)',
      '[2/2 · 100%] … Checking',
      '[2/2 · 100%] ✖ Checking: failed (0s)',
    ]);
  });
});
