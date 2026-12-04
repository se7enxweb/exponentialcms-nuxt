# The tag index (deep dive)

**What this is.** Everything about `createTagIndex`: what it stores, how `remember` and `invalidate` work, which
storage drivers fit, concurrency, cost, and its known limits. **When to use it.** Any Nuxt server route or Nitro task
that caches what it built from Exponential answers and must drop it when content changes.

Quick example:

```ts
import { createTagIndex } from '@exponentialcms/nuxt';

const index = createTagIndex(useStorage('cache'));
await index.remember('page:/news', ['ez-all', 'c312', 'l868']); // after caching the page
await index.invalidate(['c312']);                                // from the webhook route: removes page:/news
```

## Why an index

Exponential names what every answer shows in cache tags (`c312` object, `l868` location, `pl556` parent ...), and its
webhooks name the tags an event touches. A key-value store cannot look entries up by tag. The index adds that: for each
tag, the keys whose entries carry it.

## The layout

`remember('page:/news', ['ez-all', 'c312'])` writes:

| Item key | Value |
|---|---|
| `exp-tags:ez-all:ff9ff60a1fa8fe02` | `page:/news` |
| `exp-tags:c312:ff9ff60a1fa8fe02` | `page:/news` |

`<prefix><tag>:<keyHash(key)>`. One item per pair, never a list per tag, so:

- two renders remembering at the same moment never overwrite each other (no read-modify-write);
- no item grows with the number of pages, although every answer carries `ez-all`;
- `remember` is idempotent: the same pair writes the same item again.

## invalidate

For each valid tag, in order: `getKeys('<prefix><tag>:')`, then for each item read the key it holds, remove that key
(once per call), and remove the item. It returns the keys it removed.

```text
invalidate(['c312', 'l868'])
  getKeys('exp-tags:c312:') -> ['exp-tags:c312:ff9f...']
    getItem -> 'page:/news'; removeItem('page:/news'); removeItem('exp-tags:c312:ff9f...')
  getKeys('exp-tags:l868:') -> ['exp-tags:l868:ff9f...']
    getItem -> 'page:/news' (already removed in this call: skipped); removeItem('exp-tags:l868:ff9f...')
```

## Tags

Only tags matching `^[A-Za-z0-9_.-]{1,200}$` are indexed or invalidated; others are skipped without an error. That
covers every tag the server sends (`ez-all`, `c12`, `pl2`, `dq`) and tags with the webhook receiver's `tagPrefix`
(`site_c12`). It refuses `:` and `/`, which unstorage reads as key separators.

## Drivers

| Storage | Fits | Notes |
|---|---|---|
| Nitro `useStorage('cache')` (memory by default) | yes | per process: a purge reaches only the instance that received the webhook |
| unstorage `fs` | yes | one machine; `getKeys` walks a directory |
| unstorage `redis` | yes | shared by every instance; `getKeys` uses `SCAN` |
| unstorage `cloudflare-kv-binding` | yes, with care | `list` is eventually consistent (an item written seconds ago may not be listed yet) |
| Vercel KV / Upstash | yes | HTTP per call: purges cost one request per item |
| your own adapter | yes | implement the four methods ([example 07](../examples/07-custom-storage/)) |

Configure a mount in `nuxt.config.ts` (`nitro.storage`) and pass `useStorage('<mount>')`. The cache entries and the
index items must be in the **same** storage, so `invalidate` can remove the entries.

## Where to call remember

After writing the entry:

```ts
import { createTagIndex } from '@exponentialcms/nuxt';

const storage = useStorage('cache');
const index = createTagIndex(storage);

async function renderAndCache(key: string): Promise<unknown> {
  const result = await client.execute('{ node(urlAlias: "news") { name } }');
  await storage.setItem(key, result.data);            // 1. the entry
  await index.remember(key, result.cacheTags);        // 2. its tags
  return result.data;
}
```

A page built from several queries remembers the union of their tags (`[...a.cacheTags, ...b.cacheTags]`; duplicates
are written once).

## Known limits

| Limit | Effect | What to do |
|---|---|---|
| **Cache keys that read as JSON** (`123`, `true`, `null`, `[1]`) | unstorage parses the item's value back into a number or boolean; `invalidate` only removes string values, so such an entry is **never removed** (a bug of this version, shown in [example 04](../examples/04-tag-index-unstorage/)) | give every cache key a non-JSON prefix (`page:`, `feed:`) |
| **Leftover items** | `invalidate(['c312'])` removes the entry and its `c312` item, not its `ez-all` or `l868` items; they stay until their tag is invalidated and then name the key again (harmless: removing a missing key is a no-op, and the returned list includes it) | none needed; `ez-all` (every full clear on the site) sweeps them |
| **Race between writing and remembering** | a webhook arriving between `setItem` and `remember` finds no item: the entry stays stale | remember right after writing; give entries a `ttl` where the driver supports it |
| **Sequential calls** | `remember` and `invalidate` await one storage call at a time | fine for memory and Redis; with HTTP drivers a purge of `ez-all` over thousands of pages takes seconds |
| **Hash collisions** | two keys with the same 64-bit hash share an item; one would not be purged | practically impossible (2^-64 per pair) |
| **Per-process memory** | the default memory driver is not shared between instances or serverless invocations | use a shared driver in production |
| **No lifetime on items** | items have no TTL of their own | a periodic `invalidate(['ez-all'])` (a Nitro task) clears everything |

## Size

Per cached entry with *n* valid tags: *n* items of about 40 bytes of key and the cache key as value. A page typically
has 5 to 30 tags.
