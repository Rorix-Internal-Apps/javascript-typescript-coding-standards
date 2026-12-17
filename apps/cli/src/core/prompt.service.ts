import { createInterface } from 'node:readline/promises';
import { Injectable } from '@nestjs/common';

/** Whether a person can answer: a terminal, outside CI. */
const interactive = (): boolean => Boolean(process.stdin.isTTY) && !process.env.CI;

/** The 0-based choice for a menu answer: `1`..`count` picks one, Enter keeps the default (if any), anything else is invalid. */
export function pickIndex(answer: string, count: number, defaultIndex?: number): number | undefined {
  const text = answer.trim();
  if (!text) return defaultIndex;
  const n = Number(text);
  return Number.isInteger(n) && n >= 1 && n <= count ? n - 1 : undefined;
}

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

  /** Numbered menu; asks again until the answer is valid. Without a terminal (CI), `whenNoTerminal` explains what to pass instead. */
  async choose<T>(question: string, options: { value: T; label: string }[], whenNoTerminal: string, defaultIndex?: number): Promise<T> {
    if (!interactive()) throw new Error(whenNoTerminal);
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      const menu = options.map((o, i) => `  ${String(i + 1).padStart(2)}) ${o.label}`).join('\n');
      for (;;) {
        const hint = defaultIndex === undefined ? '' : ` [${String(defaultIndex + 1)}]`;
        const index = pickIndex(await rl.question(`${question}\n${menu}\nChoose 1-${String(options.length)}${hint}: `), options.length, defaultIndex);
        const picked = index === undefined ? undefined : options[index];
        if (picked) return picked.value;
      }
    }
    finally {
      rl.close();
    }
  }
}
