# FAQ

**What this is.** Short answers to common questions about `@exponentialcms/nuxt`. **When to use it.** Before opening
an issue.

Quick example: *Is there a Nuxt module to register?* No. Import the functions where you need them:

```ts
import { createTagIndex, createUseExponentialQuery } from '@exponentialcms/nuxt';
```

**Why no Nuxt module?** The package needs nothing at build time and imports nothing from Nuxt, so it works with any
Nuxt version and in tests without Nuxt.

**Which rich text and image components do I use?** `@exponentialcms/vue`'s `RichText` and image component: Nuxt runs
Vue.

**Does the composable give me cache tags?** No: it uses `request()`, which returns data. Use `client.execute()` in
server routes to get tags.

**Can I purge Nitro's `swr` route cache by tag?** Not directly; Nitro keys those entries itself. Use lifetimes, or
remember Nitro's keys ([caching.md](caching.md#route-rules-and-cached-handlers)).

**Does it work on Cloudflare Pages?** The code uses no Node API; the index needs the KV driver. Not tested in CI.

**Where does the webhook receiver come from?** `@exponentialcms/client` (`createWebhookReceiver`).

**What about previews?** The client's preview handlers in Nitro routes: [previews.md](previews.md).

**Can I use it with `@nuxtjs/i18n`?** Yes: one client per locale's siteaccess ([i18n.md](i18n.md)).

**Is it free?** Yes: MIT, GNU LGPL v2.1 or later, or GNU GPL v2.0 or later, at your choice (see [LICENSING.md](../LICENSING.md)).
