# CR-F023-05 — Stakeholder register (F-014): the `category` list leaves out risk categories

**Status**: Proposed (G3; added after plan review pass 1). **Owning feature**: F-014 (merged). **Decision**: DEC-F023-14
(product owner). One rule; no contract change.

## Why
`rowsOfList("category", …)` in `services/bff/src/register/reference-values.ts` returns every category row outside the
parents "Organisation type" and "Organisation status" (**Observed**). F-023's rows under "Risk category", and that parent
row, would appear in F-014's general category list.

## Change
- `services/bff/src/register/reference-values.ts`: a constant `RISK_CATEGORY_PARENT = "Risk category"`, treated as the
  two organisation parents are: neither the parent row nor its children are values of the `category` list.
- F-023's `getRiskSettings` imports the same constant, so the name is defined once.

## Tests
TS-36: F-014's `category` list holds no risk category and not the parent; `getRiskSettings` holds each of them.
F-014's reference-value suites stay green.

## Rollback
Revert; the rows are only in the pack F-023 builds.
