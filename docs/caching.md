# Caching and revalidation in a Nuxt app

**What this is.** The caches a Nuxt app built on Exponential can have, which of them this package purges, and how to
make every one of them follow content changes. **When to use it.** Planning caching for a Nuxt site, or debugging a
page that stays stale.

Quick example, a cached Nitro route purged by tag:

```ts
import { createTagIndex } from '@exponentialcms/nuxt';

const storage = useStorage('cache');
const index = createTagIndex(storage);
const result = await client.execute('{ node(urlAlias: "news") { name } }');
await storage.setItem('page:/news', result.data);
await index.remember('page:/news', result.cacheTags);
// later, from the webhook route: await index.invalidate(['c312', 'l868'])
```

## The caches

| Cache | Where | Purged by | Package support |
|---|---|---|---|
| Exponential's response cache | the site | the site itself, on every publish | nothing to do |
| the Nuxt payload | each rendered page (HTML) | is part of the page; follows the page's cache | composable |
| your entries in Nitro storage | `useStorage(...)` | `index.invalidate(tags)` from the webhook route | **tag index** |
| Nitro route rules (`swr`, `isr`, `cache`) | Nitro's cache storage, keyed by route | lifetime only; Nitro has no purge by tag | see below |
| `defineCachedEventHandler` / `defineCachedFunction` | Nitro's cache storage, keys Nitro makes | lifetime only, or remove by key | see below |
| a CDN in front | edge | the CDN's purge API, from the webhook route | client's `cdnCacheTagHeaders` |

## Your own entries (the tag index)

The precise path: write an entry under a key of your choice, remember its tags, purge by event. Use it for rendered
fragments, feeds, sitemaps, search indexes, API routes. See [tag-index.md](tag-index.md).

## Route rules and cached handlers

Nitro's `routeRules: { '/news/**': { swr: 600 } }` and `defineCachedEventHandler` key their entries themselves
(`nitro:routes:...`, `nitro:handlers:...`). The tag index cannot know those keys unless you remember them. Two
options:

1. **Short lifetimes** (`swr: 60`): simple, no purge, content at most a minute old.
2. **Remember Nitro's key**: a cached handler with a fixed `getKey` lets you compute the storage key and remember it
   with the answer's tags. The exact key format belongs to Nitro and may change between versions; check
   `await useStorage('cache').getKeys('nitro:')` in your version before relying on it.

## The CDN

If a CDN caches your pages, tag the HTML response with the tags of every query of the page (the client's
`applyCacheTags` in a Nitro middleware or route) and call the CDN's purge API from the webhook route's `invalidate`,
next to `index.invalidate`.

## Pages in the browser

After hydration, client-side navigation runs the composable's queries in the browser against the site; nothing to
purge there. `refreshNuxtData()` re-runs them on demand.

## Checklist

- [ ] every entry you cache in Nitro storage is remembered with all its tags
- [ ] cache keys have a non-JSON prefix (`page:`)
- [ ] one shared storage for entries and index in production
- [ ] a webhook end point with `clear` among its events
- [ ] lifetimes on route rules as the fallback
- [ ] previews and signed-in pages never cached
