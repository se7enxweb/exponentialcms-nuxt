# Configuration reference

**What this is.** Every parameter and option of `@exponentialcms/nuxt`, the runtime config keys these documents use,
and the options of the client functions used alongside it. **When to use it.** Whenever you pass an argument and want
to know exactly what it does.

Quick example, every parameter set:

```ts
import { createClient } from '@exponentialcms/client';
import { createTagIndex, createUseExponentialQuery } from '@exponentialcms/nuxt';

const use = createUseExponentialQuery(createClient({ url: 'https://www.example.com' }), useAsyncData);
const result = await use('menu', '{ children(parentId: 2) { nodes { name } } }', undefined, { lazy: true, server: true });
const index = createTagIndex(useStorage('cache'), 'site-a-tags:');
```

There is no Nuxt module and nothing to put into `nuxt.config.ts` for this package itself.

## `createUseExponentialQuery(client, useAsyncData)`

| Parameter | Type | Default | Description |
|---|---|---|---|
| `client` | `Pick<ExponentialClient, 'request'>` | (required) | Runs the queries. Any object with the client's `request()`: an `ExponentialClient`, a client made with `with()`, or a stand-in in tests. Its options (siteaccess, auth, retries, timeout) apply to every query. |
| `useAsyncData` | `UseAsyncData` | (required) | Nuxt's `useAsyncData`. Must be called where Nuxt allows it: in `<script setup>`, a composable or a plugin. |

## The composable: `useExponentialQuery(key, document, variables?, options?)`

| Parameter | Type | Default | Description |
|---|---|---|---|
| `key` | `string` | (required) | Your name for the query. The payload key is `exp:<key>` (no variables) or `exp:<key>:<JSON of the variables>`. One key per document. |
| `document` | `TypedDocument<TData, TVariables> \| string` | (required) | The query text; a `gql<Data, Variables>` document types `TData`. |
| `variables` | `TVariables` | none | Passed to `client.request()` and made part of the key with `JSON.stringify`: same values in another order give another key. |
| `options` | `Record<string, unknown>` | none | Passed to `useAsyncData` unchanged: `lazy`, `server`, `immediate`, `default`, `transform`, `pick`, `watch`, `deep`, `dedupe`, `getCachedData` (as your Nuxt version supports them). |

Returns what `useAsyncData` returns, typed `unknown` ([composable.md](composable.md#typing-the-result)).

```ts
// a lazy query that runs only in the browser
const lazy = useExponentialQueryExample('views', '{ siteaccess { name } }', undefined, { lazy: true, server: false });
declare function useExponentialQueryExample(key: string, doc: string, variables?: Record<string, unknown>, options?: Record<string, unknown>): unknown;
```

## `createTagIndex(storage, prefix?)`

| Parameter | Type | Default | Description |
|---|---|---|---|
| `storage` | `KeyValueStorage` | (required) | Where the index items go: Nitro's `useStorage('<mount>')`, an unstorage storage, or your own four-method adapter. Use the storage that holds the cache entries, so `invalidate` can remove them. |
| `prefix` | `string` | `exp-tags:` | Start of every index item key. One per site when several sites share a storage. End it with `:` so unstorage treats it as a namespace. |

### `TagIndex.remember(key, tags)`

| Parameter | Type | Description |
|---|---|---|
| `key` | `string` | The cache key the entry is stored under. Avoid keys that read as JSON (`123`, `true`) with unstorage: see [tag-index.md](tag-index.md#known-limits). |
| `tags` | `string[]` | The answer's `cacheTags` (several answers: concatenate). Tags not matching `^[A-Za-z0-9_.-]{1,200}$` are skipped; duplicates are written once. |

Writes one item per tag, sequentially. Returns `Promise<void>`. Storage errors are thrown.

### `TagIndex.invalidate(tags)`

| Parameter | Type | Description |
|---|---|---|
| `tags` | `string[]` | The tags of an event (`tagsForEvent`, or what the webhook receiver hands `invalidate`). Invalid tags are skipped. |

Returns `Promise<string[]>`: the keys removed, each once. Storage errors are thrown (a webhook then answers 500 and is
retried by the site).

## `keyHash(key)`

| Parameter | Type | Description |
|---|---|---|
| `key` | `string` | Any string. Returns 16 lowercase hexadecimal digits. |

## Runtime config keys used in these documents

Nothing in the package reads runtime config; these names are a convention. Nuxt fills them from environment variables
at start-up.

| Key | Environment variable | Side | Holds |
|---|---|---|---|
| `public.exponentialUrl` | `NUXT_PUBLIC_EXPONENTIAL_URL` | server and browser | the site address |
| `public.exponentialSiteaccess` | `NUXT_PUBLIC_EXPONENTIAL_SITEACCESS` | server and browser | the siteaccess |
| `exponentialApiKey` | `NUXT_EXPONENTIAL_API_KEY` | server only | a personal API key, if server routes need one |
| `exponentialWebhookSecret` | `NUXT_EXPONENTIAL_WEBHOOK_SECRET` | server only | the webhook end point's signing secret |

**Never put a key or a secret under `public`**: it is sent to every browser.

## Options of the client used with this package

| Function (from `@exponentialcms/client`) | Options that matter in Nuxt |
|---|---|
| `createClient` | `url`, `siteaccess`, `auth`, `timeoutMs`, `retry`; see the client's configuration reference |
| `createWebhookReceiver` | `secret`, `invalidate`, `tagPrefix`, `rememberDeliveries`, `maxBodyBytes`, `toleranceSeconds` |
| `createPreviewHandler`, `createPreviewExitHandler` | `client`, `maxAgeSeconds`, `cookieName`, `secure`, `path` |
