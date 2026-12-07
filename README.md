# @exponentialcms/nuxt

[![CI](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-nuxt/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md) ![npm: not published yet](https://img.shields.io/badge/npm-not%20published%20yet-lightgrey)

[Nuxt](https://nuxt.com) integration for [Exponential](https://github.com/se7enxweb/exponential): a query composable on
`useAsyncData`, a tag index for the Nitro cache, and the webhook route that drops cached answers when content changes.

> Status: 1.0.0, not published yet. Peer: `@exponentialcms/client`.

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

## Revalidation with the Nitro cache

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

## Features

- **`createUseExponentialQuery(client, useAsyncData)`**: Exponential queries on Nuxt's `useAsyncData`, rendered on the
  server and hydrated without a second request; variables are part of the payload key.
- **`createTagIndex(storage)`**: tag-based purging for Nitro's `useStorage()` or any unstorage driver, one small item
  per tag and key, safe under concurrent renders.
- **`keyHash()`**, and the `KeyValueStorage`, `TagIndex` and `UseAsyncData` types for adapters and tests.
- No Nuxt module to register, no import of Nuxt: works with Nuxt 3 and 4 and in tests without Nuxt.

## Compatibility

| | Supported | Tested in CI |
|---|---|---|
| Node.js | 20, 22, 24 | yes |
| Nuxt | 3.x, 4.x | no (the package uses only `useAsyncData`'s call signature) |
| h3 / unstorage (Nitro 2) | 1.x | yes, the examples run them |
| `@exponentialcms/client` | `^1.0.0` (peer) | yes |
| Module formats | ESM and CommonJS, typed | yes |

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

## Development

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
