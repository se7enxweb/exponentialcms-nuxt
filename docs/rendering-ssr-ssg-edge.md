# SSR, prerendering, hybrid and edge rendering

**What this is.** How the composable and the tag index behave under each Nuxt rendering mode and Nitro preset.
**When to use it.** Choosing `ssr`, `nuxi generate`, `routeRules` or an edge preset for an Exponential site.

Quick example, hybrid rendering in `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  routeRules: {
    '/': { swr: 300 },             // re-rendered at most every 5 minutes
    '/news/**': { swr: 60 },
    '/account/**': { ssr: false }, // browser only: the visitor's own token
    '/api/revalidate': { cors: false },
  },
});
```

## Universal rendering (SSR, the default)

The composable runs on the server, puts the answer into the payload, and the browser hydrates without a second
request. Every server render asks the site (unless you cache): use persisted queries for hot pages and cache server
routes with the tag index. Anonymous server renders share your server's address in the site's anonymous rate limit
(120 per minute by default).

## Prerendering (`nuxi generate`, `routeRules: { prerender: true }`)

The composable runs at build time; the generated HTML carries the payload. There is no server to purge: rebuild on
content changes. Point a webhook at a small route (or a CI trigger) that verifies the signature and starts a build;
never expose an unsigned build hook. Crawl all pages with the client's cursor pagination, or list them for
`nitro.prerender.routes`.

## Client-only rendering (`ssr: false`)

The composable runs in the browser; `useAsyncData` simply fetches. Needs CORS on the site with exposed headers, and
never a personal API key in the browser.

## Hybrid (`routeRules`)

| Rule | Effect for Exponential content |
|---|---|
| `swr: n` / `isr: n` | Nitro caches the rendered page for *n* seconds; no tag purge (lifetime only) |
| `prerender: true` | built once; rebuild to change |
| `ssr: false` | browser only |
| `cache: false`, `headers: { 'cache-control': 'no-store' }` | for preview and account routes |

Preview routes (reading the `exp_preview` cookie) must not be under `swr`/`isr`.

## Edge presets

`cloudflare-pages`, `cloudflare-module`, `vercel-edge`, `netlify-edge`, `deno-deploy`: the package uses no Node API,
and the client runs on Web standards, so both work there (not tested in CI). The tag index needs a storage that
outlives one request: the Cloudflare KV driver, Upstash, Vercel KV. Secrets come from the platform's environment
through runtime config.

| Preset | Storage for the index | Note |
|---|---|---|
| `cloudflare-*` | `cloudflare-kv-binding` | KV listing is eventually consistent: an entry remembered seconds before a purge may survive it; keep a lifetime |
| `vercel-edge` | Vercel KV / Upstash | one HTTP call per storage call |
| `netlify-edge` | Netlify Blobs / Upstash | as above |
| `deno-deploy` | Deno KV (via a driver) or Upstash | as above |

For a full edge cache with tag purging outside Nuxt, see `@exponentialcms/edge`.
