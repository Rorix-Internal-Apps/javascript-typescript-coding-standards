// Type-only imports are fine in Node TypeScript files.
import type { add } from './math.js';

export type Add = typeof add;
