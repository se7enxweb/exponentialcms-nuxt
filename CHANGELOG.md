# Changelog

## Unreleased

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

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
