import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { CommandFactory } from 'nest-commander';
import { AppModule } from './app.module.js';
import { paint } from './core/logger.service.js';

const fail = (e: Error & { code?: string; exitCode?: number }): void => {
  // Commander already printed its own messages (help, version, unknown option).
  if (e.code?.startsWith('commander.')) process.exit(e.exitCode ?? 1);
  // Every message we write ends with a fix; anything else came from a tool, so point at the setup check.
  const fix = e.message.includes('Fix:') ? '' : '\n  Fix: run `npx @rorix/standards doctor` to check the setup, then try again.';
  console.error(paint('red', `✖ ${e.message}${fix}`, process.stderr));
  process.exit(1);
};

await CommandFactory.run(AppModule, {
  cliName: 'standards',
  // package.json sits next to dist/ (published) and build/ (local).
  version: (JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }).version,
  logger: ['error', 'warn'],
  errorHandler: fail,
  serviceErrorHandler: fail,
});
