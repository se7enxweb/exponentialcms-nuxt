# Examples

**What this is.** Runnable programs covering every export of `@exponentialcms/nuxt`, each asserting its results, run
in CI. Nuxt is not installed here: `_mock/nuxt.ts` stands in for `useAsyncData` and plugins; h3 and unstorage are the
real libraries Nitro uses; `_mock/site.ts` is the mock Exponential site. **When to use it.** Copy the closest one.

Quick example:

```bash
npm ci && npm run build && npm run examples
```

| # | Example | Shows |
|---|---|---|
| 01 | [query-composable](01-query-composable/) | `createUseExponentialQuery`, `UseAsyncData`: SSR, hydration without a second request, errors |
| 02 | [keys-and-variables](02-keys-and-variables/) | the payload keys, variable order, one key per document |
| 03 | [plugin-runtime-config](03-plugin-runtime-config/) | the client in a plugin with `useRuntimeConfig`, provided as `$exponentialQuery` |
| 04 | [tag-index-unstorage](04-tag-index-unstorage/) | `createTagIndex`, `TagIndex` on real unstorage under a prefix; leftover items; the JSON-key limit |
| 05 | [webhook-route](05-webhook-route/) | the revalidation route on real h3 with the client's receiver |
| 06 | [cached-server-route](06-cached-server-route/) | a cached h3 route remembered by tag and purged by event |
| 07 | [custom-storage](07-custom-storage/) | `KeyValueStorage`, `keyHash`, a custom prefix, prefixed tags |

Run one: `npm run examples -- 05`.
