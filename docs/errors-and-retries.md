# Errors and retries

**What this is.** What can fail in the composable, the tag index and the webhook route, where each error ends up, and
what is retried. **When to use it.** Writing error pages, reading logs, deciding retry settings.

Quick example, turning a query error into an error page:

```ts
import { ExponentialGraphQLError } from '@exponentialcms/client';

function errorPage(error: unknown): { statusCode: number; message: string } {
  if (error instanceof ExponentialGraphQLError && error.hasCode('FORBIDDEN')) return { statusCode: 403, message: 'Forbidden' };
  return { statusCode: 503, message: 'The content is not available right now' };
}
```

## Where errors go

| Source | Error | Ends up in | Retried by |
|---|---|---|---|
| a query in the composable | `ExponentialError` subclasses of the client | `useAsyncData`'s `error`; the page renders | the client (queries: network, timeouts, 502/503/504, short 429), before the error reaches Nuxt |
| a query in a server route | the same | thrown in your handler: h3 answers 500 unless you catch it | the client |
| `index.remember` | the storage's error | thrown: the render fails unless you catch it | nobody |
| `index.invalidate` in the webhook route | the storage's error | the receiver throws, the route answers 500 | **the site**: it retries the delivery (30 s, doubling, up to 8 times) |
| the webhook receiver | refusals | 400, 401, 405, 413 answers | not retried by the site beyond its schedule |

## The client's errors

| `kind` | When | Page answer |
|---|---|---|
| `graphql` | the site answered with errors (`codes`: `FORBIDDEN`, `NOT_FOUND`, `BAD_USER_INPUT`, `VALIDATION` ...) | 403 for `FORBIDDEN`; 500 for `VALIDATION`/`PARSE` (a deploy problem) |
| `http` | non-2xx without GraphQL body (a proxy) | 503 |
| `rate-limited` | 429 with a long `Retry-After` | 503 with `Retry-After` |
| `shield-challenge` | the request shield's browser check | 503; exempt `/api/**` on the site |
| `network`, `timeout` | no answer | 503 |
| `aborted` | your signal | none |
| `invalid-response` | not a GraphQL answer | 500: check the URL |

A node the visitor may not read is **not** an error: `node` is `null`. Answer 404.

## Should a storage error fail the page?

`remember` failing means the entry is cached but unindexed: it will not be purged. Either let the render fail (strict),
or remove the entry and still answer:

```ts
import { createTagIndex } from '@exponentialcms/nuxt';

const storage = useStorage('cache');
const index = createTagIndex(storage);

async function cacheSafely(key: string, value: unknown, tags: string[]): Promise<void> {
  await storage.setItem(key, value);
  try {
    await index.remember(key, tags);
  } catch (error) {
    await storage.removeItem(key); // never keep an entry that cannot be purged
    console.error('tag index unavailable', error);
  }
}
```

## Retry settings

Retries happen in the client (`retry` option of `createClient`), not in this package. For SSR keep the defaults or
lower them (a visitor waits); for prerendering raise them (a deploy of the CMS during your build).
