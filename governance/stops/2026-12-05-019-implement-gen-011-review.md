# Stop note: F-019 implement stopped for the GEN-011 and GEN-009-R2 reviews

**Blocked.** Written under G01 by the implement run (role B08) on 2026-12-05.

## What I was doing

I was running `/speckit-implement` for F-019 (`specs/019-assistant-connector-and-ai`).
- T001 to T007, T011 and T018 are ticked.
- T012 raises the pack to 2.6.0 (DEC-F019-01) and re-derives all 25 seeds. Its test is "T007 passes in full; every existing mock's start-up test passes; `npm test` passes".

## What blocked me

1. **Two seeds changed, and each needs a person's review before any mock can start.** The identity seed and F-009's change records carry the pack version. Raising it gives two new generations:
   - `sys-001.json`: GEN-010 → **GEN-011**. Only `generationId` and `packVersion` changed. F-004's seed loader refuses GEN-011 until `governance/approvals/004-sign-in-with-entra/directory-review-GEN-011.yaml` exists.
   - `sys-001-changes.json` and `tests/scenarios/f009/every-change-kind.yaml`: GEN-009-R1 → **GEN-009-R2**. Only the pack version and the revision changed. Its review record is `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R2.yaml`.

   Both files are human-owned (`governance/approvals/**`). Until they exist, every test that starts the system fails with "The seed GEN-011 has no review record yet" (Observed: 22 test files in the full run, `start-token` among them).

   This blocks:
   - T012's test.
   - T008, T009 and T010, which go through `startSystem()`.
   - T013 to T015, whose tests are T008 to T010.
   - T-KEY-03 of T016, and so T017.
   - T019, T020 and T022.
2. **Other features' files moved to 2.6.0 with no F-019 CR naming them.** I made these edits to carry out DEC-F019-01. Without the three contract pins, the generator refuses its own output.
   - The contract pins: `specs/006-access-model/contracts/access-answer-key.schema.json` and two schemas in `specs/009-joiners-movers-and-leavers/contracts/` (`packVersion` const).
   - Several other features' tests: versions and explicit F-019 additions. Every count stays exact. The list is in `specs/019-assistant-connector-and-ai/implementation-notes.md` §5.

   F-013 needed CR-F013-03 for the same kind of change. This needs the owners' acceptance, or a ruling that DEC-F019-01 covers it.

## Options

| Option | Consequence |
|---|---|
| A (recommended) | The synthetic-data owner reviews GEN-011 and GEN-009-R2 and writes the two review records. The F-005, F-006, F-009 and F-013 owners accept the edits of item 2, as a small CR or as covered by DEC-F019-01. The run restarts under G10 at T013, with T008 to T010 first. |
| B | Refuse the item 2 edits. Reverting them makes `npm run generate` fail on F-009's contracts. T012 then cannot be done until a CR moves the pins, so the same restart follows a CR. |
| C | Withdraw DEC-F019-01 and keep pack 2.5.0. This breaks the pack versioning rule (an additive change raises the minor version) and needs a G3 change. Not recommended. |

**Who decides:**
- The two reviews and DEC-F019-01: the synthetic-data owner (product owner role).
- The item 2 edits: the F-005, F-006, F-009 and F-013 owners.

## Re-checked by the continuation run (2026-12-05 20:03)

The block is still true:
- Neither review record exists (**Observed**).
- `tests/security/start-token.test.ts` fails 4 of 4 with the GEN-011 message (**Observed**).
- Every unticked task has a test through `startSystem()`, or is checked by one.

Nothing was changed apart from this section and the Progress row in `implementation-notes.md`. Option A still applies.

## State of the branch

- Branch: `sdd/F-019`. This run committed nothing (implement guardrails).
- Last safe state: snapshot commit `a461bc9`, plus this run's uncommitted changes, which `implementation-notes.md` §5 and §7 list.
- Checks:
  - `npm run build`, `npm run type-check` and `npm run lint` pass (Observed).
  - `check_residency.py` and `check_graph_scopes.py` pass (Observed).
  - The full `npm test` fails only for the reasons in item 1 and on `served-contracts`, which T015 and T022 close (Observed).

## Answered: Decision CF1 (2026-12-06)

The written G10 decision is `specs/019-assistant-connector-and-ai/review/convergence-feedback-1.md`: the coordinator under DLG-001, carrying the product owner's "One bump, F-014 first". It does not pick option A, B or C as written:
- F-014 alone takes pack 2.6.0.
- F-019 keeps 2.5.0 on this branch. Its version is assigned at merge by the coordinator.
- DEC-F019-01 is superseded.

Applied on 2026-12-06 (**Observed**):
- **Item 1 no longer holds.** The pack is back at 2.5.0. `sys-001.json` is byte-identical to the reviewed GEN-010 (`e325f29b2…`), and `sys-001-changes.json` to GEN-009-R1 (`552e380fe…`). No new generation exists and no review is needed. `tests/security/start-token.test.ts` passes.
- **Item 2's version edits are reverted.** The F-019 content edits that remain go to CR-F019-05 (T040).

Details are in `specs/019-assistant-connector-and-ai/implementation-notes.md` §10. Implement resumes at T008. This stop is closed.
