#!/usr/bin/env node
// Checked before the CLI loads: on an older Node.js it would fail with a cryptic import error instead.
const [major = 0, minor = 0] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  // Red with a bold Fix:, like every other error (util.styleText may not exist on this Node.js).
  const color = process.env.FORCE_COLOR ? process.env.FORCE_COLOR !== '0' : process.stderr.isTTY && !process.env.NO_COLOR;
  const [red, bold, reset] = color ? ['\u001B[31m', '\u001B[1m', '\u001B[22m\u001B[31m'] : ['', '', ''];
  console.error(`${red}✖ @rorix/standards needs Node.js 22.13 or newer, but this is Node.js ${process.versions.node}.\n  ${bold}Fix:${reset} install the current Node.js LTS from https://nodejs.org (or run \`nvm install --lts\`), then run the command again.${color ? '\u001B[39m' : ''}`);
  process.exit(1);
}
await import('../dist/standards.js');
