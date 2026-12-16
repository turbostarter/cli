---
"@turbostarter/cli": patch
---

Configure Edge Kit projects through `cloudflare.config.ts` now that Edge uses Cloudflare's `cf` CLI instead of Wrangler. `new -k edge` sets the Worker name, local values, and fresh resource IDs (keeping `pnpm db:migrate` on the same D1 ID), and `project update` recognizes Edge projects on either config.
