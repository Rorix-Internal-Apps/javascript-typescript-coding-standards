import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import type { Command } from 'commander';
import { InjectCommander } from 'nest-commander';

const DOCS = 'https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/tree/main/apps/cli#readme';

/** Examples shown under each command's --help. */
export const EXAMPLES: Record<string, string[]> = {
  init: [
    'npx @rorix/standards init                                  # asks which technology the project uses',
    'npx @rorix/standards init --framework react                # no question (CI)',
    'npx @rorix/standards init --framework astro --island react # Astro with React islands',
    'npx @rorix/standards init --fix                            # also apply the formatting to your code',
    'npx @rorix/standards init --pm pnpm --no-install           # only write files',
  ],
  check: [
    'npx @rorix/standards check',
    'npx @rorix/standards check --all > eslint-report.txt       # every problem, in a file',
    'npx @rorix/standards check --report-overrides              # list rules your project changed',
    'npx @rorix/standards check --strict-protected              # fail if e.g. no-eval is off',
  ],
  fix: [
    'npx @rorix/standards fix',
    'npx @rorix/standards fix --dry-run                         # show the diff, write nothing',
    'npx @rorix/standards fix --type layout                     # formatting only',
    'npx @rorix/standards fix --rule @stylistic/quotes src/',
  ],
  baseline: [
    'npx @rorix/standards baseline                              # fix, then suppress the remaining errors',
    'npx @rorix/standards baseline --rule @typescript-eslint/no-explicit-any',
    'npx @rorix/standards baseline --status',
    'npx @rorix/standards baseline --prune                      # after fixing some',
  ],
  doctor: [
    'npx @rorix/standards doctor',
  ],
  explain: [
    'npx @rorix/standards explain no-console',
    'npx @rorix/standards explain @stylistic/quotes --file src/main.ts',
  ],
};

const block = (lines: string[]): string => `\nExamples:\n${lines.map(l => `  $ ${l}`).join('\n')}\n`;

/** Adds examples and a docs link to commander's built-in help (`npx @rorix/standards help`, `npx @rorix/standards <command> --help`). */
@Injectable()
export class HelpService implements OnApplicationBootstrap {
  constructor(@InjectCommander() private readonly program: Command) {}

  onApplicationBootstrap(): void {
    // Usage lines show the command as every message and doc runs it.
    this.program.name('npx @rorix/standards');
    this.program.addHelpText('after', `${block(['npx @rorix/standards init', 'npx @rorix/standards check', 'npx @rorix/standards help init'])}\nDocs: ${DOCS}\n`);
    for (const command of this.program.commands) {
      const examples = EXAMPLES[command.name()];
      if (examples) command.addHelpText('after', block(examples));
    }
  }
}
