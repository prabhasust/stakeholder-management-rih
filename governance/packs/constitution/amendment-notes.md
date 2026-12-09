# Constitution Amendment Notes: F-021 Replanning (Commitments and obligations)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**). The draft is left exactly as it was, as
`prompts/replan.md` asks when nothing qualifies.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- `tasks.md`: Phase 12 (T110 to T116) and Phase 13 (T117 to T120), both Convergence. T113, T114
  and T120 are unticked in the merged file.
- `implementation-notes.md`, `analysis.md`, `reviews/pr-review.md` (pass 4, 0 blocking) and
  `review/pr-feedback-1.md` to `-3.md`.
- A text search of other features' notes, to count earlier test-first gaps, store-call budget
  breaches and clock faults.

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Tests written after the code (browser specs, page door, reading-level check, T111 unit test, T119) | T115; notes "Test-first gap" | Recurring: also F-005, F-006, F-009, F-010, F-023, F-028, F-051. P10 already forbids it and says to report it as a gap, which F-021 did each time. The rule is clear; it is not kept, so more wording would not help. **PROPOSAL** (control, for a person): G4 refuses a screen task whose browser spec has no earlier failing-test task |
| Due state a day off between about 13:00 and 24:00 UTC: the mock used the UTC day, the doors the Canberra day | pr-feedback-3 item 1 | One earlier clock fault (F-016 T049, the form's time zone), with a different cause. The baseline already sets Canberra time (SYN-TIM-02; Functional Specification 9.6). `canberraDateOf` is now shared, and P3's reuse rule makes later features use it |
| Timelines over F-016's store-call budgets (16 against 8; 33 against 14) after F-021 added an entry kind | T111; ADR-F021-08 | Recurring (F-014 list, F-016). The budget tests failed before merge, so P12's control **worked**. The owner raised the budgets to the measured 10 and 11, with a change request and an ADR. **PROPOSAL:** a plan that adds reads to a merged page states that page's new store-call count |
| The plan assumed `hasHiddenLinks` took a commitment, so "None recorded" showed as "Hidden" | T117; CR-F021-13 | One feature's plan error. The build failed closed (P7) until it was fixed. **The rule worked** |
| F-048's local-pack schema lacked `commitment-history`; stale F-009 generation log | T110, T112 | Failing tests caught both. Coordination across features, settled by change request |
| Some named screen states had no picture | T113 | P21 caught it, and convergence raised it as a gap. **The rule worked** |
| Spec, pack and answer-key checks | T019 to T026 | P10's answer-key rule (1.6.0): the tests read the key and differences were recorded. **The rule worked** |

## Decisions every later feature must follow

The due-date rules in `packages/commitment-rules`, the reminder read through `dueRemindersOn` only,
the Home hero registry, and the shared `Board`, `PinnedGroups` and `WorkRecordHighlights` parts are
reused through P3. None needs constitution text. CR-F021-12's skipped interaction read is accepted
for a single caller only; it is not a general rule.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md` is
  left as it is, as in the earlier no-change replannings; it still describes F-041's amendment.
- Follow-ups for a person, not this file:
  - T113, T114 and T120 are unticked in the merged `tasks.md`, and F-021's approvals folder holds
    G2 to G4 but no G5 record. The merge commit cites a product owner decision. Please confirm the
    pictures, secret scan and start time were settled.
  - OI-F021-10 (`features.yml`: F-032 depends on F-021) is for the roadmap replanning.
  - The two PROPOSALS above.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout" (a patch-level fix, for a person).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/021-commitments-and-obligations/tasks.md` | As merged (`c729b7c7d`) | `e8169bcbd3bd` |
| `specs/021-commitments-and-obligations/analysis.md` | As merged | `9e36eb45b6f0` |
| `specs/021-commitments-and-obligations/implementation-notes.md` | As merged | `e651c71413d4` |
| `specs/021-commitments-and-obligations/reviews/pr-review.md` | Pass 4, as merged | `3e4f4f9d95e4` |
| `specs/021-commitments-and-obligations/review/pr-feedback-1.md` | As merged | `2abd9bd29db9` |
| `specs/021-commitments-and-obligations/review/pr-feedback-2.md` | As merged | `45226ec9a871` |
| `specs/021-commitments-and-obligations/review/pr-feedback-3.md` | As merged | `3283623f6cf7` |
