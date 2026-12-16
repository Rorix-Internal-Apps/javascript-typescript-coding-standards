import { describe, expect, it } from 'vitest';
import { diffRules, setBy } from './override-report.service.js';

describe('override diff', () => {
  it('finds added, changed and disabled rules', () => {
    const pristine = { 'no-eval': [2], 'no-any': [2], 'quotes': [2, 'single'], 'same': [1], 'unused': [0] };
    const project = { 'no-eval': [0], 'no-any': [1], 'quotes': [2, 'double'], 'same': ['warn'], 'no-console': ['error'] };
    expect(diffRules(pristine, project)).toEqual([
      { rule: 'no-eval', kind: 'disabled', detail: 'off' },
      { rule: 'no-any', kind: 'changed', detail: 'error → warn' },
      { rule: 'quotes', kind: 'changed', detail: 'options changed' },
      { rule: 'no-console', kind: 'added', detail: 'error' },
    ]);
  });

  it('names the config item that set a rule last', () => {
    const configs = [
      { name: '@rorix/ts-js/rules', files: ['**/*.ts'], rules: { 'no-eval': 'error' as const } },
      { name: 'project/rules', files: ['**/*.ts'], rules: { 'no-eval': 'off' as const } },
      { files: ['scripts/**'], rules: { 'no-eval': 'warn' as const } },
    ];
    expect(setBy(configs, 'src/a.ts', 'no-eval')).toBe('project/rules');
    expect(setBy(configs, 'scripts/a.ts', 'no-eval')).toBe('scripts/**');
    expect(setBy(configs, 'src/a.ts', 'other')).toBe('unknown');
  });
});
