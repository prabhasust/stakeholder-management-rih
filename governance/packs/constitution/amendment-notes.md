# Constitution Amendment Notes: F-025 Replanning (Priority, relationship status and heat map)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**). The draft is left exactly as it was, as
`prompts/replan.md` asks when nothing qualifies.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- `tasks.md`, Phase 12: Convergence (T098 to T104), and `analysis.md`.
- `implementation-notes.md`, `evidence/defects.md`, `review/` (tasks feedback 1, PR feedback 1,
  impact) and `reviews/pr-review.md` (pass 2, 1 blocking).
- `governance/approvals/025-priority-relationship-status-and/G5.yaml` and the G5 pack.
- A text search of other features' notes for test-first gaps and answer-key changes.

Test results quoted below are from those files (**Inferred**); no test was run in this stage.

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Tests written after the code (guard tests, browser specs, form, pill) | T102; notes "Gap (P10)" | Recurring, F-021 included. P10 already forbids it and says to report it as a gap, which F-025 did; most guard tests were then shown to fail on a planted fault. More wording would not help. **PROPOSAL** (control, for a person; repeats F-021's): G4 refuses a screen task whose browser spec has no earlier failing-test task |
| The answer-key builder was changed to agree with the door, in four places | Notes, ASSUMPTION (T061) | Other features also corrected key generators (F-014, F-016). Correcting a wrong key is right when the spec shows it is wrong, and the notes cite the contract and spec. P10's answer-key rule was followed: the tests read the key. One thing to watch, see follow-up 1 |
| `listNeedsAttention` over its store-call budget (232 against 62) | T098; CR-F025-08 | Recurring (F-014, F-016, F-021), but the budget test caught it before merge and the code was fixed to 39 calls with the budget kept. P12's control **worked**. F-021's PROPOSAL (a plan states the new count for a merged page) still stands |
| Two approved rules clashed on the access log (F-025 FR-008, F-051 T-51-07) | T099; CR-F025-09 | The build changed neither and raised it for a person, as A4 rule 4 asks. **The rule worked** |
| New pack records and ids clashed with merged features (F-016 timelines; RS-22 and link ids against F-021) | T100; CR-F025-10; G5 notes | Failing tests and the base merge caught them. P3's reuse rule already names rule ids. Parallel branches cannot see each other's ids, so wording would not prevent it. **PROPOSAL** (control): reserve id ranges per feature on the roadmap |
| A heat map cell had no colour though tests passed | `evidence/defects.md` item 1 | Found from a picture, as P21 intends. **The rule worked**; but see follow-up 2 |

## Decisions every later feature must follow

The shared `changeSetting` door code, the one-entry opinion-read log (`loggedAsOpinionRead`), the
batched `contactOf` read and design-system section 12.6 are reused through P3. Append-only,
owner-recorded assessments (ADR-F025-02) are F-025's data rule, not a general one. None needs
constitution text.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md` is
  left as it is, as in the earlier no-change replannings; it still describes F-041's amendment.
- Follow-ups for a person, not this file:
  1. The notes ask a person to review T061's answer-key change, and the G5 record does not mention
     that review.
  2. P21 asks for each picture to be compared. `evidence/defects.md` says only some of the 84 were
     opened; G5 says the heat map and priority map match. The rest have no recorded comparison.
  3. T002, T090, T091 and T095 to T104 are unticked in the merged `tasks.md`.
  4. G5's accepted follow-ups stay open: T104's flaky spec, the RS-24 and 9601 notes, the
     design-words and access-mock-parity base fixes, and the count-door entry (security lead).
  5. The two PROPOSALS above.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout" (a patch-level fix, for a person).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/025-priority-relationship-status-and/tasks.md` | As merged (`c0a7a8215`) | `fe908d7fe9d4` |
| `specs/025-priority-relationship-status-and/analysis.md` | As merged | `236958dc18a6` |
| `specs/025-priority-relationship-status-and/implementation-notes.md` | As merged | `c9f6ef6434c5` |
| `specs/025-priority-relationship-status-and/reviews/pr-review.md` | Pass 2, as merged | `b4743e147237` |
| `specs/025-priority-relationship-status-and/review/tasks-feedback-1.md` | As merged | `e2ed2e0e1966` |
| `specs/025-priority-relationship-status-and/review/pr-feedback-1.md` | As merged | `3dc29ad0c05e` |
| `specs/025-priority-relationship-status-and/review/impact.md` | As merged | `ee105445ea93` |
| `specs/025-priority-relationship-status-and/evidence/defects.md` | As merged | `34617edf1999` |
| `governance/approvals/025-priority-relationship-status-and/G5.yaml` | 2026-12-10 | `ecad7f6a823a` |
