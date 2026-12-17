import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import type { Command } from 'commander';
import { InjectCommander } from 'nest-commander';

const DOCS = 'https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/tree/main/apps/cli#readme';

/** Examples shown under each command's --help. */
export const EXAMPLES: Record<string, string[]> = {
  init: [
    'standards init                       # pick the framework (detected one preselected), ask before replacing files',
    'standards init --yes                 # no questions (CI)',
    'standards init --fix                 # also apply the formatting to your code',
    'standards init --framework nest      # skip detection',
    'standards init --pm pnpm --no-install # only write files',
  ],
  check: [
    'standards check',
    'standards check --report-overrides   # list rules your project changed',
    'standards check --strict-protected   # fail if e.g. no-eval is off',
  ],
  fix: [
    'standards fix',
    'standards fix --dry-run              # show the diff, write nothing',
    'standards fix --type layout          # formatting only',
    'standards fix --rule @stylistic/quotes src/',
  ],
  baseline: [
    'standards baseline                   # fix, then suppress the remaining errors',
    'standards baseline --rule @typescript-eslint/no-explicit-any',
    'standards baseline --status',
    'standards baseline --prune           # after fixing some',
  ],
  doctor: ['standards doctor'],
  explain: ['standards explain no-console', 'standards explain @stylistic/quotes --file src/main.ts'],
};

const block = (lines: string[]): string => `\nExamples:\n${lines.map(l => `  $ ${l}`).join('\n')}\n`;

/** Adds examples and a docs link to commander's built-in help (`standards help`, `standards <command> --help`). */
@Injectable()
export class HelpService implements OnApplicationBootstrap {
  constructor(@InjectCommander() private readonly program: Command) {}

  onApplicationBootstrap(): void {
    this.program.addHelpText('after', `${block(['npx @rorix/standards init', 'standards check', 'standards help init'])}\nDocs: ${DOCS}\n`);
    for (const command of this.program.commands) {
      const examples = EXAMPLES[command.name()];
      if (examples) command.addHelpText('after', block(examples));
    }
  }
}
