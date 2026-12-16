# Security policy

## Supported versions

Only the latest minor release of each `@rorix/*` package gets security fixes. Nothing is published yet, so no versions are supported for now.

## Reporting a vulnerability

Please **don't open a public issue**. Report it privately through GitHub's
[private vulnerability reporting](https://github.com/Rorix-Internal-Apps/javascript-typescript-coding-standards/security/advisories/new).

We aim to reply within 3 working days. When a report is confirmed, we:

1. Deprecate the affected versions on npm (`npm deprecate`).
2. Publish a fixed patch release.
3. Rotate any credentials CI could reach.
4. Publish a GitHub security advisory, so users are notified.

## Verifying what you install

Every release is built and published by GitHub Actions with npm Trusted Publishing, so it carries a provenance attestation that links it to the exact commit and workflow run. Check it with `npm audit signatures` (or `pnpm audit signatures`).
