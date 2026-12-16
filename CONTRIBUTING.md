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

If your change affects a published package, run `pnpm changeset` and describe the change for users. Maintainers release through CI, never from a laptop.

## Proposing a rule or default

Defaults follow each framework's **official** recommended setup. When you propose a new default, link the official source (docs, scaffold output or the plugin's recommended config). Add a fixture under `tests/fixtures/<package>/` that shows the rule firing.

## Dependencies

Every new dependency needs a one-line reason in the pull request description. Prefer Node built-ins. pnpm won't install versions that are less than 7 days old, and dependency install scripts are blocked unless they are listed under `allowBuilds` in `pnpm-workspace.yaml`.
