// eslint-config-next's subpath exports have no types; each is a flat config array.
declare module 'eslint-config-next/core-web-vitals' {
  import type { Linter } from 'eslint';

  const config: Linter.Config[];
  export default config;
}
declare module 'eslint-config-next/typescript' {
  import type { Linter } from 'eslint';

  const config: Linter.Config[];
  export default config;
}
