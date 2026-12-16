import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { FsService } from '../core/fs.service.js';
import { LoggerService } from '../core/logger.service.js';
import { ProcessService } from '../core/process.service.js';
import { PromptService } from '../core/prompt.service.js';
import type { Framework, Project } from '../frameworks.js';
import { TemplateService } from '../templates/template.service.js';
import { VscodeSettingsService } from '../templates/vscode-settings.service.js';
import { memoryFs } from '../testing.js';
import { TypecheckRunnerService } from './typecheck-runner.service.js';

async function command(framework: Framework, files: Record<string, string>) {
  const module = await Test.createTestingModule({
    providers: [
      TypecheckRunnerService,
      TemplateService,
      VscodeSettingsService,
      { provide: FsService, useValue: memoryFs(files) },
      { provide: ProcessService, useValue: {} },
      { provide: PromptService, useValue: {} },
      { provide: LoggerService, useValue: {} },
    ],
  }).compile();
  const project: Project = { cwd: '/project', framework, pm: 'npm' };
  return module.get(TypecheckRunnerService).commands(project);
}

const solution = JSON.stringify({ files: [], references: [{ path: './tsconfig.app.json' }] });

describe('type-check command', () => {
  it.each([
    ['ts-js', { 'tsconfig.json': '{}' }, 'tsc --noEmit'],
    ['react', { 'tsconfig.json': solution }, 'tsc -b'],
    ['vue', { 'tsconfig.json': solution }, 'vue-tsc --build'],
    ['vue', { 'tsconfig.json': '{}' }, 'vue-tsc --noEmit'],
    ['nuxt', {}, 'nuxi typecheck'],
    ['astro', { 'tsconfig.json': '{}' }, 'astro check'],
    ['angular', { 'tsconfig.json': JSON.stringify({ compilerOptions: {}, files: [], references: [{ path: './tsconfig.app.json' }, { path: './tsconfig.spec.json' }] }) }, 'ngc -p ./tsconfig.app.json --noEmit && ngc -p ./tsconfig.spec.json --noEmit'],
  ] as const)('%s %j → %s', async (framework, files, expected) => {
    const commands = await command(framework, files);
    expect(commands.map(c => `${c.bin} ${c.args.join(' ')}`).join(' && ')).toBe(expected);
  });

  it('skips projects without a tsconfig', async () => {
    expect(await command('ts-js', {})).toEqual([]);
  });
});
