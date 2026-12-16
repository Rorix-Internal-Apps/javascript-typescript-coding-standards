import 'reflect-metadata';
import { CommandFactory } from 'nest-commander';
import { AppModule } from './app.module.js';

const fail = (e: Error & { code?: string; exitCode?: number }): void => {
  // Commander already printed its own messages (help, version, unknown option).
  if (e.code?.startsWith('commander.')) process.exit(e.exitCode ?? 1);
  console.error(`✖ ${e.message}`);
  process.exit(1);
};

await CommandFactory.run(AppModule, {
  cliName: 'standards',
  logger: ['error', 'warn'],
  errorHandler: fail,
  serviceErrorHandler: fail,
});
