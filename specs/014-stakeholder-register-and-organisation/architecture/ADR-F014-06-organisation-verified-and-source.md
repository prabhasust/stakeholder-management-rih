# ADR-F014-06 — Add `verified`, `source`, `earlierName` and `nameChangedOn` to the organisation schema

**Status**: Proposed (G3). **Owner**: architect (canonical model, F-005 owner role). **Source**: FR-024, FS-REG-10,
FS-MIG-03, FR-021; research R-10, R-09; DEC-F014-13 (plan feedback 1 item 3). A schema change, so an ADR and a G3
change request (CR-F014-01 part D) per `AGENTS.md`. The file name keeps its first title so links stay valid.

## Context
FS-REG-10 flags unverified people **and organisations**. `person` has `source` and `verified`; `organisation` has
neither (**Observed**).

FR-021 asks that a renamed organisation's earlier name and the date of the change stay visible. The store's change
history holds them, but it is class `security`, shown in the UI to compliance reviewers only
(`data-classification-privacy-standard.md` v2.4.0). DEC-F014-13 (option (b), the most restrictive) keeps the raw
history with the compliance reviewer and meets FR-021 from a value held in the organisation record at its own class.

## Decision
Add to `organisation.schema.json`, the copied store contract and the records mock:
- optional `source` (string ≤ 100, class general) and `verified` (boolean, class general, default `true` when
  absent), with the same names and meaning as on `person`;
- optional `earlierName` (string ≤ 200, class public, as `name`) and `nameChangedOn` (date, class general). The
  register's `updateOrganisation` sets both in the same write as a change of `name`. Only the latest rename is held
  (**Assumption**, most restrictive: the earlier ones stay in the raw history).

## Options
1. **Add the four fields (chosen)**: mirrors `person` for the flag; the earlier name sits at the name's own class.
2. A separate "unverified" list table: a second definition of one flag.
3. For FR-021, project the history to business users at the fields' own classes (option (a) of DEC-F014-13): left
   to the compliance owner (OI-F014-08), who may choose it later by change request.

## Consequences
Additive: existing rows read as verified with no earlier name. The Dataverse columns are added by the solution
export of F-005's model (a person, at sandbox set-up). F-005's audit is not changed.
