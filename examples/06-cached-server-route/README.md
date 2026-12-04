# 06: A cached server route

**Shows:** the pattern the tag index is for: a Nitro server route caches what it renders under a key of its own,
calls `index.remember(key, result.cacheTags)`, serves later requests from the cache, and renders again after a webhook
invalidated the key.

```bash
npm run build && npm run examples -- 06
```

Order matters: write the entry, **then** remember its tags. A webhook that arrives between the two finds no index
item yet and leaves a stale entry; keep the window short, and give entries a lifetime as a safety net
(`setItem(key, value, { ttl })` on drivers that support it). See [docs/caching.md](../../docs/caching.md).
