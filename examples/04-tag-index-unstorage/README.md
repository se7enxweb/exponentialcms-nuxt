# 04: The tag index on unstorage

**Shows:** `createTagIndex()` and `TagIndex` (`remember`, `invalidate`) on a real `unstorage` storage under a prefix,
exactly as Nitro's `useStorage('cache')` hands it to a route.

```bash
npm run build && npm run examples -- 04
```

What is stored: one item per tag and cache key, `exp-tags:<tag>:<16 hex digits of the key's hash>`, holding the key.
After `remember('page:/news', ['ez-all', 'c312'])` the storage has `exp-tags:ez-all:ff9f...` and `exp-tags:c312:ff9f...`.

unstorage normalizes keys (`page:/news` is stored as `page:news`); the index stores the key as you gave it and
removes it through the same storage, which normalizes it the same way, so it matches. See
[docs/tag-index.md](../../docs/tag-index.md).
