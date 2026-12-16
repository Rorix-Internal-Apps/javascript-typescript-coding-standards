// Copies the root LICENSE into the current package, because npm only publishes files inside the package folder.
import { copyFileSync } from 'node:fs';

copyFileSync(new URL('../LICENSE', import.meta.url), 'LICENSE');
