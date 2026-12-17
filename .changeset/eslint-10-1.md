---
"@rorix/standards": patch
---

Require ESLint 10.1.0 or later. Earlier 10.x releases lack the bulk-suppressions API that `check`, `fix` and `baseline` use, so they failed with "Unknown options: applySuppressions". `init` now upgrades an older ESLint 10, and `doctor` reports it.
