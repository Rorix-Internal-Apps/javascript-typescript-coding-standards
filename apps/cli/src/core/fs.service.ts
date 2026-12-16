import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Injectable } from '@nestjs/common';
import { parse } from 'jsonc-parser';

@Injectable()
export class FsService {
  exists(path: string): boolean {
    return existsSync(path);
  }

  readText(path: string): string | undefined {
    return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
  }

  /** Parses JSON with comments and trailing commas (tsconfig, VS Code settings). */
  readJson<T>(path: string): T | undefined {
    const text = this.readText(path);
    return text === undefined ? undefined : (parse(text, [], { allowTrailingComma: true }) as T);
  }

  writeText(path: string, content: string): void {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
}
