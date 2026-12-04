# Getting started

**What this is.** A guided first hour with `@exponentialcms/nuxt`: install, a client, the query composable, a page,
then a cached server route that a webhook purges. **When to use it.** You have a Nuxt 3 or 4 app (or are starting
one) and an Exponential site with the GraphQL API switched on.

Quick example, the whole read path:

```ts
// composables/exponential.ts
import { createClient } from '@exponentialcms/client';
import { createUseExponentialQuery } from '@exponentialcms/nuxt';

export const useExponentialQuery = createUseExponentialQuery(
  createClient({ url: 'https://www.example.com', siteaccess: 'site' }),
  useAsyncData,
);
```

```vue
<!-- pages/about.vue -->
<script setup lang="ts">
const { data } = await useExponentialQuery('about', '{ node(urlAlias: "about") { name } }');
</script>
<template><h1>{{ data?.node?.name }}</h1></template>
```

## Before you start

| You need | Check |
|---|---|
| Node.js 20 or later | `node --version` |
| Nuxt 3 or 4 | `npx nuxi info` |
| an Exponential 6 site with the GraphQL API on in a siteaccess | `curl -s https://<host>/api/graphql -H 'Content-Type: application/json' -d '{"query":"{siteaccess{name}}"}'` |

## Step 1: install

```bash
npm install @exponentialcms/nuxt @exponentialcms/client
```

Both are needed: `@exponentialcms/client` is a peer dependency, and the webhook receiver comes from it.

## Step 2: the client and the composable

Put the address in runtime config, so it can differ per environment (`NUXT_PUBLIC_EXPONENTIAL_URL`):

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  runtimeConfig: {
    exponentialWebhookSecret: '',                 // server only: NUXT_EXPONENTIAL_WEBHOOK_SECRET
    public: { exponentialUrl: 'https://www.example.com', exponentialSiteaccess: 'site' }, // NUXT_PUBLIC_EXPONENTIAL_URL ...
  },
});
```

`useRuntimeConfig()` needs the Nuxt context, so make the client in a plugin:

```ts
// plugins/exponential.ts
import { createClient } from '@exponentialcms/client';
import { createUseExponentialQuery } from '@exponentialcms/nuxt';

export default defineNuxtPlugin(() => {
  const { exponentialUrl, exponentialSiteaccess } = useRuntimeConfig().public;
  const client = createClient({ url: exponentialUrl, siteaccess: exponentialSiteaccess });
  return { provide: { exponentialQuery: createUseExponentialQuery(client, useAsyncData) } };
});
```

(`Ref` is Vue's, auto-imported in a Nuxt component.) A fixed address can live in a composable file instead (the quick example above).

## Step 3: a page

```vue
<!-- pages/[...slug].vue -->
<script setup lang="ts">
const route = useRoute();
const alias = (route.params.slug as string[] | undefined)?.join('/') ?? '';
const { $exponentialQuery } = useNuxtApp();
// the composable returns what useAsyncData returns, typed unknown: give it the shape you read
const { data, error } = (await $exponentialQuery(
  'page',
  'query Page($alias: String) { node(urlAlias: $alias) { name url } }',
  { alias },
)) as { data: Ref<{ node: { name: string; url: string | null } | null } | null>; error: Ref<unknown> };
if (error.value || !data.value?.node) throw createError({ statusCode: 404 });
</script>
<template><h1>{{ data.node.name }}</h1></template>
```

On the server the query runs and its answer goes into the payload under `exp:page:{"alias":"..."}`; in the browser
the page hydrates from that payload without asking the site again. The composable's return is typed `unknown` (see
[composable.md](composable.md#typing-the-result)); in a `.vue` file with `vue-tsc`, cast it.

## Step 4: cache a server route, and purge it

A server route that renders from Exponential can keep its output in Nitro's storage and remember the answer's cache
tags:

```ts
// server/routes/feed.get.ts
import { createTagIndex } from '@exponentialcms/nuxt';
import { defineEventHandler } from 'h3';

const storage = useStorage('cache');
const index = createTagIndex(storage);

export default defineEventHandler(async () => {
  // unstorage parses JSON it reads back, so store the data itself, not a JSON string of it
  const cached = await storage.getItem('feed:latest');
  if (cached !== null) return cached;
  const result = await client.execute<{ children: { nodes: { name: string }[] } }>('{ children(parentId: 2, limit: 10) { nodes { name } } }');
  await storage.setItem('feed:latest', result.data.children.nodes);
  await index.remember('feed:latest', result.cacheTags);
  return result.data.children.nodes;
});
```

## Step 5: the webhook route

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

On the site, once:

```bash
./console exp:graphql:webhooks --add=nuxt --url=https://www.example.com/api/revalidate \
    --events=publish,update,move,hide,reveal,trash,delete,clear --apply
```

The command prints the signing secret once: set it as `NUXT_EXPONENTIAL_WEBHOOK_SECRET`.

## Where next

| You want to | Read |
|---|---|
| understand keys, typing and options of the composable | [composable.md](composable.md) |
| the tag index in depth, drivers and limits | [tag-index.md](tag-index.md) |
| previews of drafts | [previews.md](previews.md) |
| prerendering, hybrid rendering, edge presets | [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) |
| run it without Nuxt in tests | [testing.md](testing.md) |
| copy-paste programs | [examples/](../examples/README.md) |
