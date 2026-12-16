// expect: no-eval, no-new-func, @typescript-eslint/no-implied-eval
export const a: unknown = eval('1 + 1');
export const b = new Function('return 1');
