---
"@rorix/standards": patch
---

`init` checks the chosen technology against `package.json`: picking, say, Next.js in a project without `next` asks you to confirm and shows the list again on "no". With `--framework` or `--yes` it warns under **Action needed** instead. It never picks the technology for you.
