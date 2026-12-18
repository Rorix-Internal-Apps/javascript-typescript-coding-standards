import { Injectable } from '@nestjs/common';
import { applyEdits, type FormattingOptions, modify, parse } from 'jsonc-parser';

type Json = Record<string, unknown>;
const FORMAT: FormattingOptions = { insertSpaces: true, tabSize: 2, eol: '\n' };
const parseJsonc = (text: string): Json => (parse(text, [], { allowTrailingComma: true }) as Json | undefined) ?? {};

/**
 * Merges a package's VS Code JSON (settings.json / extensions.json) into the project's, keeping its comments.
 * The project wins: existing keys are never overwritten, missing keys are added, arrays are unioned.
 */
@Injectable()
export class VscodeSettingsService {
  merge(projectText: string | undefined, defaultsText: string): string {
    if (projectText === undefined || projectText.trim() === '') return defaultsText;
    const project = parseJsonc(projectText);
    let text = projectText;
    for (const [key, value] of Object.entries(parseJsonc(defaultsText))) {
      const current = project[key];
      if (current === undefined) {
        text = applyEdits(text, modify(text, [key], value, { formattingOptions: FORMAT }));
      }
      else if (Array.isArray(current) && Array.isArray(value)) {
        for (const item of value) {
          if (!current.some(c => JSON.stringify(c) === JSON.stringify(item))) {
            text = applyEdits(text, modify(text, [key, -1], item, { formattingOptions: FORMAT, isArrayInsertion: true }));
          }
        }
      }
    }
    return text;
  }

  /** Package defaults whose value the project changed (for `npx @rorix/standards doctor`). */
  overridden(projectText: string, defaultsText: string): string[] {
    const project = parseJsonc(projectText);
    return Object.entries(parseJsonc(defaultsText))
      .filter(([key, value]) => key in project && !Array.isArray(value) && JSON.stringify(project[key]) !== JSON.stringify(value))
      .map(([key]) => key);
  }
}
