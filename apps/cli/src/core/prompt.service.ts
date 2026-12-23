import { createInterface } from 'node:readline/promises';
import inquirer from 'inquirer';
import { Injectable } from '@nestjs/common';

/** Whether a person can answer: a terminal, outside CI. */
const interactive = (): boolean => Boolean(process.stdin.isTTY) && !process.env.CI;

@Injectable()
export class PromptService {
  /** Yes/no question. `--yes` answers yes; without a terminal (CI) the answer is no. */
  async confirm(question: string, yes = false): Promise<boolean> {
    if (yes) return true;
    if (!interactive()) return false;
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      return /^y(es)?$/i.test((await rl.question(`${question} [y/N] `)).trim());
    }
    finally {
      rl.close();
    }
  }

  /** Whether questions can be asked (a terminal, outside CI). */
  get interactive(): boolean {
    return interactive();
  }

  /** A list to pick from with the arrow keys and Enter. Without a terminal (CI), `whenNoTerminal` explains what to pass instead. */
  async choose<T>(question: string, options: { value: T; label: string }[], whenNoTerminal: string): Promise<T> {
    if (!interactive()) throw new Error(whenNoTerminal);
    const { picked } = await inquirer.prompt<{ picked: T }>([{
      type: 'list',
      name: 'picked',
      message: question,
      choices: options.map(o => ({ name: o.label, value: o.value })),
      pageSize: options.length,
      loop: false,
    }]);
    return picked;
  }
}
