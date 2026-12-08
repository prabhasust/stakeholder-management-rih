# ADR-F023-03 — Escalation history in its own child table

**Status**: Proposed (G3). **Owner**: architect; compliance owner consulted (the note's class). **Source**: FR-010,
FR-011, FR-021; spec A-04; DC-02 @ Data Classification and Privacy Standard v2.4.0; research R-05.

## Context
Users who may open a risk must see who flagged it, who cleared it, when, and the clearing note. The store's change
history is class `security`, the compliance reviewer's only, and no business door returns it (F-014 DEC-F014-13).

## Decision
New table `srih_riskescalation` (canonical `risk-escalation`): `risk`, `entryType` (`set` | `clear`), `level`,
`actedBy`, `actedOn`, `note` (class `sensitive`, required on clear). Scope rule `child-of` the risk (RS-02), so it
always carries the risk's scope and sensitivity, and F-049's scope change moves it with the risk. Rows are written only
inside the escalate or clear change set and are create and read only for every identity (new mock rule RS-21; real
store security role without write, append-to-other or delete privileges, confirmed by a person, OI-F023-02). Table class
`business` in F-006's `kind-classes.ts` (CR-F023-02 part B). CR-F023-01 part C.

## Consequences
The page reads one list per risk (≤ 200 rows shown). F-006 hides fields by their own name, so the backend adds one
rule: the note is masked whenever `risk.description` is hidden from the user. The real store's column security must
mirror it (sandbox, OI-F023-10). The change history still records each write (FR-021) without being shown.

## Alternatives
Fields on the risk only (loses earlier escalations); the change history (wrong class).
