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
- [ ] Every member turns on **two-factor authentication** on their own npm account (security key or authenticator app). The per-package "disallow tokens" setting in section 3 is what enforces it when publishing.
- [ ] Add maintainers. Nobody creates an automation or publish token, except the one-day token for the first release (section 3).

## 3. First release: `0.1.0` (by a human)

npm only lets you add a trusted publisher to a package that exists, so the very first version of each package can't use Trusted Publishing yet. So the first release goes through the same pipeline with a short-lived token, and all ten packages get provenance from the start. Add the token **before** merging the Version Packages PR, because merging publishes:

1. On npmjs.com, create a **granular access token**: packages and scopes **read and write** for `@rorix`, expiration **1 day**.
2. Add it as the secret `NPM_FIRST_RELEASE_TOKEN` of the `npm-release` environment (not a repository secret).
3. Merge the **Version Packages** PR (every package becomes `0.1.0`). The Release workflow publishes all ten packages; check Actions → Release.
4. **Delete the secret and revoke the token** on npmjs.com right away.

Then:

- [ ] For **each of the ten packages**, package settings → **Trusted Publisher** → GitHub Actions:
  - Organization or user `Rorix-Internal-Apps`, repository `javascript-typescript-coding-standards`.
  - Workflow filename `release.yml`, environment name `npm-release`.
  - Allowed actions: tick **`npm publish`** (the workflow publishes directly); leave `npm dist-tag` unticked.
  - A new trusted publisher must be used within 2 days, so set them up just before the next release, or re-create them when they expire.
- [ ] For each package, **Publishing access** → **Require two-factor authentication and disallow tokens**.
- [ ] Update the README status line, add the npm and provenance badges, and update the supported versions in SECURITY.md.

## 4. Every later release

1. Merge pull requests that carry changesets. The Version Packages PR updates itself.
2. Review and merge the Version Packages PR (close and reopen it first so CI runs). That publishes the new versions and creates the GitHub releases.

## 5. Check the setup

- [ ] A direct push to `main` is rejected, so nothing reaches npm without a merged pull request.
- [ ] Every package page on npmjs.com shows the **provenance** badge (from `0.1.0`).
- [ ] `npm audit signatures` in a project that installs the packages reports verified attestations.
- [ ] No npm token exists: none in GitHub secrets, none listed under Access Tokens on npmjs.com, and every package disallows tokens.

If something goes wrong, follow the incident response in [SECURITY.md](./SECURITY.md).
