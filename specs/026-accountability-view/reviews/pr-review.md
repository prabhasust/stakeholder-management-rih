# Independent review: pr gate

Pass: 4

Blocking findings: 3

Scope: F-026 Accountability view, branch `sdd/F-026`, working tree against HEAD (10e446ff). Reviewed against E06 and `prompts/author-self-check.md` (Implement). Evidence is **Observed** from `tasks.md` counts, directory listings, `git status`, `git diff --stat HEAD` and `implementation-notes.md` (round 4). I ran no test suite; no test result is claimed here. The author's targeted-run results are quoted as the author's, not mine.

## Earlier findings (pass 3)
1. T010 to T063 unticked, feature not built: **not fixed**. Still 9 ticked, 55 unticked. `services/bff/src/accountability/` does not exist; `apps/web/src/features/accountability/` holds only `accountability-types.ts`. Round 4 built no task. The feedback told the author to build T011 to T063 after the key work; the author stopped after the key work.
2. Earlier features' tests broken by F-026 pack rows: **fixed in part**. The decision (keep the layout, make answers key-driven) was applied. Per the author, 28 of 29 files pass in targeted runs; `commitment-faults.test.ts` still fails (see below). Not re-run by me.
3. Earlier tests edited without a record: **fixed**. Round 4 lists each edited file with a one-line reason in `implementation-notes.md`. Whether each edited test still fails when the behaviour is missing is not shown (see worth fixing).
4. Uncommitted work, one task per commit: **not fixed**. 22 files (167 insertions, 39 deletions) are modified and uncommitted; the notes say the apply-feedback rule forbids committing and the driver does it. `test-results/*.json` are not modified in this tree.

## Blocking
- `specs/026-accountability-view/tasks.md` (T010 to T063 unticked): FR-001 to FR-015, FR-017 and Stories 1 to 4 have no code. About 14% of the tasks are done. Fix: build T011 to T063 test-first, one task per commit (`T### [FR-###]`), then re-present.
- `implementation-notes.md` round 4, "Not fixed, needs a decision": `tests/system/commitment-faults.test.ts` fails in `duplicate` mode. `mocks/record-store/faults.ts` `withDuplicateRow` cuts the last row of a 100-row page, so row 100 is lost and the overdue total reads 12, not 13. With 108 commitments (FR-018) the table is over one page. This is a defect in a mock that `connector-impact.md` says F-026 does not change, so fixing it changes approved scope and needs a person's decision (option 1: F-026 fixes the mock, with a G3 note; option 2 conflicts with FR-018). Issues (132) and risks will meet the same limit in T011 and T019. Fix: a person decides; then the mock fix lands with a failing-first test, and the faults file passes.
- Base line and evidence: the branch is not shown green. The full `npm test` has not been run since round 3 (43 files failing then), round 4's targeted run still has one failing file, and T010 (which names the full run) is unticked. Approving would merge an unproven base. Fix: after the mock decision, the targeted files pass, then the full `npm test` runs once at the code gate as the feedback says.

## Worth fixing
- `tasks.md` T064 was appended by an earlier run; record it in `implementation-notes.md` and let a person re-approve G4.
- The edited earlier tests (`risk-escalation-once`, `interaction-filters`, `interaction-timeline-every-user`, `interaction-organisation-timeline`) now read answers from the key. Show that each still fails when the key or the behaviour is wrong. The 60-second timeouts on `commitment-reminder-read` and `risk-read` hide slowness; check the page size or the pack rather than only the limit.
- `interaction-answer-key.ts` keeps `commitmentIds` out of the key file because the F-016 schema refuses extra properties; tests re-derive it from `keySeedView`. That makes the test and the key share one computation. Add one independent hand-counted case.
- `tests/performance/playwright.accountability.config.ts` names a perf spec that does not exist.
- No G5 pack and no "How to read this change" note yet.
- Pack-size check (6 issues, 10 commitments, 6 risks): the notes give 22 F-026 items and the counts 108 commitments and 65 risks; I did not re-count the output files.

## Checked and found sound
- No human-owned file (`governance/**`, `AGENTS.md`, `.github/**`, `prompts/**`) shows as changed by the run in `git status`.
- The author followed the coordinator's decision (keep the approved layout; key-driven answers) and did not loosen a check; changes are listed per file.
- The author stopped and reported the mock defect rather than editing the mock unasked.
- No new dependency, secret, real data or non-Australian region seen in the diff stat.

## Assumed defaults for the approver
None.

## Verdict
Not ready: 3 blocking. The earlier-feature breakage is nearly resolved, but 55 of 64 tasks remain unbuilt, and a person must decide the mock page-limit fix.
