# ADR-F014-05 — Organisation type and organisation status as category reference rows

**Status**: Proposed (G3) = DEC-F014-05. **Owner**: product owner. **Source**: FR-007, FR-026, A-07; FS 5.2;
research R-11.

## Context
FR-007 refuses "a value outside its reference list"; FR-026 lets the hub administrator add and retire
classifications, which A-07 reads as organisation type and category. `account.organisationType` and `account.status`
are free text (≤ 200) and no table lists their values (**Observed**). FS 5.2 names the fields but no values.

## Decision
Hold both lists as `srih_category` rows under two parent categories, "Organisation type" and "Organisation status";
the organisation's field holds the row id. Retire with `active: false`. The pack seeds **Proposal** values (types:
the reference file's `type` values; statuses: "Active", "Inactive") that the client changes as settings (P16).

## Options
1. **Category rows (chosen)**: no schema change; the retire rule (RS-07 style) and admin rights (F-006 configuration)
   already apply.
2. New tables: a schema change for two short lists.
3. Free text: cannot refuse a value outside a list.

## Consequences
The register validates the id against the right parent; the mock's RS-07 does not see these text fields, so the
backend's check is the enforcement (tested in TS-11).
