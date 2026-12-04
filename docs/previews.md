# Previews of drafts in Nuxt

**What this is.** How to let editors see a draft in the Nuxt front end, with the preview handlers of
`@exponentialcms/client` in Nitro routes. This package adds no preview code of its own; this page shows how the pieces
fit in Nuxt. **When to use it.** Editors want to check a page before they publish it.

Quick example, the two routes:

```ts
// server/api/preview.get.ts
import { createClient, createPreviewHandler } from '@exponentialcms/client';
import { defineEventHandler, toWebRequest } from 'h3';

const preview = createPreviewHandler({ client: createClient({ url: useRuntimeConfig().public.exponentialUrl }) });
export default defineEventHandler((event) => preview(toWebRequest(event)));
```

```ts
// server/api/preview/exit.get.ts
import { createPreviewExitHandler } from '@exponentialcms/client';
import { defineEventHandler, toWebRequest } from 'h3';

const exit = createPreviewExitHandler();
export default defineEventHandler((event) => exit(toWebRequest(event)));
```

## The flow

1. An editor gets a preview token for a draft (the mutation `createPreviewToken`, see `@exponentialcms/write`).
2. The editor opens `/api/preview?token=<token>&to=/the/page`. The handler checks the token with the site, sets the
   `exp_preview` cookie (`HttpOnly`, `SameSite=Lax`) and redirects to the path (never another host).
3. The page sees the cookie and queries `preview(token:)` instead of `node(...)`.
4. `/api/preview/exit` drops the cookie.

## Reading the draft on a page

The cookie is `HttpOnly`, so read it on the server, in a server route that the page calls, or with Nuxt's
`useCookie('exp_preview')` during SSR:

```ts
// server/api/page.get.ts: the page calls this route; it answers the draft while the cookie is there
import { gql, previewTokenFromRequest } from '@exponentialcms/client';
import { defineEventHandler, getQuery, setResponseHeader, toWebRequest } from 'h3';

const Draft = gql<{ preview: { name: string } | null }, { token: string }>`query Draft($token: String!) { preview(token: $token) { name } }`;
const Live = gql<{ node: { name: string } | null }, { alias: string }>`query Live($alias: String) { node(urlAlias: $alias) { name } }`;

export default defineEventHandler(async (event) => {
  const token = previewTokenFromRequest(toWebRequest(event));
  if (token) {
    setResponseHeader(event, 'Cache-Control', 'private, no-store');
    return (await client.request(Draft, { token })).preview;
  }
  return (await client.request(Live, { alias: String(getQuery(event)['alias'] ?? '') })).node;
});
```

## Rules

| Rule | Why |
|---|---|
| never cache a preview answer (no tag index entry, `private, no-store`) | drafts must not reach visitors |
| keep preview routes server-side | the cookie is `HttpOnly`; tokens never belong in client-side state |
| behind a TLS-terminating proxy pass `secure: true` | Nitro sees `http:` and would set the cookie without `Secure` |
| on a shared parent domain use `cookieName: '__Host-exp_preview'` in all three places | a sibling subdomain cannot plant the cookie |
| `routeRules` with `swr`/`isr` must not cover routes that read the preview cookie | a cached render would serve the draft or ignore it |

The handlers' answers (307, 400, 401, 405, 503) are listed in the client's `docs/web-helpers.md`.
