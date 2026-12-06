# F-006 hand-off: layering rule for `packages/access-model/` (DEC-F006-18)

**Ready for review.** Not installed. `.dependency-cruiser.cjs` is human-owned, so a person adds the rule below before the implement stage (owner: tech lead; plan feedback 1, item 14 says it goes here).

## What to add

One rule in `.dependency-cruiser.cjs`, beside `security-domain-imports-nothing-outward`. It makes the pure access decision import only `packages/canonical-model/` (and itself), so the BFF and the background service can share it and nothing else can leak in (BE-22: domain rules tested with no network):

```js
{
  // F-006 ADR-005: the one access decision is pure. It imports packages/canonical-model and nothing outward.
  name: "access-model-imports-only-canonical-model",
  comment: "packages/access-model must not import a connector, a mock, a service, an HTTP module or a vendor SDK.",
  severity: "error",
  from: { path: "^packages/access-model/", pathNot: "\\.(test|spec)\\.[jt]sx?$|/__tests__/|/tests?/" },
  to: {
    path: "^(connectors|mocks|services|apps)/|^(node:)?https?$|node_modules/(@microsoft/microsoft-graph-client|@azure/|axios|pg|mssql)",
  },
},
```

## Why it is enough

- `packages/access-model/` may import `packages/canonical-model/` and Node built-ins that are not network modules; the rule forbids everything outward.
- The records mock must not import `packages/access-model/` (research R-16); the existing rule `product-code-never-imports-mocks` covers the other direction. If a person wants the mock side checked as well, add `to: { path: "^packages/access-model/" }` with `from: { path: "^mocks/" }`.

## Check after installing

`npm run lint` (which runs dependency-cruiser) passes on the empty package, and fails when a test file adds `import ... from "../../services/bff/..."` to `packages/access-model/`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `.dependency-cruiser.cjs` | HEAD `c90b7c2` (read, not edited) | — |
| `specs/006-access-model/architecture/ADR-005-one-access-decision-package.md` | G3 submission | Not hashed |
| `specs/006-access-model/review/plan-feedback-1.md` | 2026-12-03 | `54e980eac309` |
