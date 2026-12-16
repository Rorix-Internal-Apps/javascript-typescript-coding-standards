import { spawn } from 'node:child_process';
import { Injectable } from '@nestjs/common';

export interface RunResult {
  code: number;
  output: string;
}

@Injectable()
export class ProcessService {
  /** Runs a command. `quiet` captures output instead of streaming it to the terminal. */
  run(command: string, args: string[], options: { cwd: string; quiet?: boolean }): Promise<RunResult> {
    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        cwd: options.cwd,
        stdio: options.quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit',
        // npm/pnpm/yarn are .cmd shims on Windows.
        shell: process.platform === 'win32',
      });
      let output = '';
      child.stdout?.on('data', (d: Buffer) => (output += d.toString()));
      child.stderr?.on('data', (d: Buffer) => (output += d.toString()));
      child.on('error', reject);
      child.on('close', (code) => {
        resolve({ code: code ?? 1, output });
      });
    });
  }
}
