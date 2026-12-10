# Constitution Amendment Notes: F-024 Replanning (Documents and correspondence)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**). The draft is left exactly as it was, as
`prompts/replan.md` asks when nothing qualifies.

**For a person to look at first:** follow-ups 1 and 2 below. F-024's only code review on file found
5 blocking items when 27 of its tasks were built, and the G5 record does not mention it. F-024 also
merged over a store-call budget with no waiver that covers it. Both also happened on F-026.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- `tasks.md` Phase 12: Convergence (T107, T108, both LOW), and `analysis.md`.
- `implementation-notes.md`, except the Progress lines before T104; `evidence/defects.md`.
- `review/` (spec, plan and tasks feedback) and `reviews/pr-review.md` (pass 1, 5 blocking).
- The G5 record, the G6 pack, DLG-001, WVR-PERF-01 and WVR-SEED-01.

Test results quoted below are from those files (**Inferred**); no test was run in this stage.

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Convergence and the code review ran when 27 tasks were built, and neither was run again | G6 pack; `pr-review.md` pass 1 | Recurring (F-026, now F-024). Article 6 rules 1 and 2 already ask for stage order and a separate reviewer, and DLG-001 asks for 0 blocking findings or a written decision on each. The rules exist and nothing checks them. **PROPOSAL** (control, for a person): the driver refuses the code gate when the review or convergence is older than the last code commit |
| Relationship store-call budgets exceeded again; F-024 adds 2 calls to a base of 68 against 62 | G5 decision 2 | Recurring (F-014, F-016, F-021, F-025, F-026). The budget test caught it, so P12's control **worked**; the merge accepted the failure. Part C rule 5 already asks for a waiver (follow-up 2) |
| The pack raise stopped every started-system test until a person wrote two seed review records | Stop note | Recurring (F-026). WVR-SEED-01 (11 Dec 2026) now handles version-only seeds |
| The base merge broke typed-in counts (tables, Screens rows, document settings) | Commits `8126815d49`, `837b9036a5`, `fa9fba6e37` | Same kind as F-026. These count code and settings, not seeded records, so P10's answer-key rule does not reach them. The tests caught each one; fixing took minutes |
| Test helpers read the run day in UTC while the records mock reads it in Canberra time | Commit `45d663b68b` | P3's one-definition rule already covers it; the fix reuses F-021's `canberraDateOf` |
| `RS-24` and the pack version were taken by another feature first | Notes; base merge | Two features built at once. The second feature renumbered; P3 already covers shared identifiers |
| Some tests passed before any code; T037 was written after its code | Notes, fail-first evidence | P10 asks that this be reported as a gap, and it was |
| Ten screen defects found from pictures, one a missing "Try the label again" button | `evidence/defects.md` | P21 **worked**: each was fixed with a check that failed first |
| T097 would have taken pictures at 1280 px, so none in the tablet range | `analysis.md` C1 | P21 **worked**: caught before any code |
| The spec chose between two approved sources on its own | Spec feedback 1 | A4 rule 4 already forbids it; caught at G2 |
| A test token value tripped the foundation scan, which `--changed` runs miss | Notes, T104 | One-feature issue, caught before the code gate |

## Decisions every later feature must follow

The document settings read through `readSettingText`, the fixed refusal of risky file types, the
label-call pacing and the store-call counting rule are reused through P3. The rule that a document
follows its parent's current access level is P7 applied. None needs constitution text.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md` is
  left as it is, as in the earlier no-change replannings; it still describes F-041's amendment.
- Follow-ups for a person, not this file:
  1. **Review and convergence.** Some of the 5 blocking findings are plainly closed (the tasks are
     built, the seed records exist), but no reviewer has read the 15 document doors, the upload path
     or the screens. DLG-001 requires an independent review of every stage. Decide whether to run
     both now on the merged code, F-026 included.
  2. **Store-call budget.** G5 accepts the three failing cases "as at the F-026 gate" with no
     waiver. WVR-PERF-01 keeps "store-call budgets per door" as a control, so it does not cover
     this. Either fix the draft check (batch it, or skip it for artefacts that are not
     interactions; security lead) or record a waiver with an owner and an expiry.
  3. **FR-020 is not met in full.** "Document is being moved" is not built; T090 is open by the
     owner's decision of 10 Dec. It needs a change request on F-005 and F-006 after the pilot.
  4. **For the code owners:** the soft-delete and archive split sits in F-024, not F-006; the
     `tasks.md` table still says "total 501"; the approved plan files still name RS-24 to RS-26.
  5. **Still to be done by people:** the reading level of M-13, M-15 and M-27, the PDF in a real
     browser, the sandbox run (T099), and the open items OI-F024-01 to -12.
  6. The PROPOSAL above.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout" (a patch-level fix, for a person), and F-026's follow-ups 3 to 7 (see git
  `f0c3ba7030`).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/024-documents-and-correspondence/tasks.md` | As merged (`098222b269`) | `edff4340b74d` |
| `specs/024-documents-and-correspondence/analysis.md` | As merged | `5e42c0ce7c69` |
| `specs/024-documents-and-correspondence/implementation-notes.md` | As merged | `7ed23041dbc6` |
| `specs/024-documents-and-correspondence/evidence/defects.md` | As merged | `a02998718016` |
| `specs/024-documents-and-correspondence/reviews/pr-review.md` | Pass 1, as merged | `2e0759505f66` |
| `specs/024-documents-and-correspondence/review/spec-feedback-1.md` | As merged | `1797f04706bd` |
| `specs/024-documents-and-correspondence/review/plan-feedback-1.md` | As merged | `4b1d234145cf` |
| `specs/024-documents-and-correspondence/review/tasks-feedback-1.md` | As merged | `ef94c6dadc00` |
| `governance/approvals/024-documents-and-correspondence/G5.yaml` | 2026-12-11 | `e9f5524c51c8` |
| `governance/packs/024-documents-and-correspondence/G6-pack.md` | As merged | `ba233e47b5ee` |
| `governance/decisions/agent-delegation.yaml` (DLG-001) | Approved 2026-12-05 | `c311e07c563a` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | Approved 2026-12-09 | `c9a8d9e1eefe` |
| `governance/decisions/WVR-SEED-01-version-only-seed-records.md` | Approved 2026-12-11 | `1bd8a3dae625` |
