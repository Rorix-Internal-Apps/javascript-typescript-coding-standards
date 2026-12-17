# Contributing

Thanks for helping. Contributions are accepted under the [MIT license](./LICENSE).

## Setup

Requirements: Node `>=22.13` and pnpm 11 (`corepack enable` picks up the version in `package.json`).

```sh
pnpm install --frozen-lockfile
pnpm -r build
pnpm lint
pnpm -r typecheck
pnpm test
```

## Sign your commits (DCO)

Every commit must carry a [Developer Certificate of Origin](https://developercertificate.org/) sign-off. A CI check enforces it:

```sh
git commit -s -m "feat(react): add jsx-a11y recommended"
```

This adds `Signed-off-by: Your Name <you@example.com>`. You keep the copyright of your changes; Rorix holds the copyright of the project as a whole.

## Changesets

If your change touches a published package, run `pnpm changeset`: pick the packages, choose `patch` (fix), `minor` (new feature or rule) or `major` (breaking change), and describe the change for users. Changesets calculates the new versions and writes the changelogs; never edit a `version` field by hand. Only `@rorix/standards` is published: a change under `packages/` (the internal configs it bundles) also needs a changeset for `@rorix/standards`. CI fails a pull request that changes a package without a changeset. For changes users never see (tests, internal refactors), add an empty one with `pnpm changeset --empty`.

Maintainers release through CI (see [RELEASING.md](./RELEASING.md)), never from a laptop.

## Proposing a rule or default

Defaults follow each framework's **official** recommended setup. When you propose a new default, link the official source (docs, scaffold output or the plugin's recommended config). Add a fixture under `tests/fixtures/<package>/` that shows the rule firing.

## Dependencies

Every new dependency needs a one-line reason in the pull request description. Prefer Node built-ins. pnpm won't install versions that are less than 7 days old, and dependency install scripts are blocked unless they are listed under `allowBuilds` in `pnpm-workspace.yaml`.
