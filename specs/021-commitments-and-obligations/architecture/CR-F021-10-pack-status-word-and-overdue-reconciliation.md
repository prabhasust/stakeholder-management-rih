# CR-F021-10 — Local data pack (F-048): "overdue" is no longer a stored status

**Status**: Proposed (G3); decision DEC-F021-08 (synthetic-data owner, the product owner role). **Owning feature**:
F-048 (merged), with later pack features. Applies FR-032 item 11, Q3 (confirmed at G2) and A-07.

## Why
FR-007 says overdue is worked out from the due date and is never stored. The pack still writes the word in several
places (**Observed**):
- `data/synthetic/types.ts:109` types `status: "done" | "open" | "in-progress" | "overdue"`;
- `local-interactions.ts` shuffles "overdue" into the statuses (:229);
- `hub-records.ts:531` stores it.

The records seed holds 3 rows stored "overdue": COM-001, COM-012 and COM-014. CR-F021-01 B's enum would refuse them.

## Change
- **Pack types**: the `types.ts` status list becomes `"done" | "open" | "in-progress" | "cancelled"`.
- **The three plan commitments planned "overdue"** keep their past due date (`dueOffset`, overdue = −1 − rand × 20).
  They are stored as `open` (2) and `in-progress` (1) (**Proposal**: the first two by item order open, the third in
  progress). So 3 of 20 (15%) are still overdue by date (SYN 9.3, SIM 6.4).
- **`local-generation-plan.json:10`**: the plan keeps the 3 as the overdue share, named for what it now means (overdue
  by date).
- **`reconcile-local-pack.ts:147`**:
  - the `status` dimension counts "overdue" as an open commitment whose due date is before T;
  - an open or in-progress commitment counts as open or in-progress only when not overdue;
  - `reconciliation/local-required-values.json:42-45` keeps its targets (done 55, open 20, in progress 10, overdue 15,
    ±5 points).
  - The reconciliation population stays the 20 plan commitments. The 64 F-021 cases are test cases outside it (P-06).

## Every test that read the stored word, or counts commitments (A-07)

| File:line (**Observed**) | Today | After |
|---|---|---|
| `tests/unit/interaction-pack-items.test.ts:184` | at least 3 rows with `srih_status === "overdue"` | at least 3 open rows with a due date before T |
| `tests/unit/interaction-pack-items.test.ts:185` | excludes `overdue` from "upcoming" | excludes done and cancelled; the due date after T already decides |
| `data/synthetic/reconcile-local-pack.ts:147` with `reconciliation/local-required-values.json:42-45` | share of stored words | shares as described above |
| `data/synthetic/types.ts:109` | the type allows `overdue` | the type allows `cancelled`, not `overdue` |
| `tests/unit/interaction-answer-key.test.ts:112-116` | `commitmentOrder` has at least 4 entries | unchanged; checked still to pass with more commitments |
| `tests/unit/records-seed-counts.test.ts:57` | a restricted canary in `srih_commitments` per scope | unchanged; checked still to pass |

**Already reading overdue from the due date** (**Observed**): `tests/unit/timeline-merge.test.ts:96-99,175-178`,
`tests/e2e/timeline-block.spec.ts:21-34,88-91`, `data/synthetic/interaction-answer-key.ts:440-442`, and
`tests/unit/design-system-pack.test.ts:149,164`. They are re-run, not changed.

## Tests
TS-30: the pack counts, repeatable builds, and the reconciliation within 5%. TS-38: the files above.

## Rollback
Revert with F-021 and regenerate the previous pack version (2.14.0) with `npm run generate`.
