import { createInterface } from 'node:readline/promises';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PromptService {
  /** Yes/no question. `--yes` answers yes; without a terminal (CI) the answer is no. */
  async confirm(question: string, yes = false): Promise<boolean> {
    if (yes) return true;
    if (!process.stdin.isTTY || process.env.CI) return false;
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      return /^y(es)?$/i.test((await rl.question(`${question} [y/N] `)).trim());
    }
    finally {
      rl.close();
    }
  }
}
