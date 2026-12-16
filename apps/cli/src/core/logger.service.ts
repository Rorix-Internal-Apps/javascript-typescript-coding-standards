import { styleText } from 'node:util';
import { Injectable } from '@nestjs/common';
import type { StepResult } from '../frameworks.js';

@Injectable()
export class LoggerService {
  info(message: string): void {
    console.log(message);
  }

  success(message: string): void {
    console.log(`${styleText('green', '✔')} ${message}`);
  }

  warn(message: string): void {
    console.warn(`${styleText('yellow', '!')} ${message}`);
  }

  error(message: string): void {
    console.error(`${styleText('red', '✖')} ${message}`);
  }

  /** The "Action needed" block at the end of a command; nothing when the list is empty. */
  actions(items: string[]): void {
    if (!items.length) return;
    console.log(`\n${styleText('yellow', 'Action needed:')}`);
    for (const item of items) console.log(`  ${styleText('yellow', '!')} ${item}`);
  }

  /** One aligned line per step, e.g. `ESLint      ✔ 0 errors`. */
  summary(results: StepResult[]): void {
    for (const r of results) {
      if (!r.ok && r.details) console.log(r.details);
    }
    for (const r of results) {
      const mark = r.ok ? styleText('green', '✔') : r.warn ? styleText('yellow', '!') : styleText('red', '✖');
      console.log(`${r.name.padEnd(12)} ${mark} ${r.summary}`);
      if (r.ok && r.details) console.log(r.details);
    }
  }
}
