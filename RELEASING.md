# Releasing

Maintainer checklist for the release pipeline. Releases are only ever done through `.github/workflows/release.yml`, never from a laptop, the first release included.

How a release works:

1. Every change to a published package comes with a changeset (`pnpm changeset`).
2. Pushes to `main` make the **Version Packages** pull request: versions bumped, changelogs written.
3. **Merging it publishes.** The same workflow builds and publishes every version that isn't on npm yet (`changeset publish`), with provenance, authenticated by npm Trusted Publishing (OIDC), then creates the git tags and GitHub releases. No npm token exists anywhere.

Merging the Version Packages PR is the release decision, so branch protection on `main` is what guards publishing: keep it on, with no bypass.

## 1. GitHub repository (once)

- [ ] **Visibility:** public (Settings → General → Danger Zone).
- [ ] **About:** description and topics. With the GitHub CLI:

  ```sh
  gh repo edit Rorix-Internal-Apps/javascript-typescript-coding-standards \
    --description "ESLint and TypeScript coding standards for Node.js, NestJS, React, Next.js, Vue, Nuxt, Angular and Astro. Official defaults, one-command setup." \
    --add-topic eslint,eslint-config,typescript,coding-standards,linting,nodejs,nestjs,react,nextjs,vue,nuxt,angular,astro
  ```

- [ ] **Social preview:** Settings → General → Social preview → upload `.github/assets/social-preview.png` (1280×640).
- [ ] **Branch protection on `main`:** require a pull request with 1 approving review and review from Code Owners; require status checks `Build, lint, typecheck, test`, `Dependency review + license check`, `Changeset present` and `DCO sign-off`; block force pushes and deletions; tick **Do not allow bypassing the above settings**, so administrators can't push to `main` directly either (a direct push skips every pull request check). GitHub only lets you pick a status check after it has run once, and three of them run only on pull requests: run CI on a pull request first (the Version Packages PR, closed and reopened).
- [ ] **CODEOWNERS team:** create `@Rorix-Internal-Apps/maintainers` (Write or Maintain) and add the maintainers.
- [ ] **Actions:**
  - Settings → Actions → General: workflow permissions **read repository contents**, and tick **Allow GitHub Actions to create and approve pull requests** (the Version Packages PR needs it).
  - Fork pull request workflows: **Require approval for first-time contributors**.
- [ ] **Environment `npm-release`:** Settings → Environments → New environment (a job that names a missing environment creates it without any protection):
  - Required reviewers: none, so merging publishes. Add some if you ever want a second approval before each publish.
  - Deployment branches and tags: **Selected branches → `main`** only.
  - No secrets, except `NPM_FIRST_RELEASE_TOKEN` during the first release (section 3), deleted right after.
- [ ] **Security:** Settings → Advanced Security:
  - Dependabot alerts and malware alerts on. Dependabot security updates and version updates off: Renovate opens those pull requests (install the Renovate GitHub app for this repo).
  - Secret scanning with push protection; private vulnerability reporting (public repos only).
  - CodeQL analysis → Set up → **Default** (JavaScript/TypeScript and GitHub Actions). After its first run, add the `CodeQL` check to the required status checks.

The Version Packages PR is opened with the workflow's `GITHUB_TOKEN`, and GitHub doesn't start other workflows for such PRs. So the required checks don't run on it by themselves: close and reopen the PR (as a maintainer) to start them. Use a GitHub App token in `release.yml` if this becomes a chore.

## 2. npm organization (once)

The pipeline can't publish anything until this exists: only the npm user or organization named `rorix` may publish `@rorix/*` packages. An organization with only public packages is free.

- [ ] Create the **`@rorix`** organization on npmjs.com (Rorix's legal owner confirms the name and copyright holder first, see SECURITY.md and LICENSE).
- [ ] Every member turns on **two-factor authentication** on their own npm account (security key or authenticator app). The package's "disallow tokens" setting in section 3 is what enforces it when publishing.
- [ ] Add maintainers. Nobody creates an automation or publish token.

## 3. Publishing: one package, `@rorix/standards`

Only `@rorix/standards` is published. `packages/*-standards` are private: their configs are copied into it at build time (`apps/cli/scripts/bundle-configs.mjs`).

`0.1.0` went out on 2026-12-17 as ten packages, with a one-day token (npm only lets you add a trusted publisher to a package that exists). From `0.2.0` on, only `@rorix/standards` is released, without a token:

- [ ] On npmjs.com, open **`@rorix/standards`** → **Settings** → **Trusted Publisher** → GitHub Actions:
  - Organization or user `Rorix-Internal-Apps`, repository `javascript-typescript-coding-standards`.
  - Workflow filename `release.yml`, environment name `npm-release`.
  - Allowed actions: tick **`npm publish`** (the workflow publishes directly); leave `npm dist-tag` unticked.
  - A new trusted publisher must be used within 2 days, so set it up just before the release, or re-create it when it expires.
- [ ] After `0.2.0` is out: **Settings** → **Publishing access** → **Require two-factor authentication and disallow tokens**.
- [ ] No `NPM_FIRST_RELEASE_TOKEN` secret is left in the `npm-release` environment, and no token is listed under Access Tokens on npmjs.com.

### Removing the nine `0.1.0` framework packages

npm only allows unpublishing within **72 hours** of publishing (here: until **2026-12-20, 11:17 UTC**) and only when no other package depends on it, so dependents go first. After `@rorix/standards@0.2.0` is on npm, a maintainer runs, logged in with 2FA (`npm login`):

```sh
npm unpublish @rorix/nest-standards --force
npm unpublish @rorix/next-standards --force
npm unpublish @rorix/nuxt-standards --force
npm unpublish @rorix/astro-standards --force
npm unpublish @rorix/angular-standards --force
npm unpublish @rorix/node-standards --force
npm unpublish @rorix/react-standards --force
npm unpublish @rorix/vue-standards --force
npm unpublish @rorix/ts-js-standards --force
npm logout
```

`--force` removes every version (`0.1.0` and npm's empty `0.0.0-stage` placeholder). If the deadline has passed, deprecate them instead: `npm deprecate @rorix/<name>-standards "Use @rorix/standards instead: npx @rorix/standards init"`. Then delete their GitHub releases and tags (`@rorix/<name>-standards@0.1.0`) if you want them gone from the repository page too.

## 4. Every later release

1. Merge pull requests that carry changesets. The Version Packages PR updates itself.
2. Review and merge the Version Packages PR (close and reopen it first so CI runs). That publishes the new versions and creates the GitHub releases.

## 5. Check the setup

- [ ] A direct push to `main` is rejected, so nothing reaches npm without a merged pull request.
- [ ] The `@rorix/standards` page on npmjs.com shows the **provenance** badge.
- [ ] `npm audit signatures` in a project that installs `@rorix/standards` reports verified attestations.
- [ ] No npm token exists: none in GitHub secrets, none listed under Access Tokens on npmjs.com, and `@rorix/standards` disallows tokens.

If something goes wrong, follow the incident response in [SECURITY.md](./SECURITY.md).
