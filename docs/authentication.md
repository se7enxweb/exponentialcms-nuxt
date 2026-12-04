# Authentication in Nuxt

**What this is.** Where credentials live in a Nuxt app that reads Exponential: anonymous in pages, keys only on the
server, visitors' tokens, and the webhook secret. The package itself handles no credentials: the client does.
**When to use it.** Before reading anything the role *Anonymous* may not read, and before deploying.

Quick example, a server-only client with a key next to the anonymous one:

```ts
// server/utils/exponential.ts (server only: never imported by a page)
import { apiKey, createClient } from '@exponentialcms/client';

export const serverClient = createClient({
  url: useRuntimeConfig().public.exponentialUrl,
  auth: apiKey(useRuntimeConfig().exponentialApiKey),
});
```

## Where each credential belongs

| Credential | Runtime config key | Visible to the browser | Use |
|---|---|---|---|
| none (anonymous) | | | pages and the composable |
| personal API key (`expk_...`) | `exponentialApiKey` (not `public`) | no | `server/` routes only |
| public read key | `public.exponentialPublicKey` | yes, by design | the composable, when the anonymous rate limit is too low |
| a visitor's OAuth token | session (cookie), not config | no | server routes on the visitor's behalf |
| webhook signing secret | `exponentialWebhookSecret` | no | the revalidation route |

## The composable and keys

The composable runs on the server **and** in the browser. A client created in a plugin exists on both sides; if it
holds a personal key, the key is in the browser bundle's runtime config. So:

- the client of the composable is anonymous (or uses a public read key);
- queries that need a key run in `server/api/*` routes with a server-only client, and pages call those routes
  (`useFetch('/api/...')`).

## Visitors who sign in

Keep the visitor's OAuth token in an `HttpOnly` cookie of your app, read it in server routes, and make a client per
request with `serverClient.with({ auth: bearerToken(token) })`. Never cache answers made with a visitor's token in the
tag index or a shared route rule.

## What the server checks

Wrong or expired credentials are refused (401), never downgraded to anonymous; mutations need `graphql:write`;
introspection needs a signed-in request. Details: [exponential-background.md](exponential-background.md#signing-in-anonymous-keys-tokens).
