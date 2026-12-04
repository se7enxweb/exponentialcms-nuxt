# 02: Keys and variables

**Shows:** the key `createUseExponentialQuery` gives `useAsyncData`: `exp:<key>` without variables,
`exp:<key>:<JSON of the variables>` with them.

```bash
npm run build && npm run examples -- 02
```

| Call | Key |
|---|---|
| `use('menu', doc)` | `exp:menu` |
| `use('article', doc, { id: 868 })` | `exp:article:{"id":868}` |
| `use('list', doc, { a: 1, b: 2 })` and `{ b: 2, a: 1 }` | two different keys |

Rules that follow:

- **One key per document.** The document is not part of the key; two documents under one key share one payload
  entry, and the second gets the first one's answer.
- **Build variables in a fixed order** (an object literal in one place), so server and client make the same key.
- Variables must be JSON-serializable; a `File` or a `Date` would not round-trip through the key.
