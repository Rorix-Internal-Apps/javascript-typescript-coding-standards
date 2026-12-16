// Stages every package whose current version isn't on npm yet: `pnpm pack` (turns `workspace:^` into real
// ranges), then `npm stage publish <tarball>`. Nothing goes live until a maintainer approves each staged
// package with 2FA on npmjs.com. See RELEASING.md.
//
//   node scripts/stage-publish.mjs           stage the unpublished packages
//   node scripts/stage-publish.mjs --list    print them as a JSON array, stage nothing
//   node scripts/stage-publish.mjs --dry-run pack and run `npm stage publish --dry-run`
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const list = process.argv.includes('--list');
const dryRun = process.argv.includes('--dry-run');

/** Publishable workspace packages (not private), in dependency order: base layers first. */
const order = ['ts-js', 'node', 'react', 'vue', 'angular', 'astro', 'nest', 'next', 'nuxt'];
const dirs = ['packages', 'apps']
  .flatMap(group => readdirSync(join(root, group)).map(name => join(root, group, name)))
  .filter(dir => existsSync(join(dir, 'package.json')))
  .map(dir => ({ dir, pkg: JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) }))
  .filter(({ pkg }) => !pkg.private)
  .sort((a, b) => rank(a.pkg.name) - rank(b.pkg.name));

function rank(name) {
  const i = order.findIndex(layer => name === `@rorix/${layer}-standards`);
  return i < 0 ? order.length : i;
}

/** True when this exact version is on the registry (npm view exits non-zero for E404). */
const published = (name, version) => spawnSync('npm', ['view', `${name}@${version}`, 'version'], { encoding: 'utf8' }).stdout.trim() === version;

const unpublished = dirs.filter(({ pkg }) => !published(pkg.name, pkg.version));

if (list) {
  console.log(JSON.stringify(unpublished.map(({ pkg }) => `${pkg.name}@${pkg.version}`)));
  process.exit(0);
}
if (!unpublished.length) {
  console.log('Every package version is already on npm; nothing to stage.');
  process.exit(0);
}

const out = mkdtempSync(join(tmpdir(), 'rorix-stage-'));
const pnpm = spawnSync('pnpm', ['--version']).status === 0 ? ['pnpm'] : ['corepack', 'pnpm'];
try {
  for (const { dir, pkg } of unpublished) {
    execFileSync(pnpm[0], [...pnpm.slice(1), 'pack', '--pack-destination', out], { cwd: dir, stdio: 'ignore' });
    const tarball = join(out, `${pkg.name.replace('@', '').replace('/', '-')}-${pkg.version}.tgz`);
    console.log(`\n▸ ${pkg.name}@${pkg.version}`);
    execFileSync('npm', ['stage', 'publish', tarball, '--access', 'public', '--provenance', ...(dryRun ? ['--dry-run'] : [])], { stdio: 'inherit' });
  }
  console.log(dryRun ? '\nDry run: nothing was staged.' : '\nStaged. Approve each package with 2FA on npmjs.com (or `npm stage approve <stage-id>`).');
}
finally {
  rmSync(out, { recursive: true, force: true });
}
