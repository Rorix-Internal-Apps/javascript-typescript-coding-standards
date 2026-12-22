import { styleText } from 'node:util';
import { Injectable } from '@nestjs/common';
import type { StepResult } from '../frameworks.js';

type Color = 'red' | 'yellow';
const SPINNER = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

/**
 * Colors a whole message, with its `Fix:` in bold so the suggestion stands out. Colors are left out when the
 * stream isn't a terminal (pipes, CI logs) or NO_COLOR is set.
 */
export function paint(color: Color, message: string, stream: NodeJS.WriteStream = process.stdout): string {
  const fix = message.indexOf('Fix:');
  const text = fix < 0 ? message : `${message.slice(0, fix)}${styleText('bold', 'Fix:', { stream })}${message.slice(fix + 4)}`;
  return styleText(color, text, { stream });
}

@Injectable()
export class LoggerService {
  info(message: string): void {
    console.log(message);
  }

  private total = 0;
  private done = 0;

  /** Numbers the next `total` tasks of this project: `[2/4 · 50%]`. 0 turns the numbering off. */
  steps(total: number): void {
    this.total = total;
    this.done = 0;
  }

  /**
   * Runs one step that can take a while. In a terminal: a spinner and a ticking timer while it works, replaced by
   * ✔ or ✖ and how long it took. Elsewhere (CI logs, pipes): one line when it starts and one when it ends.
   * `live: false` for a step that may ask a question, which a spinner would draw over. All on stderr, so
   * `--format json` output stays clean.
   */
  async task<T>(label: string, work: () => Promise<T>, o: { done?: string; live?: boolean } = {}): Promise<T> {
    const err = { stream: process.stderr };
    if (this.done < this.total) this.done++;
    const prefix = this.total ? `${styleText('dim', `[${String(this.done)}/${String(this.total)} · ${String(Math.round((this.done / this.total) * 100))}%]`, err)} ` : '';
    const start = Date.now();
    const took = (): string => styleText('dim', `${String(Math.round((Date.now() - start) / 1000))}s`, err);
    const live = o.live !== false && process.stderr.isTTY && !process.env.CI;
    let frame = 0;
    const draw = (): void => {
      process.stderr.write(`\r\x1b[K${prefix}${styleText('cyan', SPINNER[frame++ % SPINNER.length] ?? '', err)} ${label}… ${took()}`);
    };
    let timer: NodeJS.Timeout | undefined;
    if (live) {
      draw();
      timer = setInterval(draw, 100);
    }
    else console.error(`${prefix}${styleText('dim', `… ${label}`, err)}`);
    const end = (mark: string, text: string): void => {
      clearInterval(timer);
      if (live) process.stderr.write('\r\x1b[K');
      console.error(`${prefix}${mark} ${text} ${styleText('dim', `(${took()})`, err)}`);
    };
    try {
      const result = await work();
      end(styleText('green', '✔', err), o.done ?? label);
      return result;
    }
    catch (error) {
      end(styleText('red', '✖', err), styleText('red', `${label}: failed`, err));
      throw error;
    }
  }

  success(message: string): void {
    console.log(`${styleText('green', '✔')} ${message}`);
  }

  warn(message: string): void {
    console.warn(paint('yellow', `! ${message}`, process.stderr));
  }

  error(message: string): void {
    console.error(paint('red', `✖ ${message}`, process.stderr));
  }

  /** The "Action needed" block at the end of a command; nothing when the list is empty. */
  actions(items: string[]): void {
    if (!items.length) return;
    console.log(`\n${styleText('yellow', 'Action needed:')}`);
    for (const item of items) console.log(`  ${paint('yellow', `! ${item}`)}`);
  }

  /** One aligned line per step, e.g. `ESLint      ✔ 0 errors`. */
  summary(results: StepResult[]): void {
    for (const r of results) {
      if (!r.ok && r.details) console.log(r.details);
    }
    for (const r of results) {
      const line = r.ok ? `${styleText('green', '✔')} ${r.summary}` : paint(r.warn ? 'yellow' : 'red', `${r.warn ? '!' : '✖'} ${r.summary}`);
      console.log(`${r.name.padEnd(12)} ${line}`);
      if (r.ok && r.details) console.log(r.details);
    }
  }
}
