import { defineConfig } from 'vitest/config';

// One file per framework: Vitest runs them in parallel. The global setup packs every standards package once.
export default defineConfig({
  test: {
    include: ['test/e2e/**/*.e2e-spec.ts'],
    globalSetup: ['./test/e2e/global-setup.ts'],
    testTimeout: 600_000,
    hookTimeout: 600_000,
  },
});
