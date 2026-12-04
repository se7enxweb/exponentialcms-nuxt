# Testing without Nuxt

**What this is.** How to test code that uses `@exponentialcms/nuxt` without starting Nuxt: stand-ins for
`useAsyncData`, real unstorage and h3 in Node, and the mock site. **When to use it.** Unit tests and CI.

Quick example, the composable with a stand-in `useAsyncData`:

```ts
import { createUseExponentialQuery, type UseAsyncData } from '@exponentialcms/nuxt';

const keys: string[] = [];
const fakeUseAsyncData: UseAsyncData = (key, handler) => {
  keys.push(key);
  return handler();
};
const use = createUseExponentialQuery({ request: async <T,>() => ({ node: { name: 'Home' } }) as T }, fakeUseAsyncData);
await use('home', '{ node(id: 2) { name } }');
// keys: ['exp:home']
```

## What to test where

| Code | Test with |
|---|---|
| the composable's keys and variables | a stand-in `useAsyncData` (above); [example 02](../examples/02-keys-and-variables/) |
| SSR and hydration behavior | the payload stand-in of `examples/_mock/nuxt.ts`; [example 01](../examples/01-query-composable/) |
| the tag index | real `unstorage` (`createStorage()`, `prefixStorage`), [example 04](../examples/04-tag-index-unstorage/) |
| server routes and the webhook route | real `h3` (`createApp`, `toNodeListener`) on port 0, [examples 05 and 06](../examples/05-webhook-route/) |
| queries | the mock site of `examples/_mock/site.ts` (copy it), passed as the client's `fetch` |
| the whole app | `@nuxt/test-utils` with the mock site's `fetch` behind your client |

## Testing the webhook route

Sign a body with the client's `signWebhook`, POST it to the route, assert the cache entry is gone, and test the
refusals (wrong secret, old timestamp, same delivery twice):

```ts
import { signWebhook } from '@exponentialcms/client';

async function signedPost(target: string, secret: string, event: Record<string, unknown>): Promise<Response> {
  const body = JSON.stringify({ data: { contentEvent: event }, extensions: { schema: 'exp-graphql-webhook/1', webhook: 't', delivery: crypto.randomUUID(), attempt: 1 } });
  const timestamp = String(Math.floor(Date.now() / 1000));
  return fetch(target, {
    method: 'POST',
    body,
    headers: { 'X-Exponential-Timestamp': timestamp, 'X-Exponential-Signature': await signWebhook(secret, timestamp, body) },
  });
}
```

## Limits of the stand-ins

The stand-ins copy only what the package relies on. They do not run Nuxt's lifecycle, `useAsyncData`'s dedupe,
`watch` or `getCachedData`. Test those with `@nuxt/test-utils` in your app; the composable passes options through
unchanged.
