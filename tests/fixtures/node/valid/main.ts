import { readFile } from 'node:fs/promises';
import { add } from './math.js';

export async function readConfig(path: string): Promise<string> {
  const text = await readFile(path, 'utf8');
  console.log(`read ${String(add(text.length, 0))} characters (pid ${String(process.pid)})`);
  return text;
}
