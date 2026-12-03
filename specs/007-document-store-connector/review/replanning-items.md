# Items for the product owner at the next replanning (F-007)

**Needs input.** Things F-007 needs from the backlog or from other features, outside this feature's folder and outside what an agent may edit (`features.yml` and `docs/roadmap.md` are not edited here). None is built or assumed by F-007 beyond what `plan.md` states.

| # | Item | Why F-007 needs it | Source | What the product owner does | By |
|---|---|---|---|---|---|
| 1 | Add F-008 to F-007's `depends_on` (labels, CON-12) | F-007 calls CON-12 `applyLabels` and `readLabels`; `features.yml` lists only F-005 | OI-05; DEC-F007-01 | Record the dependency and merge F-008 before F-007's implement, or accept the stub fallback | Before F-007 implement |
| 2 | Add F-007 to the `depends_on` of F-018 and F-024 | Both store documents through CON-05's store operation and must not call labels themselves (D1) | OI-05; D4 | Record the dependency | Next replanning |
| 3 | F-018 and F-024 plans each carry an end-to-end IT-122 test | CON-05 keeps no queue (Q3); storing after recovery is the job's, through F-012 | OI-04 (b) | Note it in their entries | Before their plans |
| 4 | F-006 plan owns the cascade that asks for a move, its authority with no person present, the retry of an `IncompleteMove` and the alert at 15 minutes | CON-05 moves on request and reports an incomplete move; it does not retry or alert | FR-006; OI-04 (c); OI-06 | Note it in F-006's entry | Before F-006 plan |
| 5 | F-008: add a `version` field to `sensitivityLabelMapping`, and say whether `applyDocumentLabels` will exist | FR-037 asks for a versioned label mapping; F-008's `SPEC.md` names `applyDocumentLabels`, which is not on its branch (**Observed**) | R-05, R-06 | Ask F-008's owner | Before F-008 merges |
| 6 | Pack version order between F-007 and F-008 | Both branches set `2.3.0`; the one that merges second takes the next minor (D4) | DEC-F007-02 | Decide the merge order | Before either merges |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `features.yml` | Draft backlog | `9dd2af7a712e` |
| `specs/007-document-store-connector/spec.md` | After plan feedback 1 | `014c5bafeba5` |
