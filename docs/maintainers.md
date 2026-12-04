# Maintainer guide

**What this is.** How `@exponentialcms/nuxt` is built, tested, documented and released. **When to use it.** Before a
pull request and before a release.

Quick example, the full local check CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples && npm pack --dry-run
```

## Architecture

```text
src/
  index.ts        the public API (6 exports)
  composable.ts   createUseExponentialQuery, UseAsyncData
  tags.ts         createTagIndex, keyHash, KeyValueStorage, TagIndex
test/             node:test unit tests with an unstorage-like memory storage
examples/         runnable examples; _mock/site.ts (the mock site), _mock/nuxt.ts (useAsyncData and plugin stand-ins)
scripts/          build, tests, API reference, doc block check, examples runner, live smoke test
docs/             these documents; api-reference.md is generated
```

Design rules:

- **No import of Nuxt, Nitro, h3 or unstorage** in `src/`: structural types only, so the package works with every
  version and in tests without Nuxt. `h3` and `unstorage` are development dependencies for the examples only.
- **One item per tag and key** in the index: no read-modify-write, no growing items.
- **Tags are validated** (`^[A-Za-z0-9_.-]{1,200}$`) before they become parts of storage keys.

## Build and checks

| Script | Does |
|---|---|
| `npm run build` | ESM and CommonJS into `dist/` |
| `npm run typecheck`, `npm run lint`, `npm test` | as named |
| `npm run docs:api` | regenerates `docs/api-reference.md` from TSDoc |
| `npm run docs:check` | fails on a stale API reference, an export without an `@example`, an unclosed fence in an example; compiles every TypeScript block of README, docs and example READMEs against the built package, with `scripts/doc-*.d.ts` standing in for Nuxt's auto-imports; counts `vue` blocks |
| `npm run examples` | compiles and runs every example |

Run builds niced on shared hosts: `nice -n 15 npm run build`.

## CI

`.github/workflows/ci.yml` runs lint, typecheck, test, build, docs:check, examples and `npm pack --dry-run` on Node 20,
22 and 24. `live.yml` runs a daily smoke test against a live Exponential 6 site.

## Adding things

- **An option or export**: TSDoc with `@example`, a row in [configuration.md](configuration.md), a section in the
  matching deep dive, an example, a CHANGELOG line.
- **A storage method the index needs**: it widens `KeyValueStorage`, which breaks custom adapters: a major version.
- **A datatype or field**: nothing here; the package is schema-agnostic. Datatypes belong in
  `@exponentialcms/datatypes`, generated types in `@exponentialcms/codegen`.
- **Regenerating from the schema**: not applicable; queries are the app's.

## Known issues to fix in code

- Cache keys that read as JSON are never invalidated with unstorage ([tag-index.md](tag-index.md#known-limits)).
  A fix would store the key in an object (`{ key }`) or check `String(value)`; changing the stored format needs a
  migration note (old items hold bare strings).

## Release checklist

A published version is permanent, on npm and as a git tag: never move, delete or re-create one; fix mistakes with the
next version.

1. Choose the version by [upgrading.md](upgrading.md); check existing tags (`git tag -l 'v*' --sort=version:refname`)
   and npm versions first.
2. Bump `package.json` and the CHANGELOG heading in one commit.
3. Clean checkout, full check, CI green on `main`.
4. `npm pack`, inspect the tarball (`dist/`, `src/`, `docs/`, README, LICENSE, CHANGELOG).
5. A maintainer tags, publishes and writes the GitHub release.
