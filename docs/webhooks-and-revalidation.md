# Webhooks and revalidation in Nuxt (deep dive)

**What this is.** The Nitro route that receives Exponential's webhooks and purges the tag index, step by step, with
its failure modes. The receiver comes from `@exponentialcms/client`; this package supplies the index it purges.
**When to use it.** Whenever your Nuxt app caches anything built from Exponential.

Quick example:

```ts
// server/api/revalidate.post.ts
import { createWebhookReceiver, webhookResponse } from '@exponentialcms/client';
import { createTagIndex } from '@exponentialcms/nuxt';
import { defineEventHandler, toWebRequest } from 'h3';

const index = createTagIndex(useStorage('cache'));
const receive = createWebhookReceiver({
  secret: useRuntimeConfig().exponentialWebhookSecret,
  invalidate: async (tags) => void (await index.invalidate(tags)),
});
export default defineEventHandler(async (event) => webhookResponse(await receive(toWebRequest(event))));
```

## 1. Set up the end point on the site

```bash
./console exp:graphql:webhooks --add=nuxt --url=https://www.example.com/api/revalidate \
    --events=publish,update,move,hide,reveal,trash,delete,clear --apply
./console exp:graphql:webhooks --test=nuxt --apply
```

The signing secret is printed once. Set it as `NUXT_EXPONENTIAL_WEBHOOK_SECRET` in every environment that serves the
route. Include `clear`: a whole cache clear on the site then purges `ez-all`.

## 2. What happens on a delivery

| Step | Done by | Failure answer |
|---|---|---|
| method must be `POST` | receiver | 405 |
| body read, at most 1 MiB | receiver | 413 |
| signature over the raw body and timestamp checked | receiver | 401 (`missing`, `stale_timestamp`, `bad_signature`) |
| JSON parsed, `data.contentEvent` present | receiver | 400 |
| duplicate delivery id (this process) | receiver | 200 `duplicate` |
| tags computed (`tagsForEvent`) | receiver | |
| `index.invalidate(tags)` | this package | a thrown storage error: 500, the site retries |
| answer | receiver | 204 |

`toWebRequest(event)` (h3) gives the receiver the exact bytes sent, so the signature matches. Do not read the body
with `readBody` first: the stream can be read once.

## 3. Several instances

Each instance has its own memory storage and its own duplicate memory. A webhook reaches **one** instance. Unless the
storage is shared (Redis, KV), the other instances keep their stale entries. Use a shared driver for the `cache` mount
in production, or route the webhook to every instance.

## 4. Prefixes for several sites

When one storage serves several Nuxt sites, give each a prefix in both places:

```ts
import { createWebhookReceiver } from '@exponentialcms/client';
import { createTagIndex } from '@exponentialcms/nuxt';

const index = createTagIndex(useStorage('cache'), 'blog-tags:');
const receive = createWebhookReceiver({
  secret: useRuntimeConfig().exponentialWebhookSecret,
  tagPrefix: 'blog_',   // tags reach invalidate as blog_c312 ...
  invalidate: async (tags) => void (await index.invalidate(tags)),
});
```

Then `remember` the same prefixed tags (`result.cacheTags.map((t) => 'blog_' + t)`).

## 5. Beyond the index

`invalidate` receives the tags and the event; do more there if needed:

```ts
import { createWebhookReceiver, sdkEventName } from '@exponentialcms/client';
import { createTagIndex } from '@exponentialcms/nuxt';

const index = createTagIndex(useStorage('cache'));
export const receiveAndLog = createWebhookReceiver({
  secret: useRuntimeConfig().exponentialWebhookSecret,
  invalidate: async (tags, event) => {
    const removed = await index.invalidate(tags);
    console.info(`${sdkEventName(event.event)} of object ${event.objectId ?? '-'}: ${removed.length} entries removed`);
  },
});
```

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| always 401 `bad_signature` | wrong secret, or the body was read before the receiver | check `NUXT_EXPONENTIAL_WEBHOOK_SECRET`; pass `toWebRequest(event)` untouched |
| 401 `stale_timestamp` | the server's clock is off | NTP |
| 204 but pages stay stale | the entries are in another storage or another instance, or their keys read as JSON | one shared mount; prefixed keys ([tag-index.md](tag-index.md#known-limits)) |
| deliveries pile up on the site | the route answers 5xx (storage down) | `./console exp:graphql:webhooks --log` |
