# @exponentialcms/nuxt

[![CI](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

[Nuxt](https://nuxt.com) integration for [Exponential](https://github.com/se7enxweb/exponential), for Nuxt developers
who render Exponential content on their pages: a query composable on `useAsyncData`, a tag index for the Nitro cache,
the webhook route that drops cached answers when content changes, and the rich text and image components
(`ExpRichText`, `ExpImage` from `@exponentialcms/nuxt/components`).

## Install

> Not on npm yet: the first release is being prepared. Until then install it from GitHub:
> `npm i github:se7enxweb/exponentialcms-nuxt` (and the same for `exponentialcms-client` and, for the components,
> `exponentialcms-vue` and `exponentialcms-richtext`).

```sh
npm i @exponentialcms/nuxt @exponentialcms/client
# for the rich text and image components
npm i @exponentialcms/vue @exponentialcms/richtext
```

| Peer dependency | Version | Needed for |
|---|---|---|
| `@exponentialcms/client` | `^1.0.0` | everything |
| `@exponentialcms/vue` | `^1.0.0` (optional) | `@exponentialcms/nuxt/components` |
| `vue` | `^3.4.0` (optional; Nuxt has it) | `@exponentialcms/nuxt/components` |
| `@exponentialcms/richtext` | `^1.0.0` (a peer of `@exponentialcms/vue`) | `ExpRichText` |

Nuxt 3 or 4 with Nitro. Exponential 6.0.15 or later (main) with the GraphQL API switched on serves the queries.

## Quick start

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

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

Rich text and images on a page:

```ts
// components/ExpRichText.ts and components/ExpImage.ts: Nuxt registers them as <ExpRichText> and <ExpImage>
export { ExpRichText as default } from '@exponentialcms/nuxt/components';
```

```vue
<script setup lang="ts">
const { data } = await useExponentialQuery('article', `{ node(urlAlias: "news/hello") { name
  body { xml links { urlId nodeId objectId href anchor } }
  image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } } }`);
</script>
<template>
  <article v-if="data?.node">
    <h1>{{ data.node.name }}</h1>
    <ExpImage :image="data.node.image" alias="i1200" :src-set-aliases="['i480', 'i1200']" sizes="100vw" />
    <ExpRichText :xml="data.node.body.xml" :links="data.node.body.links" :heading-offset="1" />
  </article>
</template>
```

### Revalidation with the Nitro cache

```ts
// server/api/revalidate.post.ts
import { createWebhookReceiver, webhookResponse } from '@exponentialcms/client';
import { createTagIndex } from '@exponentialcms/nuxt';

const index = createTagIndex(useStorage('cache'));
const receive = createWebhookReceiver({
  secret: useRuntimeConfig().exponentialWebhookSecret,
  invalidate: async (tags) => void (await index.invalidate(tags)),
});
export default defineEventHandler(async (event) => webhookResponse(await receive(toWebRequest(event))));
```

Wherever you cache an answer under a key, call `index.remember(key, result.cacheTags)`; a webhook then removes
exactly the entries that show the changed content (`ez-all` after a whole cache clear on the site). The index keeps
one small item per tag and key (`exp-tags:<tag>:<hash>`), so renders running at the same time never lose each other's
entries; tags with the receiver's `tagPrefix` in front work as well.

### Features

- **`createUseExponentialQuery(client, useAsyncData)`**: Exponential queries on Nuxt's `useAsyncData`, rendered on the
  server and hydrated without a second request; variables are part of the payload key.
- **`createTagIndex(storage)`**: tag-based purging for Nitro's `useStorage()` or any unstorage driver, one small item
  per tag and key, safe under concurrent renders.
- **`keyHash()`**, and the `KeyValueStorage`, `TagIndex` and `UseAsyncData` types for adapters and tests.
- **`ExpRichText`, `ExpImage`, `richTextNodes`** (`@exponentialcms/nuxt/components`): the components of
  `@exponentialcms/vue`, passed on so a Nuxt app imports everything from one package. Rich text renders as VNodes
  (never `v-html`), links keep a safe scheme; images get width, height, srcset, sizes and `loading="lazy"`.
- No Nuxt module to register, no import of Nuxt: works with Nuxt 3 and 4 and in tests without Nuxt.

## API reference

Every export with its signature and an example: [docs/api-reference.md](docs/api-reference.md), generated from the
TSDoc of the source (`npm run docs:api`).

| Export | From | What it is |
|---|---|---|
| `createUseExponentialQuery(client, useAsyncData)` | `@exponentialcms/nuxt` | makes the query composable on Nuxt's `useAsyncData` |
| `createTagIndex(storage, prefix?)` | `@exponentialcms/nuxt` | the tag index: `remember(key, tags)`, `invalidate(tags)` |
| `keyHash(key)` | `@exponentialcms/nuxt` | the short hash the index items are named by |
| `ExpRichText`, `richTextNodes` | `@exponentialcms/nuxt/components` | a rich text field as Vue elements (`@exponentialcms/vue`'s, passed on) |
| `ExpImage` | `@exponentialcms/nuxt/components` | an `<img>` of an image alias with srcset and lazy loading (`@exponentialcms/vue`'s) |
| types | both | `UseAsyncData`, `KeyValueStorage`, `TagIndex`; `RichTextRenderers`, `RichTextLinkProps` |

## Configuration

Every option with type, default and an example: [docs/configuration.md](docs/configuration.md). The client itself (URL,
siteaccess, keys, timeouts, retries) is configured in `@exponentialcms/client`; the props of `ExpRichText` and
`ExpImage` are those of `@exponentialcms/vue` (its README and docs/configuration.md).

| Option | Type | Default | Description |
|---|---|---|---|
| `createUseExponentialQuery(client, ...)` `client` | `Pick<ExponentialClient, 'request'>` | (required) | runs the queries |
| `createUseExponentialQuery(..., useAsyncData)` | `UseAsyncData` | (required) | Nuxt's `useAsyncData` |
| composable `key` | `string` | (required) | the payload key is `exp:<key>` or `exp:<key>:<JSON of the variables>` |
| composable `options` | `Record<string, unknown>` | none | passed to `useAsyncData` unchanged (`lazy`, `server`, `transform` ...) |
| `createTagIndex(storage, ...)` `storage` | `KeyValueStorage` | (required) | Nitro's `useStorage()`, an unstorage storage, or your adapter |
| `createTagIndex(..., prefix)` | `string` | `exp-tags:` | start of every index item key |

## Errors

The package throws no errors of its own; it passes on those of the client and of your storage. Details:
[docs/errors-and-retries.md](docs/errors-and-retries.md).

| Error | When |
|---|---|
| `ExponentialError` subclasses of the client (`graphql`, `http`, `rate-limited`, `network`, `timeout`, `invalid-response`) | a query fails: in `useAsyncData`'s `error` in the composable, thrown in a server route |
| your storage's errors | `index.remember()` or `index.invalidate()` fails: thrown; in the webhook route the site retries the delivery |
| webhook refusals (400, 401, 405, 413) | the client's webhook receiver refuses a delivery (bad signature, wrong method, too large) |

The components throw nothing: unsafe or missing values render nothing.

## Runtime compatibility

| Runtime | Supported | Tested in CI |
|---|---|---|
| Node.js 20, 22, 24 | yes | yes (every push) |
| Nuxt 3.x, 4.x | yes | not tested in CI (the package uses only `useAsyncData`'s call signature, no Nuxt import) |
| Nitro 2 (h3 1.x, unstorage 1.x) | yes | yes: the examples run h3 and unstorage |
| Vue (components) | 3.4 and later | yes: the tests render the components with `vue/server-renderer` 3.5 |
| Bun, Deno, edge presets of Nitro | expected | not tested in CI (no Node-only API in the package) |
| Module formats | ESM and CommonJS, typed | yes |

## Security

- Keep API keys and the webhook secret in server-only runtime config (`exponentialApiKey`,
  `exponentialWebhookSecret`): only `runtimeConfig.public` reaches the browser bundle. A client made for the browser
  should be anonymous or sign in as the visitor.
- The webhook route checks the signature of every delivery (the client's receiver) before it removes anything.
- `ExpRichText` never inserts HTML and keeps only safe link addresses; `ExpImage` refuses `javascript:` and `data:`
  addresses.

More in [docs/security.md](docs/security.md).

## Related packages

- [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client): the GraphQL client, the webhook receiver, previews
- [@exponentialcms/vue](https://github.com/se7enxweb/exponentialcms-vue): the plugin, composable and components this package's components come from
- [@exponentialcms/richtext](https://github.com/se7enxweb/exponentialcms-richtext): the rich text parser
- [@exponentialcms/query](https://github.com/se7enxweb/exponentialcms-query): a typed query builder
- [create-exponentialcms](https://github.com/se7enxweb/create-exponentialcms): a new app wired to a site

## Documentation

Start at **[docs/README.md](docs/README.md)**, with reading paths for beginners, framework developers, operations and
maintainers.

| | |
|---|---|
| [Getting started](docs/getting-started.md), [Installation](docs/installation.md), [Configuration](docs/configuration.md) | set-up |
| [The composable](docs/composable.md), [The tag index](docs/tag-index.md), [Webhooks](docs/webhooks-and-revalidation.md), [Previews](docs/previews.md) | deep dives |
| [Caching](docs/caching.md), [SSR, prerendering, edge](docs/rendering-ssr-ssg-edge.md), [Authentication](docs/authentication.md), [Errors](docs/errors-and-retries.md), [Languages](docs/i18n.md) | guides |
| [Testing](docs/testing.md), [Security](docs/security.md), [Performance](docs/performance.md) | operations |
| [API reference](docs/api-reference.md), [Exponential background](docs/exponential-background.md), [Glossary](docs/glossary.md) | reference |
| [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md), [Upgrading](docs/upgrading.md), [Maintainers](docs/maintainers.md) | help and policy |
| [Examples](examples/README.md) | 7 runnable programs |

Exponential itself: [doc.exponential.earth](https://doc.exponential.earth/) and
[github.com/se7enxweb/exponential](https://github.com/se7enxweb/exponential).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

### Development

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples
```

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
