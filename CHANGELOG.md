# Changelog

## 1.0.3 (2026-12-10)

- Updated: Published from GitHub Actions with npm provenance: the package page on npmjs.com links the commit
  and the workflow run that built this version. The code is the same as in 1.0.2.

## 1.0.2 (2026-12-11)

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

Published without an npm provenance attestation: the publish token stages versions only and GitHub-hosted CI was
stalled, so with the owner's approval it was packed from the tag v1.0.2 and staged from the build host
(`npm stage publish --provenance=false`).

- Added: `@exponentialcms/nuxt/components` with `ExpRichText`, `ExpImage` and `richTextNodes`, the rich text and
  image components of `@exponentialcms/vue` (an optional peer dependency, with `vue`), so a Nuxt app imports them
  from this package; tests render them on the server with `vue/server-renderer`.
- Updated: README to the common structure of the packages (install with peers, quick start with the components, API
  reference, configuration, errors, runtime compatibility that names only what CI runs, security, related packages).
- Updated: The license expression is `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`, in that order everywhere.
  LICENSING.md explains the choice, the texts are in the root (LICENSE-*) and in LICENSES/ with REUSE.toml, so
  GitHub and npm both detect the licenses.
- Added: CONTRIBUTING.md, and the release workflow: a tag `v<version>` on main publishes the package to npm with
  provenance after the release gates (metadata, license, docs, npm pack contents, publint, Are the types wrong?).
- Updated: The tag index invalidates every cache key, also one that reads as JSON (`123`, `true`, `null`): an index item
  now holds `exp-key:<key>`, which unstorage reads back as text; items of earlier versions (the bare key) are still read.
- Updated: documentation: guides, deep dives on the composable, the tag index, webhooks and previews, an API
  reference generated from TSDoc, and 7 runnable examples on real h3 and unstorage; CI type-checks every code block
  and runs the examples.
- Added: `createUseExponentialQuery()` (on `useAsyncData`), `createTagIndex()` for the Nitro cache.
