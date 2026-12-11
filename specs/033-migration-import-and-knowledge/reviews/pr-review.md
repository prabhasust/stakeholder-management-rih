# Independent review: pr gate

Pass: 3

Blocking findings: 4

Scope note: this pass was static. I read `tasks.md`, `implementation-notes.md` (rounds 17 to 24, "T107 full run", closing summary), `governance/packs/F-033/G5-pack.md`, the route files, and the approvals folder. My shell was refused for test, type-check, lint and gate-check commands, so **I ran no check**. Every test and check result below is the author's **Observed** claim, not mine. Counts I made myself are marked **Observed (reviewer)**.

Expected stale approvals (not findings): G3 is STALE for `data-model.md`, `plan.md`, `research.md`, `threat-model.md` and `contracts/notes-workbooks-ports.md`, which T002 told the implementer to update. A person re-approves them at this gate. `tasks.md` changed only by ticks (diff shows only `[ ]` to `[x]` lines).

## Earlier findings (pass 2)
1. Feature mostly unbuilt (501 stubs, no notes connector, no screens): **Fixed.** **Observed (reviewer):** `connectors/onenote-notes/` exists; the three `routes.ts` files mention 501 only in a comment; `apps/web/src/features/migration/` and `features/knowledge/` hold screens. `tasks.md` has 96 ticked and 11 open (Observed (reviewer)), matching the notes. The older "9 ticked" count came from a wrong grep; it was my error.
2. Missing seed review records GEN-024 and GEN-009-R14: **Fixed.** `directory-review-GEN-024.yaml` and `change-records-review-GEN-009-R14.yaml` now exist (Observed (reviewer); commit 640bb1d8).
3. Engager `export` right removed and earlier security tests edited without owner approval: **Not fixed.** Notes line 64 says part E "is for the security lead at the code gate". No approval is recorded. See blocking item 3.
4. Required checks not evidenced: **Partly fixed.** The pack reports build, lint, type-check, residency and graph-scopes as passing (author-observed). Full `npm test` failed, gitleaks and Spectral did not run. See blocking item 4.

## Blocking
- `implementation-notes.md` "T107 full run" row 2; pack section 5: F-033 caused a failing test that is left failing. `tests/contract/required-values.test.ts` fails because T025 added five values (`V-NOTES-PAGES`, `V-WORKBOOKS`, `V-ARIA-FILES`, `V-SESSION-TRANSCRIPTS`, `V-UNVERIFIED-AT-T`) to `data/synthetic/reconciliation/local-required-values.json` that F-048's schema rejects (15 errors). Merging breaks the main suite. Fix: a person decides (G03) between extending F-048's schema enums and changing the values; apply it and show the test passing.
- `implementation-notes.md` pack section 2, item 2 and `tests/system/migration-call-counts.test.ts`: NFR-PERF-10 is not met. The check step makes 44, 20 and 68 store calls for 5, 5 and 12 rows against budgets of 18, 18 and 39, and the miss is hidden behind an `it.fails` test. Approving accepts a missed non-functional requirement. Fix: batch or cache the per-row duplicate search so the budgets hold, or have a person record a written waiver or budget change; do not approve with the budget silently failing.
- CR-F033-02 part E (`tests/unit/access-decide-action.test.ts`, `data/synthetic/access-answer-key.ts`, `tests/security/access-role-matrix.test.ts`, `tests/security/access-export-create-log.test.ts`): the engager's `export` right was removed and security tests were edited, and the notes say this is not delegated and needs the security lead. No written approval exists. `access-export-create-log.test.ts` grants the right inside the test, so no real role covers that path. Fix: the security lead approves part E and the changed coverage in writing, or revert both.
- Feature not complete and checks not clean (A6, AGENTS.md "run all five before done"): 11 tasks are open, including T107 (the closing five-check task) and T101 (security suite not fully green). T047, T053, T055, T087 and T097 to T100 are blocked because the screens have no route. Adding the navigation items needs edits to F-010's contracts and fixtures, which breaks 18 F-010 tests (notes Round 17, Round 24). The built screens cannot be reached by a user, and no browser spec ran. gitleaks and Spectral did not run. The full `npm test` run failed with 59 tests in about 20 files, of which only the `required-values` failure is shown to be F-033's; the rest are "unconfirmed" and were not re-run alone. Fix: a person decides T053 (Round 17 option A or B) and the held scope; then run the changed-file tests, the browser set and smoke set, and the five checks to a clean result, and re-run each unconfirmed failing file alone to classify it.

## Worth fixing
- Commit hygiene: roughly 160 files are uncommitted in the working tree, and the pack says "the implementer committed nothing". The repository rule is one task per commit with `T### [FR-###]` messages. A person must commit, or accept the squash.
- `scratch-summ.mjs` is deleted in the working tree (good); the deletion must be part of the commit.
- `commitment-reminder-*` tests fail alone; the author infers a date dependence (pack anchor date 2026-12-01) but did not trace it. Confirm they fail on the base branch too.
- "Pending contract changes" in `implementation-notes.md`: missing 403s and 400s, the `no-text-found` reason and the `editedValues` limits are still open. `tests/contract/record-door-conventions.test.ts` carries known gaps. A person decides each, and the F-013 owner confirms the RDC-03 change.
- Cost: 107 tasks against the cost model's "≤ 40"; the cost owner must accept or restate the model.
- There is no pull-request "How to read this change" note yet (E06 check 7). The notes carry per-round sections only.
- T082, FR-022, FR-023, FR-055 and SC-013 are held for F-020 (DEC-F033-01, DEC-F033-02). That is a recorded decision, so I do not raise it, but the approver should see that the AI part of FR-025 ships as `ai_unavailable`.

## Checked and found sound
- 24 migration, knowledge and OneNote operations are registered and no longer stubbed. Area switches fail closed (`services/bff/src/api/area-doors.ts`).
- No connector set to live; residency and graph-scope checks reported clean by the author. I did not re-run them.
- The run stopped on human-owned files (seed reviews, F-010 contracts) rather than writing them. The approvals folder now holds the two review records a person wrote.
- Failure of F-019's fixture (`assistant-source-check`) was fixed by changing values, with the assertion unchanged, according to the notes.

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| Roles holding `session-participant` | engager, relationship_owner, data_steward | T011 |
| Single-condition grant on migration and session tables | `ONLY_CONDITION_ON`, fail closed | T011 |
| Area switch default | on in simulated mode, off elsewhere | T015 |
| Prohibited column list | author's list in `services/bff/src/migration/migration-settings.ts` | T012 |
| Ambiguous duplicate rule | same family name and first initial | Round 5 |
| Header-only file / over-long key / over-wide table | `empty` / `bad_row` / `bad_data` `too_large` | Round 7 |
| Mock key | run-bound token per seeded hub user | Round 7 |

## Verdict
Not ready: 4 blocking.
