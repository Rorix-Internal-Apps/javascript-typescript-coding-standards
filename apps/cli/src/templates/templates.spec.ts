import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { FsService } from '../core/fs.service.js';
import { LoggerService } from '../core/logger.service.js';
import { PromptService } from '../core/prompt.service.js';
import type { Project } from '../frameworks.js';
import { memoryFs } from '../testing.js';
import { eslintConfigTemplate, TemplateService } from './template.service.js';
import { VscodeSettingsService } from './vscode-settings.service.js';

const project: Project = { cwd: '/project', framework: 'ts-js', pm: 'npm' };

async function templates(files: Record<string, string>, confirm = false) {
  const fs = memoryFs(files);
  const module = await Test.createTestingModule({
    providers: [
      TemplateService,
      VscodeSettingsService,
      { provide: FsService, useValue: fs },
      { provide: PromptService, useValue: { confirm: (_q: string, yes?: boolean) => Promise.resolve(yes === true || confirm) } },
      { provide: LoggerService, useValue: { info: () => undefined } },
    ],
  }).compile();
  return { service: module.get(TemplateService), fs };
}

describe('templates', () => {
  it('renders the ESLint wrapper for a framework', () => {
    expect(eslintConfigTemplate('ts-js')).toContain("import { tsJsStandards } from '@rorix/standards/ts-js';");
    expect(eslintConfigTemplate('ts-js')).toContain("export default tsJsStandards({\n  // Your own rule settings go here and win over the standards, e.g. 'no-console': 'off'.\n  rules: {},\n});");
    expect(eslintConfigTemplate('astro', ['react', 'vue'])).toContain("export default astroStandards({\n  islands: ['react', 'vue'],\n");
  });

  it('never overwrites without --force, and asks before replacing', async () => {
    const { service, fs } = await templates({ 'eslint.config.mjs': 'export default [];\n' });
    expect(await service.eslintConfig(project, {})).toMatch(/^kept/);
    expect(await service.eslintConfig(project, { force: true })).toBe('kept eslint.config.mjs');
    expect(await service.eslintConfig(project, { force: true, yes: true })).toBe('replaced eslint.config.mjs');
    expect(fs.files.get('/project/eslint.config.mjs')).toContain('tsJsStandards');
  });

  it('keeps an eslint.config.ts the project already has, and replaces it in place with --force', async () => {
    const { service, fs } = await templates({ 'eslint.config.ts': 'x' });
    expect(await service.eslintConfig(project, {})).toMatch(/^kept eslint.config.ts/);
    expect(await service.eslintConfig(project, { force: true, yes: true })).toBe('replaced eslint.config.ts');
    expect(fs.files.get('/project/eslint.config.ts')).toContain('tsJsStandards');
    expect(fs.files.has('/project/eslint.config.mjs')).toBe(false);
  });

  it('adds extends to an existing tsconfig, keeping comments and options', async () => {
    const { service, fs } = await templates({ 'tsconfig.json': '{\n  // mine\n  "compilerOptions": { "strict": false }\n}\n' });
    expect(await service.tsconfig(project, {})).toMatch(/^updated/);
    const text = fs.files.get('/project/tsconfig.json') ?? '';
    expect(text).toContain('"extends": "@rorix/standards/ts-js/tsconfig"');
    expect(text).toContain('// mine');
    expect(text).toContain('"strict": false');
  });

  it('extends the app config of a solution-style tsconfig (Vite)', async () => {
    const { service, fs } = await templates({
      'tsconfig.json': '{ "files": [], "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }] }',
      'tsconfig.app.json': '{\n  "compilerOptions": { "jsx": "react-jsx" }\n}\n',
      'tsconfig.node.json': '{ "compilerOptions": {} }',
    });
    const react = { ...project, framework: 'react' as const };
    expect(service.solutionReferences('/project')).toEqual(['./tsconfig.app.json', './tsconfig.node.json']);
    expect(await service.tsconfig(react, {})).toBe('updated ./tsconfig.app.json (extends @rorix/standards/react/tsconfig)');
    expect(fs.files.get('/project/tsconfig.app.json')).toContain('"extends": "@rorix/standards/react/tsconfig"');
    expect(fs.files.get('/project/tsconfig.node.json')).not.toContain('extends');
    expect(fs.files.get('/project/tsconfig.json')).not.toContain('extends');
  });

  it('puts the preset in an Angular root tsconfig (it has compilerOptions its references extend)', async () => {
    const { service, fs } = await templates({
      'tsconfig.json': '{\n  "compilerOptions": { "strict": true },\n  "files": [],\n  "references": [{ "path": "./tsconfig.app.json" }]\n}\n',
      'tsconfig.app.json': '{ "extends": "./tsconfig.json" }',
    });
    expect(await service.tsconfig({ ...project, framework: 'angular' }, {})).toBe('updated tsconfig.json (extends @rorix/standards/angular/tsconfig)');
    expect(fs.files.get('/project/tsconfig.app.json')).toBe('{ "extends": "./tsconfig.json" }');
  });

  it('never replaces a tsconfig that already extends something, even with --force', async () => {
    const original = '{ "extends": "@tsconfig/strictest", "compilerOptions": { "outDir": "dist" } }';
    const { service, fs } = await templates({ 'tsconfig.json': original });
    expect(await service.tsconfig(project, { force: true, yes: true })).toMatch(/^kept tsconfig.json: it already extends "@tsconfig\/strictest"\. Fix: add "@rorix\/standards\/ts-js\/tsconfig" to its "extends"/);
    expect(fs.files.get('/project/tsconfig.json')).toBe(original);
  });

  it('leaves Nuxt tsconfig alone and wires the Nuxt ESLint config through withNuxt', async () => {
    const { service } = await templates({ 'tsconfig.json': '{ "files": [] }' });
    expect(await service.tsconfig({ ...project, framework: 'nuxt' }, {})).toMatch(/Nuxt generates/);
    expect(eslintConfigTemplate('nuxt')).toContain('export default withNuxtStandards({');
  });

  it('adds only missing scripts', async () => {
    const { service, fs } = await templates({ 'package.json': '{\n  "scripts": { "lint": "custom" }\n}\n' });
    expect(service.scripts(project)).toBe('added scripts: lint:fix, typecheck');
    expect((JSON.parse(fs.files.get('/project/package.json') ?? '') as { scripts: Record<string, string> }).scripts.typecheck).toBe('tsc --noEmit');
    const { service: angular, fs: angularFs } = await templates({ 'package.json': '{}' });
    angular.scripts(project, 'ngc -p ./tsconfig.app.json --noEmit');
    expect((JSON.parse(angularFs.files.get('/project/package.json') ?? '') as { scripts: Record<string, string> }).scripts.typecheck).toBe('ngc -p ./tsconfig.app.json --noEmit');
    expect(JSON.parse(fs.files.get('/project/package.json') ?? '')).toEqual({ scripts: { 'lint': 'custom', 'lint:fix': 'eslint . --fix', 'typecheck': 'tsc --noEmit' } });
  });
});

describe('VS Code settings merge', () => {
  const vscode = new VscodeSettingsService();
  const defaults = '{\n  // ours\n  "editor.formatOnSave": false,\n  "eslint.validate": ["javascript", "typescript"]\n}\n';

  it('writes the defaults when the project has none', () => {
    expect(vscode.merge(undefined, defaults)).toBe(defaults);
  });

  it('keeps project values and comments, adds missing keys, unions arrays', () => {
    const project = '{\n  // team rulers\n  "editor.rulers": [120],\n  "editor.formatOnSave": true,\n  "eslint.validate": ["vue"]\n}\n';
    const merged = vscode.merge(project, defaults);
    expect(merged).toContain('// team rulers');
    expect(JSON.parse(merged.replace(/\/\/.*$/gm, ''))).toEqual({
      'editor.rulers': [120],
      'editor.formatOnSave': true,
      'eslint.validate': ['vue', 'javascript', 'typescript'],
    });
    expect(vscode.overridden(project, defaults)).toEqual(['editor.formatOnSave']);
  });
});
