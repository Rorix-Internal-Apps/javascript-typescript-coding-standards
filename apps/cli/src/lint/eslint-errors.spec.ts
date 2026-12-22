import { describe, expect, it } from 'vitest';
import type { ESLint } from 'eslint';
import { explainEslintError, grouped } from './eslint-runner.service.js';

describe('explainEslintError', () => {
  it('names the missing package and the likely wrong-technology cause', () => {
    const e = explainEslintError(new Error("Cannot find module 'next/dist/compiled/babel/eslint-parser'\nRequire stack: ..."));
    expect(e.message).toContain('ESLint needs "next", which isn\'t installed in this project.');
    expect(e.message).toContain('Fix: if your project uses "next", run `npx @rorix/standards init`');
    expect(e.message).toContain('If it doesn\'t, the wrong technology was chosen');
    expect(explainEslintError(new Error("Cannot find package '@nuxt/eslint-config' imported from x")).message).toContain('"@nuxt/eslint-config"');
  });

  it('says an old ESLint is too old, and how to update it', () => {
    const e = explainEslintError(new Error('Invalid Options:\n- Unknown options: applySuppressions'));
    expect(e.message).toBe("This project's ESLint is too old for these standards (Invalid Options: - Unknown options: applySuppressions). Fix: run `npx @rorix/standards init`, which updates it.");
  });

  it('keeps any other ESLint error and adds a fix', () => {
    const e = explainEslintError(new Error('Config (unnamed): Key "rules": bad'));
    expect(e.message).toMatch(/^ESLint stopped with an error: Config \(unnamed\): Key "rules": bad\nFix: /);
  });
});

describe('grouped', () => {
  it('summarises many problems by rule and by file, worst first, with the next steps', () => {
    const eslint = { getRulesMetaForResults: () => ({}) } as unknown as ESLint;
    const result = (file: string, rules: string[]) => ({ filePath: `/p/${file}`, messages: rules.map(ruleId => ({ ruleId })) }) as unknown as ESLint.LintResult;
    const text = grouped(eslint, [result('a.ts', ['no-eval']), result('b.ts', ['no-eval', 'semi', 'no-eval'])], '/p', 4);
    expect(text).toContain('4 problems, too many to list one by one');
    expect(text.indexOf('no-eval: 3')).toBeLessThan(text.indexOf('semi: 1'));
    expect(text.indexOf('b.ts: 3')).toBeLessThan(text.indexOf('a.ts: 1'));
    expect(text).toContain('check --all > eslint-report.txt');
  });
});
