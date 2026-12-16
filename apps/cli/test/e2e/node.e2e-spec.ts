import { describe, expect, it } from 'vitest';
import { packageArgs, readJson, tempProject } from './helpers.js';

describe('standards CLI on a Node.js project', () => {
  const { ctx, run } = tempProject('standards-node-', {
    'package.json': { name: 'service', private: true, type: 'module', engines: { node: '>=22.13' }, devDependencies: { '@types/node': '^24.0.0' } },
    'src/main.ts': "import { readFile } from 'node:fs/promises';\n\nexport async function readConfig(path: string): Promise<string> {\n  return readFile(path, 'utf8');\n}\n",
  });

  it('detects Node from @types/node; init and check pass; doctor checks the type-check tool', () => {
    const init = run('init', '--yes', ...packageArgs('node', 'ts-js'));
    expect(init.out).toContain('Framework: node → @rorix/node-standards');
    expect(init.code).toBe(0);
    expect(readJson<{ extends: string }>(`${ctx.dir}/tsconfig.json`).extends).toBe('@rorix/node-standards/tsconfig');
    const check = run('check');
    expect(check.out).toMatch(/ESLint\s+✔ 0 errors/);
    expect(check.out).toMatch(/TypeScript\s+✔ no errors \(tsc\)/);
    expect(check.code).toBe(0);
    const doctor = run('doctor');
    expect(doctor.out).toMatch(/Type check\s+✔ tsc/);
    expect(doctor.code).toBe(0);
  });
});
