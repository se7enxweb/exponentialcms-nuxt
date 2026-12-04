# 05: The revalidation route

**Shows:** `createTagIndex()` behind the client's `createWebhookReceiver()` in a real h3 route (`defineEventHandler`,
`toWebRequest`), as `server/api/revalidate.post.ts` of a Nuxt app is. A signed webhook removes exactly the cached
pages that show the changed content; a forged one is refused.

```bash
npm run build && npm run examples -- 05
```

In a Nuxt app the file is:

```ts
// server/api/revalidate.post.ts
import { createWebhookReceiver, webhookResponse } from '@exponentialcms/client';
import { createTagIndex } from '@exponentialcms/nuxt';
import { defineEventHandler, toWebRequest } from 'h3';
import type { KeyValueStorage } from '@exponentialcms/nuxt';

declare function useStorage(base: string): KeyValueStorage;      // auto-imported in Nitro
declare function useRuntimeConfig(): { exponentialWebhookSecret: string }; // auto-imported in Nitro

const index = createTagIndex(useStorage('cache'));
const receive = createWebhookReceiver({
  secret: useRuntimeConfig().exponentialWebhookSecret,
  invalidate: async (tags) => void (await index.invalidate(tags)),
});
export default defineEventHandler(async (event) => webhookResponse(await receive(toWebRequest(event))));
```

`toWebRequest(event)` hands the receiver the raw body, which the signature is checked over. Set the webhook up on the
site with `./console exp:graphql:webhooks --add=front --url=https://www.example.com/api/revalidate --events=publish,update,move,hide,reveal,trash,delete,clear --apply`.
