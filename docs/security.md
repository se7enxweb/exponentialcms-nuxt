# Security

**What this is.** The security points of a Nuxt app on Exponential: secrets in runtime config, the webhook route,
drafts, and the storage behind the tag index. **When to use it.** Before going to production and in code review.

Quick example, the rule that matters most:

```ts
export default defineNuxtConfig({
  runtimeConfig: {
    exponentialApiKey: '',          // server only (NUXT_EXPONENTIAL_API_KEY)
    exponentialWebhookSecret: '',   // server only
    public: { exponentialUrl: '' }, // only what a browser may see
  },
});
```

## Checklist

| Risk | Rule |
|---|---|
| a personal API key in the browser | never under `runtimeConfig.public`, never in a client used by the composable; keyed queries in `server/` routes |
| forged webhooks | the client's receiver verifies HMAC-SHA-256 over the raw body; pass `toWebRequest(event)` untouched; keep the secret server-only |
| replayed webhooks | the receiver refuses timestamps more than 300 s off |
| floods to the webhook route | the receiver reads at most 1 MiB and answers 413 beyond; add a rate limit at your proxy if needed |
| drafts reaching visitors | preview answers `private, no-store`, never in the tag index, never under `swr`/`isr` route rules |
| open redirects | the client's preview handlers redirect only to paths of the same site |
| cache poisoning through keys | build cache keys from validated route params, not raw query strings; a visitor-chosen key fills storage |
| storage access | a shared driver (Redis, KV) must not be reachable from the internet; it holds your cached content and the index |
| HTML from the CMS | render rich text through `@exponentialcms/vue`'s `RichText` (elements, not HTML strings), never `v-html` on untrusted input |
| query text built from input | pass values as GraphQL variables, never interpolate them |

## What the package itself does

- The tag index writes only tags of letters, digits, `_ . -` (no `:` or `/`), so a hostile tag cannot address other
  storage keys.
- It removes only the keys its items name; it never lists or removes anything outside its prefix and those keys.
- The composable sends the variables and document you give to the client and nothing else.

Report vulnerabilities privately to the maintainers (info@se7enx.com), not in a public issue.
