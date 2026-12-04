# 07: Your own storage

**Shows:** the `KeyValueStorage` interface, `TagIndex`, `keyHash()`, and the `prefix` argument of `createTagIndex()`.

```bash
npm run build && npm run examples -- 07
```

| Method | Called by | Must |
|---|---|---|
| `getItem(key)` | `invalidate` | return the stored value (`exp-key:<cache key>`, a string) or anything else when missing |
| `setItem(key, value)` | `remember` | store the value under the key |
| `removeItem(key)` | `invalidate` | remove the key; removing a missing key must not throw |
| `getKeys(base)` | `invalidate` | return every key that starts with `base` |

Each may be sync or async. A Redis adapter maps them to `GET`, `SET`, `DEL` and `SCAN ... MATCH <base>*`; a
Cloudflare KV binding to `get`, `put`, `delete` and `list({ prefix })` (which pages after 1000 keys: your adapter must
follow the cursor). See [docs/tag-index.md](../../docs/tag-index.md).
