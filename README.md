# @exponentialcms/nuxt

[![CI](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/live.yml)

[Nuxt](https://nuxt.com) integration for [Exponential](https://github.com/se7enxweb/exponential): a query composable on
`useAsyncData`, a tag index for the Nitro cache, and the webhook route that drops cached answers when content changes.

> Status: 1.0.0, not published yet. Peer: `@exponentialcms/client`.

```ts
// composables/exponential.ts
import { createClient } from '@exponentialcms/client';
import { createUseExponentialQuery } from '@exponentialcms/nuxt';

export const client = createClient({ url: 'https://www.example.com', siteaccess: 'site' });
export const useExponentialQuery = createUseExponentialQuery(client, useAsyncData);
```

```vue
<script setup lang="ts">
const { data } = await useExponentialQuery('about', '{ node(urlAlias: "about") { name } }');
</script>
<template><h1>{{ data?.node?.name }}</h1></template>
```

The key of `useAsyncData` is your key and the variables, so the server's answer hydrates the page without a second
request. The document is not part of the key: give each document its own key. To read the address from
`useRuntimeConfig()`, make the client in a plugin (`defineNuxtPlugin`), since that needs the Nuxt context.

## Revalidation with the Nitro cache

```ts
// server/api/revalidate.post.ts
import { createWebhookReceiver, webhookResponse } from '@exponentialcms/client';
import { createTagIndex } from '@exponentialcms/nuxt';

const index = createTagIndex(useStorage('cache'));
const receive = createWebhookReceiver({
  secret: useRuntimeConfig().exponentialWebhookSecret,
  invalidate: (tags) => index.invalidate(tags),
});
export default defineEventHandler(async (event) => webhookResponse(await receive(toWebRequest(event))));
```

Wherever you cache an answer under a key, call `index.remember(key, result.cacheTags)`; a webhook then removes
exactly the entries that show the changed content (`ez-all` after a whole cache clear on the site). The index keeps
one small item per tag and key (`exp-tags:<tag>:<hash>`), so renders running at the same time never lose each other's
entries; tags with the receiver's `tagPrefix` in front work as well.

## License

GNU General Public License v2.0 or (at your option) any later version. Copyright (C) Exponential Foundation and 7x.
