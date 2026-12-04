# Changelog

## 1.0.0 (not released yet)

- Updated: The tag index invalidates every cache key, also one that reads as JSON (`123`, `true`, `null`): an index item
  now holds `exp-key:<key>`, which unstorage reads back as text; items of earlier versions (the bare key) are still read.
- Updated: documentation: guides, deep dives on the composable, the tag index, webhooks and previews, an API
  reference generated from TSDoc, and 7 runnable examples on real h3 and unstorage; CI type-checks every code block
  and runs the examples.
- Added: `createUseExponentialQuery()` (on `useAsyncData`), `createTagIndex()` for the Nitro cache.
