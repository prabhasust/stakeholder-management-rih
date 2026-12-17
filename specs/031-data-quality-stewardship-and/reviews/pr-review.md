# Independent review: pr gate

Pass: 5

Blocking findings: 3

First item (expected, not a finding): G3 is STALE for plan documents the approved tasks told the implementer to update (`plan.md`, `threat-model.md`, `contracts/`), and G4 is STALE for `tasks.md`. A person re-approves them at this gate, together with the other features' files changed under the approved CRs (F-005, F-006, F-034 contracts and schemas; F-009 directory config; `access-reads.ts`, `register-facts.ts`, `stakeholder-cards.ts`) and the one earlier test assertion changed in `tests/integration/record-model-behaviour.test.ts`.

Evidence is **Observed** (run this session) unless marked **Inferred**. I ran six files in one call with `--testTimeout=60000`: `record-model-behaviour`, `export-lists`, `relationship-needs-attention`, `role-lens-answer-key`, `data-quality-budgets`, `data-quality-pack`. Result: 5 files failed, 11 tests failed, 37 passed. I did not run build, lint, type check, the scan or the browser specs; I rely on the notes for those (**Inferred**).

## Earlier findings (pass 4)
| Pass 4 finding | State |
|---|---|
| 3. T-DM-08 vs CR-F031-02 | **Fixed.** `record-model-behaviour` passes. Only the steward assertion changed, a comment names CR-F031-02, and the `owningTeam` refusal is kept. The notes name it for the shared-code owner. |
| 1. FR-025 counts red | **Not fixed, as ruled.** Six tests stay red pending OI-F031-PACK-01. The notes now give spec against built for each count. See blocking 1. |
| 2. Earlier features' keys red | **Not fixed.** See blocking 2. |
| 4. T115 over budget; tree not clean | **Partly fixed.** Store calls 27 to 24 (budget 40); cold `view=all` is 3.07 to 3.10 s against 3000 ms (notes); the budget test is still red in my run. Tree: see blocking 3. |

## Blocking
- `tests/integration/data-quality-pack.test.ts` (TS-39, six tests red): FR-025's counts are not met (notes table: 243 with no steward for 12; 3 unverified for 14; 142 with no primary owner for 6; 50 of 172 without a review date for 0). Approving would ship a requirement whose acceptance test is red. The coordinator ruled this waits for the owner; it is blocking until the owner decides. Fix: the owner rules on OI-F031-PACK-01 (grant earlier-row changes with a CR per affected guard, or relax FR-025 by a CR), recorded before approval.
- Earlier features' keys are red from F-031's new rows (`export-lists` 2, `relationship-needs-attention` 1 (list shows more rows than the key's 26), `role-lens-answer-key` 1 (`RL-ROLES-ON-TYPES` shows `…020002` and `…020003` beyond the key's 23); the notes add `export-log-alert` 3, `export-refresh` 1, `role-lens-earlier-filters` 1, `activity-pack`, `relationship-pack`, `relationship-priority` `fr_020` (**Inferred** from the notes)). The coordinator's rule is that F-031 may add rows but may not move an earlier list or key. The notes argue that no placement hides an open general Network person from a Network user, so this cannot be met without breaking FR-025. I think that argument holds for people in scope, but it is the builder's claim, and "red on the base too" was never run. Fix: the same owner ruling (OI-F031-PACK-01) must cover these files, either by CR to their keys or by giving F-031's added people a marker the earlier lists read past. Leaving them red is not a decision. The notes' explanation of "15 against 11" as `leftOutRowCount`, not a column, is plausible and matches `export-lists.test.ts` (**Inferred**); the G5 pack should say so.
- T115 (NFR-002 / NFR-PERF-02): `data-quality-budgets` cold `view=all` is still red (notes: 3.07 to 3.10 s on this machine against 3000 ms; red in my run too). The notes leave T115 open and ask the tech lead to confirm on a quiet machine. The ruling was "one cold call under 3000 ms". Fix: show one cold call under 3000 ms on a quiet machine, or the owner records a CR for the budget. Unproven, so not tickable. Also the tree is not clean: `test-results/` has 7 deleted and 2 modified tracked files, `.f031-tmp/` is untracked, `scratch-f031/` is tracked (committed in `a51d3416`), and the T-DM-08, `register-facts.ts`, notes and `impact.md` edits are uncommitted. Fix: a person restores `test-results/`, removes `.f031-tmp/` and `scratch-f031/`, and commits by task.

## Worth fixing
- The notice scope is DEC-F031-01 option A (recorded). The G5 pack must say "not met, OI-F031-DEC01" for FR-016, FR-020, FR-022, SC-008, SC-009.
- The `register-facts.ts` change (`datesOnly` skips the by-person interaction read) now relies on `artefactsReadAgainAsTheUser` for draft filtering; the notes say another user's draft is still left out by F-006's `draftOwner`. `data-quality-stale` and `-stale-hidden-contact` are reported passing (**Inferred**); the security reviewer should read this diff at merge with CR-F031-03.
- The T139 lens leaves people and organisations unfiltered: an assumed reading of F-015 FR-004. The approver confirms.
- `RS-39` may be renumbered at merge (F-022 uses RS-38 to RS-44).
- Fail-first was not shown for T007, T008, T043 to T047, T061, T139.
- Security scan, residency and graph-scopes were **not run** this round (commands are still `<cmd>` in `AGENTS.md`); the smoke set and `--changed` run were not re-run. State this in the G5 pack, not as passed.
- `framework-pack-items` `fr_041` needs a 60 s timeout; not a finding by itself.
- `impact.md` says `docs/release-notes/f-031.md` was not checked; it must not claim T115 met or earlier rows changed.

## Checked and found sound
- Stale text in `implementation-notes.md` is gone; the "How to read this change" matches the pack and rulings steps (RD-29).
- The pack adds only `PACK-DQ-*` rows and writes no column on an earlier row (`data-quality-earlier-keys` per notes).
- The notes record spec-against-built per FR-025 count honestly, with the reason for each gap.
- No secret, credential-like test value, region change, Graph scope, connector set to live, or edit to `AGENTS.md`, `CLAUDE.md`, `.github/**` or `governance/baseline/**` was found in the diff I read.
- The T-DM-08 change is narrow and keeps the `owningTeam` refusal.

## Assumed defaults for the approver
| Item | Default | Note |
|---|---|---|
| Digest "7 days" | 7 Canberra calendar days | T014 |
| Door body limit | 2,000 characters | T021 |
| RS-39 judged on the write | `confirmedOn` only with status confirmed | T007 to T011 |
| Review state from the stored date only | no dependence on `review.months.*` | T061 |
| Lens keeps role-linked issues and positions, leaves people and organisations | F-015 FR-004 reading | T139 |

Verdict: Not ready, 3 blocking. The builder work asked for in feedback 5 is largely done (T-DM-08, the speed cut, notes). What remains is an owner decision on OI-F031-PACK-01 covering both the FR-025 counts and the earlier keys, and proof or a CR for the T115 budget, plus clean-up and commits by a person.
