# Constitution Amendment Notes: F-026 Replanning (Accountability view)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**). The draft is left exactly as it was, as
`prompts/replan.md` asks when nothing qualifies.

**For a person to look at first:** follow-ups 1 and 2 below. F-026 merged without an independent
review or a convergence of the finished code on file, and with a failing store-call budget that
the waiver named for it does not cover.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- `tasks.md`, Phase 9: Convergence (T064 only), and `analysis.md`.
- `implementation-notes.md`, `evidence/defects.md`, `review/` (plan, tasks and PR feedback) and
  `reviews/pr-review.md` (pass 4, 3 blocking).
- The G5 record, the G6 pack and the stop note on relationship budgets.

Test results quoted below are from those files (**Inferred**); no test was run in this stage.

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| F-026's new pack rows broke about 29 earlier test files, and later an F-023 browser test that expected three named risks | Notes, PR-feedback rounds 3 and 4; commit `4c715626a3` | Recurring when a pack grows. P10's answer-key rule already says how to avoid it. The fix applied it: earlier keys now count F-026's rows. Some counts are still typed in (follow-up 4). The rule is right; more wording would not help |
| `listNeedsAttention` over its store-call budget again (68 against 62) | Stop note; G5 notes | Recurring (F-014, F-016, F-021, F-025). The budget test caught it, so P12's control **worked**; the merge accepted the failure. The cause is one read in F-006's draft check, which needs a fix, not a rule (follow-up 2) |
| Convergence ran when 3 tasks were built, and the last PR review when 9 were | G6 pack; `pr-review.md` pass 4 | Article 6 already requires stage order and a reviewer separate from the builder. A rule not followed is not a missing rule (follow-up 1) |
| "Type check clean" was recorded for a command that had exited 1 with no message | Notes, T055 and closing type check | A6 rule 3 already forbids it. The author found it, corrected it and fixed six errors. **PROPOSAL** (control, for a person): `scripts/run-quality-checks.ts` prints why it failed when `node_modules/.bin` is missing |
| The access-log key was widened to agree with what F-006 logs | Decision 18 | Disclosed, and sent to the security lead. F-025 had a similar case. Correcting a key is allowed when the spec shows it is wrong; here the breadth of logging is still undecided (follow-up 3) |
| The seed review record and pack version stopped the build twice | PR-feedback rounds 1 and 2; base merge | The human review of a seed **worked** as intended. **PROPOSAL** (control): list the review record as a person's step in each plan that raises the pack |
| Four board and list defects found from pictures | `evidence/defects.md` | P21 **worked**: each was fixed with a check that failed first |
| The "Show all" link could open a different set from the count shown | Plan feedback 1 | One-feature issue, caught at G3 |

## Decisions every later feature must follow

The shared `Board` options (`headingOf`, `emptyOf`), `PinnedGroups` without a count, the exported
`KindLabel` and the bound cursor are reused through P3. The mock's duplicate-page fix is already
shared code. F-022 replaces the issue rule in `issue-state.ts`, as planned. None needs
constitution text.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md` is
  left as it is, as in the earlier no-change replannings; it still describes F-041's amendment.
- Follow-ups for a person, not this file:
  1. **Review and convergence.** The PR review on file (pass 4) says "Not ready: 3 blocking", and
     the G6 pack says "not converged". Both describe the feature before most of it was built, and
     neither was run again. The G5 record rests on the coordinator's test evidence. Decide whether
     to run both now on the merged code.
  2. **Store-call budget.** G5 accepts the failure "under WVR-PERF-01". That waiver defers only
     long speed runs and keeps "store-call budgets per door" as a control, so it does not cover
     this. Either fix the F-006 draft check (stop note option 1 or 2, security review) or record a
     waiver (option 4).
  3. **Security lead:** the breadth of the access log (Decision 18) and the EV-005 key difference
     in G5.
  4. Typed-in pack counts remain in `commitment-pack.test.ts` and `risk-pack.test.ts` (98 to 108,
     59 to 65); the next pack raise will break them again.
  5. G5 reports 24 failed files in the full run. 16, the offline tests among them, failed because
     the worktree has no `node_modules/.bin`; G5 records no later run of those 16.
  6. G3 and G4 need re-approval, `tasks.md` T010 and T064 stay unticked, and sandbox was not run.
  7. The two PROPOSALS above.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout" (a patch-level fix, for a person).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/026-accountability-view/tasks.md` | As merged (`c24d349d15`) | `644328e30ed1` |
| `specs/026-accountability-view/analysis.md` | As merged | `4ba77b69a48a` |
| `specs/026-accountability-view/implementation-notes.md` | As merged | `e2d4b62d6cb6` |
| `specs/026-accountability-view/reviews/pr-review.md` | Pass 4, as merged | `cdfeee1d236e` |
| `specs/026-accountability-view/review/plan-feedback-1.md` | As merged | `c6669c11938a` |
| `specs/026-accountability-view/review/tasks-feedback-1.md` | As merged | `397dad1092a7` |
| `specs/026-accountability-view/review/pr-feedback-3.md` | As merged | `40689c9e9eff` |
| `specs/026-accountability-view/evidence/defects.md` | As merged | `1cd706971087` |
| `governance/approvals/026-accountability-view/G5.yaml` | 2026-12-10 | `f344c3a422c9` |
| `governance/packs/026-accountability-view/G6-pack.md` | As merged | `a299ce652c1e` |
| `governance/stops/2026-12-10-F-026-relationship-budgets-after-f025-merge.md` | As merged | `b64fac39f0da` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | Approved 2026-12-09 | `c9a8d9e1eefe` |
