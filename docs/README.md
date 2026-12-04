# Documentation of @exponentialcms/nuxt

**What this is.** The map of every page about `@exponentialcms/nuxt`, the Nuxt integration for Exponential: a query
composable on `useAsyncData`, and a tag index that lets a webhook remove exactly the cached entries that show changed
content. **When to use it.** Start here.

Quick example, the composable in one file:

```ts
// composables/exponential.ts
import { createClient } from '@exponentialcms/client';
import { createUseExponentialQuery } from '@exponentialcms/nuxt';

export const useExponentialQuery = createUseExponentialQuery(createClient({ url: 'https://www.example.com' }), useAsyncData);
```

## What the package is, and is not

| It gives you | It does not give you |
|---|---|
| `createUseExponentialQuery(client, useAsyncData)`: queries that render on the server and hydrate without a second request | a Nuxt module (`modules: [...]`): there is nothing to register in `nuxt.config.ts` |
| `createTagIndex(storage)`: tag-based purging for any unstorage storage (Nitro's `useStorage()`) | the webhook receiver and preview handlers: those come from `@exponentialcms/client`, used in Nitro routes as shown here |
| `keyHash()`, `KeyValueStorage`, `TagIndex`, `UseAsyncData` types | rich text and image components: use `@exponentialcms/vue` (Nuxt runs Vue) |

## Start here

| You are | Read, in this order |
|---|---|
| **new to Exponential or Nuxt** | [getting-started.md](getting-started.md), [exponential-background.md](exponential-background.md), [examples 01 to 03](../examples/README.md), [glossary.md](glossary.md) |
| **a framework developer** building a Nuxt site | [composable.md](composable.md), [caching.md](caching.md), [tag-index.md](tag-index.md), [webhooks-and-revalidation.md](webhooks-and-revalidation.md), [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md), [previews.md](previews.md), [testing.md](testing.md) |
| **operations** (deploying, storage drivers, the CMS side) | [installation.md](installation.md), [configuration.md](configuration.md), [security.md](security.md), [performance.md](performance.md), [troubleshooting.md](troubleshooting.md) |
| **a maintainer** of this package | [maintainers.md](maintainers.md), [api-reference.md](api-reference.md), [upgrading.md](upgrading.md) |

## All pages

| Page | What it covers |
|---|---|
| [getting-started.md](getting-started.md) | from an empty Nuxt app to cached, revalidated pages |
| [installation.md](installation.md) | package managers, Nuxt versions, runtimes and presets |
| [configuration.md](configuration.md) | every parameter and option, runtime config keys |
| [api-reference.md](api-reference.md) | every export, generated from the source's TSDoc |
| [composable.md](composable.md) | deep dive: `createUseExponentialQuery`, keys, typing, options, errors |
| [tag-index.md](tag-index.md) | deep dive: `createTagIndex`, the item layout, drivers, limits |
| [webhooks-and-revalidation.md](webhooks-and-revalidation.md) | deep dive: the Nitro webhook route |
| [previews.md](previews.md) | showing drafts in a Nuxt app with the client's handlers |
| [caching.md](caching.md) | the caches of a Nuxt app and how purging reaches each |
| [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) | SSR, prerendering, hybrid route rules, edge presets |
| [authentication.md](authentication.md) | keys and tokens in Nuxt: runtime config, server-only |
| [errors-and-retries.md](errors-and-retries.md) | errors in the composable and the routes |
| [i18n.md](i18n.md) | languages and siteaccesses, `@nuxtjs/i18n` |
| [testing.md](testing.md) | testing without Nuxt: stand-ins and the mock |
| [security.md](security.md) | secrets, webhooks, drafts, storage |
| [performance.md](performance.md) | payload size, purge cost, drivers |
| [troubleshooting.md](troubleshooting.md), [faq.md](faq.md) | help |
| [exponential-background.md](exponential-background.md) | the server: end point, keys, siteaccesses, content model, cache tags, events, webhooks |
| [glossary.md](glossary.md), [upgrading.md](upgrading.md), [maintainers.md](maintainers.md) | terms, policy, development |

Code blocks of these pages are checked in CI: TypeScript blocks are compiled against the built package with the
ambient names of `scripts/doc-globals.d.ts` standing in for Nuxt's auto-imports (`useAsyncData`, `useStorage`,
`useRuntimeConfig`, `defineNuxtPlugin`, `useNuxtApp`); `vue` blocks are counted, since compiling them needs the SFC
compiler.
