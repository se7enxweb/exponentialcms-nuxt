# 03: A plugin with runtime config

**Shows:** making the client inside `defineNuxtPlugin`, where `useRuntimeConfig()` works, and providing the
composable as `$exponentialQuery`.

```bash
npm run build && npm run examples -- 03
```

`useRuntimeConfig()` needs the Nuxt context. A module-level client (`composables/exponential.ts`) cannot read it, so
an address that differs per environment belongs in a plugin. The example uses the stand-ins of
`examples/_mock/nuxt.ts`; see [docs/getting-started.md](../../docs/getting-started.md) for the real files.
