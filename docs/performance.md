# Performance

**What this is.** What costs time in a Nuxt app on Exponential, and what this package adds. **When to use it.**
Slow pages, large payloads, slow purges.

Quick example, a smaller payload with `pick`:

```ts
import { createClient } from '@exponentialcms/client';
import { createUseExponentialQuery } from '@exponentialcms/nuxt';

const use = createUseExponentialQuery(createClient({ url: 'https://www.example.com' }), useAsyncData);
await use('teaser', '{ node(urlAlias: "news") { name url intro { html } } }', undefined, { pick: ['node'] });
```

## Costs

| Step | Cost | Lever |
|---|---|---|
| a server render's queries | one request each to the site (1 ms cached persisted, about 50 ms ad-hoc on the site) | persisted queries; one query per page; cache server routes |
| the payload | the answer is serialized into the HTML | ask only for shown fields; `pick` / `transform` |
| hydration | none: the payload answers | keep keys stable so the browser finds the entry |
| `remember` | one storage write per valid tag, sequentially | memory/Redis: microseconds to a millisecond each |
| `invalidate` | one `getKeys` per tag, then a read and two deletes per item | with HTTP drivers a purge of `ez-all` over thousands of entries takes seconds; the site waits for the webhook answer up to its timeout |
| `keyHash` | a loop over the key's characters | negligible |

## Purges on large sites

`ez-all` is on every entry, so a whole cache clear on the site visits every item. With an HTTP driver and many
entries, answer the webhook quickly and purge in the background:

```ts
import { createWebhookReceiver } from '@exponentialcms/client';
import { createTagIndex } from '@exponentialcms/nuxt';

const index = createTagIndex(useStorage('cache'));
export const receiveFast = createWebhookReceiver({
  secret: useRuntimeConfig().exponentialWebhookSecret,
  invalidate: (tags) => {
    void index.invalidate(tags).catch((error) => console.error('purge failed', error)); // not awaited
  },
});
```

The trade-off: a failed background purge is not retried by the site. Prefer awaiting unless purges are slow.

## Rate limits

Server renders share your server's IP in the site's anonymous limit (120 per minute). Cache, persist, or use a public
read key with its own limit.
