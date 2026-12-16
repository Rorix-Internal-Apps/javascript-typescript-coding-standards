import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { packageArgs, scaffold } from './helpers.js';

describe('standards CLI on an `ng new` project', () => {
  const { ctx, runIn } = scaffold('standards-ng-', 'npx', ['--yes', '@angular/cli@22.3.0', 'new', 'app', '--defaults', '--skip-git', '--package-manager', 'npm', '--ssr=false', '--style=css']);

  it('init --yes --fix extends the root tsconfig, and check passes with ngc for app and spec', () => {
    const init = runIn('init', '--yes', '--fix', ...packageArgs('angular', 'ts-js'));
    expect(init.out).toContain('Framework: angular → @rorix/angular-standards');
    expect(init.out).toContain('updated tsconfig.json (extends @rorix/angular-standards/tsconfig)');
    expect(init.code).toBe(0);
    const check = runIn('check');
    expect(check.out).toMatch(/ESLint\s+✔ 0 errors/);
    expect(check.out).toMatch(/TypeScript\s+✔ no errors \(ngc \.\/tsconfig\.app\.json, ngc \.\/tsconfig\.spec\.json\)/);
    expect(check.code).toBe(0);
    const scripts = (JSON.parse(readFileSync(join(ctx.dir, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
    expect(scripts.typecheck).toBe('ngc -p ./tsconfig.app.json --noEmit && ngc -p ./tsconfig.spec.json --noEmit');
    expect(spawnSync('npx', ['ng', 'build'], { cwd: ctx.dir }).status).toBe(0);
  });
});
