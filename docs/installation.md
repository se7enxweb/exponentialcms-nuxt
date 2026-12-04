# Installation

**What this is.** How to add `@exponentialcms/nuxt` to a Nuxt app with each package manager, which versions it works
with, and what runtimes and Nitro presets need. **When to use it.** Setting up a project.

Quick example:

```bash
npm install @exponentialcms/nuxt @exponentialcms/client
```

## Package managers

| Tool | Command |
|---|---|
| npm | `npm install @exponentialcms/nuxt @exponentialcms/client` |
| pnpm | `pnpm add @exponentialcms/nuxt @exponentialcms/client` |
| Yarn | `yarn add @exponentialcms/nuxt @exponentialcms/client` |
| Bun | `bun add @exponentialcms/nuxt @exponentialcms/client` |
| Deno | `deno add npm:@exponentialcms/nuxt npm:@exponentialcms/client` (Nuxt on Deno is itself experimental) |

The package has no runtime dependencies and imports nothing from Nuxt, h3 or unstorage: it works with the versions
your app has. Nothing goes into `modules` of `nuxt.config.ts`.

### Before the first npm release

Until 1.0.0 is on the npm registry, install from GitHub. Both packages build themselves on install (`prepare`):

```bash
npm install github:se7enxweb/exponentialcms-nuxt github:se7enxweb/exponentialcms-client
pnpm add github:se7enxweb/exponentialcms-nuxt github:se7enxweb/exponentialcms-client
```

Pin commits for reproducible builds: `github:se7enxweb/exponentialcms-nuxt#<commit>`.

## Versions

| | Supported | Tested in CI |
|---|---|---|
| Node.js | 20, 22, 24 | yes |
| Nuxt | 3.x and 4.x | no: Nuxt is not installed in CI; the package uses only `useAsyncData`'s call signature |
| h3 | 1.x (Nitro 2) | yes, the examples run real h3 1.x routes |
| unstorage | 1.x | yes, the examples run the real memory driver under `prefixStorage` |
| `@exponentialcms/client` | `^1.0.0` (peer) | yes |
| TypeScript | 5.x | yes |

## Runtimes and Nitro presets

| Preset | Composable | Tag index | Notes |
|---|---|---|---|
| `node-server` (default) | yes | yes, with any driver | memory storage is per process: use Redis or the file system with several instances |
| `vercel`, `netlify` (serverless) | yes | with a shared driver (Redis, Upstash, Vercel KV) | memory does not survive between invocations |
| `cloudflare-pages`, `cloudflare-module` | yes | with the Cloudflare KV driver | KV `list` is eventually consistent; see [tag-index.md](tag-index.md#drivers) |
| `vercel-edge`, `netlify-edge`, `deno-deploy` | yes | with an HTTP-based driver | no Node APIs are used by this package |
| `static` (`nuxi generate`) | at build time | no server: nothing to purge; rebuild on webhook | see [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) |

None of these presets is run in CI; the table follows from what the code uses (no Node APIs, four storage methods).

## Module formats

ESM (`dist/esm`) and CommonJS (`dist/cjs`), both typed. Nuxt and Nitro load the ESM build.

## Checking the installation

```bash
node --input-type=module -e "import('@exponentialcms/nuxt').then(m => console.log(Object.keys(m)))"
# [ 'createTagIndex', 'createUseExponentialQuery', 'keyHash' ]
```
