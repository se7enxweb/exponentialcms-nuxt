# The query composable (deep dive)

**What this is.** Everything about `createUseExponentialQuery`: how it calls `useAsyncData`, how keys are made, how
to type the result, which options pass through, how errors and refreshes behave, and its limits. **When to use it.**
Every page or component that shows Exponential content in a Nuxt app.

Quick example:

```ts
import { createClient, gql } from '@exponentialcms/client';
import { createUseExponentialQuery } from '@exponentialcms/nuxt';

const useExponentialQuery = createUseExponentialQuery(createClient({ url: 'https://www.example.com' }), useAsyncData);
const Article = gql<{ node: { name: string } | null }, { id: number }>`query Article($id: Int) { node(id: $id) { name } }`;
const result = await useExponentialQuery('article', Article, { id: 868 });
```

## What it does

```text
useExponentialQuery(key, document, variables, options)
  -> useAsyncData(`exp:${key}` or `exp:${key}:${JSON.stringify(variables)}`, () => client.request(document, variables), options)
```

That is all: one line of logic. Everything else (SSR, hydration, refresh, `pending`, `error`) is Nuxt's
`useAsyncData`. The composable adds a key that includes the variables, so two articles never share a payload entry.

## Keys

| Call | Payload key |
|---|---|
| `use('menu', doc)` | `exp:menu` |
| `use('article', doc, { id: 868 })` | `exp:article:{"id":868}` |
| `use('article', doc, { id: 868, language: 'ger-DE' })` | `exp:article:{"id":868,"language":"ger-DE"}` |

Rules:

1. **One key per document.** The document is not in the key. Two different queries under one key share one entry,
   and Nuxt hands the second the first one's answer. Name keys after what they load (`article`, `article-teaser`).
2. **Stable variable order.** `{ id, language }` and `{ language, id }` are two keys. Build the object in one place.
3. **JSON-safe variables.** `undefined` values disappear from the key (`JSON.stringify` drops them) but still reach
   the query; `Date` becomes a string in the key. Pass plain strings and numbers.
4. **Keys are global** in the payload of a page. The `exp:` prefix keeps them apart from your own `useAsyncData` keys.

## Typing the result

The package does not import Nuxt, so `UseAsyncData` returns `unknown`, and so does the composable. The answer data
inside is typed by your document, but the wrapper is not. Give the result the shape you read:

```ts
interface Ref<T> { value: T } // Vue's Ref, as far as this block reads it

interface ArticleData { node: { name: string } | null }
const { data, error } = (await useArticle()) as { data: Ref<ArticleData | null>; error: Ref<unknown> };
declare function useArticle(): Promise<unknown>;
```

or wrap the composable once with Nuxt's own type (`AsyncData` from `#app`) in your app:

```ts
// composables/exponential.ts (in a Nuxt app, where '#app' exists)
// import type { AsyncData } from '#app';
// export const useQuery = <T>(key: string, doc: string, vars?: Record<string, unknown>) =>
//   useExponentialQuery(key, doc, vars) as AsyncData<T | null, Error | null>;
```

## Options

The fourth argument goes to `useAsyncData` as it is:

| Option | Effect with this composable |
|---|---|
| `lazy: true` | navigation does not wait for the query; render `pending` |
| `server: false` | the query runs only in the browser (no payload entry, no SSR) |
| `immediate: false` | run it later with `execute()` / `refresh()` |
| `default: () => value` | the value before the answer |
| `transform: (data) => ...` | reshape the answer before it goes into the payload (smaller payloads) |
| `pick: ['node']` | keep only these top-level fields in the payload |
| `watch: [ref]` | re-run when a ref changes. The key does **not** change with it: use a computed key in your own wrapper if the variables change |
| `getCachedData` | Nuxt 3.8+: serve from your own cache between navigations |

## Refreshing and changing variables

`refresh()` re-runs the same query with the same variables. When the variables come from the route (a slug), the
component is usually re-created on navigation and the new key loads. When they change inside one component, call the
composable again with the new variables (a new key), or use `watch` with a handler that reads the current values.

## Errors

The handler is `client.request()`, which throws `ExponentialError` subclasses. `useAsyncData` catches the error and
puts it into `error`; the page renders. Decide by `kind` and `codes`:

```ts
import { ExponentialGraphQLError, type ExponentialError } from '@exponentialcms/client';

function statusFor(error: unknown): number {
  if (error instanceof ExponentialGraphQLError && error.hasCode('FORBIDDEN')) return 403;
  if ((error as ExponentialError | null)?.kind === 'rate-limited') return 503;
  return 500;
}
```

A node the visitor may not read is not an error: `data.node` is `null`. Answer 404 for it.

## Server and browser

| | Server render | Browser, hydrating | Browser, client-side navigation |
|---|---|---|---|
| query sent | yes | no (payload) | yes |
| credentials | whatever the client holds | the browser's client | the browser's client |
| cache tags | `client.request` returns data only | | |

Two consequences:

- A client that holds a **server-only API key** must not be the one the browser uses. Make two clients (anonymous in
  the browser, the key on the server) or keep keyed queries in server routes.
- The composable returns **data, not cache tags**. Tag caching happens in server routes with `client.execute()` and
  the tag index ([caching.md](caching.md)).

## Limits

- No cache tags from the composable (it uses `request()`).
- The wrapper type is `unknown` (no Nuxt import).
- The key ignores the document.
