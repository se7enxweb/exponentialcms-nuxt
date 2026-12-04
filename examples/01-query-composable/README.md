# 01: The query composable

**Shows:** `createUseExponentialQuery()` and `UseAsyncData`: a query that runs once on the server and hydrates in the
browser without a second request; errors landing in `useAsyncData`'s `error`.

```bash
npm run build && npm run examples -- 01
```

`examples/_mock/nuxt.ts` stands in for Nuxt's `useAsyncData` (a payload per key, filled on the server, read on the
client), because Nuxt is not installed in this repository. In your app you pass Nuxt's own auto-imported
`useAsyncData`:

```ts
// composables/exponential.ts
import { createClient } from '@exponentialcms/client';
import { createUseExponentialQuery } from '@exponentialcms/nuxt';
import type { UseAsyncData } from '@exponentialcms/nuxt';

declare const useAsyncData: UseAsyncData; // auto-imported by Nuxt
export const useExponentialQuery = createUseExponentialQuery(createClient({ url: 'https://www.example.com' }), useAsyncData);
```

The composable's return value is typed `unknown`, because the package does not import Nuxt's types. Cast it to
Nuxt's `AsyncData` type, as this example does with `AsyncDataLike`; see [docs/composable.md](../../docs/composable.md).
