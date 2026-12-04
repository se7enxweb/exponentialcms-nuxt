# Troubleshooting

**What this is.** Symptoms, causes and fixes for a Nuxt app using `@exponentialcms/nuxt`. **When to use it.** Something
does not behave and the error alone does not say why.

Quick example, what the tag index holds right now (in a Nitro route or task):

```ts
const items = await useStorage('cache').getKeys('exp-tags:');
console.log(items.length, items.slice(0, 20));
```

## The composable

| Symptom | Cause | Fix |
|---|---|---|
| the browser sends the query again after hydration | the key differs between server and client (variables built in another order, or with values only one side has) | build variables identically on both sides; log the key (`exp:<key>:<JSON>`) |
| two components show the same data | the same key for different documents | one key per document |
| `vue-tsc`: property `data` does not exist on type `unknown` | the composable's result is typed `unknown` | cast it ([composable.md](composable.md#typing-the-result)) |
| `useAsyncData` warns it was called outside a component | the composable was called outside setup, a plugin or a composable | call it where Nuxt allows `useAsyncData` |
| `useRuntimeConfig` fails in `composables/exponential.ts` | a module-level client cannot read runtime config | make the client in a plugin |
| `error` holds `ExponentialShieldChallengeError` | the site's request shield wants a browser check | exempt `/api/**` on the site |
| `data.node` is `null` | not readable by the client's user, wrong alias, wrong siteaccess | check `siteaccess`, the alias without a leading `/` |

## The tag index

| Symptom | Cause | Fix |
|---|---|---|
| the webhook answers 204 but a page stays stale | the entry is in another storage mount or another instance; or its key reads as JSON (`123`) | one shared mount; prefixed keys |
| nothing is ever purged | `remember` was never called, or with an empty tag list (`request()` instead of `execute()`) | remember `result.cacheTags` of `execute()` |
| the index grows | leftover items of removed keys | they go with the next `ez-all` purge; schedule one if the site never sends `clear` |
| purges take seconds | an HTTP storage driver and many entries | see [performance.md](performance.md#purges-on-large-sites) |
| tags were ignored | they contain `:`, `/`, spaces or are longer than 200 characters | pass the server's tags unchanged |

## The webhook route

| Symptom | Cause | Fix |
|---|---|---|
| 401 `bad_signature` | wrong secret, or the body was read before the receiver | `NUXT_EXPONENTIAL_WEBHOOK_SECRET`; pass `toWebRequest(event)` |
| 400 `no event` | the site's end point sends `Payload=query` | use `Payload=event` |
| 405 | the route is `.get.ts` | name it `revalidate.post.ts` |
| 500 | the storage failed in `invalidate` | check the driver; the site retries |
