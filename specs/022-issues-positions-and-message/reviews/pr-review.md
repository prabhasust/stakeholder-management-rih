# Independent review: pr gate

Pass: 5

Blocking findings: 6

Gate state: G3 STALE (contract files T002 and T021 told the implementer to change; this round adds `x-srih-role-lens` markers and parameters) and G4 STALE (`tasks.md` changed) are expected at this gate; a person re-approves them. I relied on the G0 record. I did not run the G5 check. The round's changes are uncommitted in the working tree; I reviewed them there.

Tests I ran (Observed, 14 files together, 164 s): 89 of 93 tests pass, 11 of 14 files pass. Not run by me: build, lint, type check, security scan, browser specs, smoke set, bundle-size, full `npm test`.

## Earlier findings (pass 4 and feedback 5)

| Earlier finding / ruling | State |
|---|---|
| Pass 4 #1 earlier access tests red | **Mostly fixed (Observed).** record-scope-no-change, record-store-search-changes, access-log-entries, access-visibility-routes and access-mock-parity pass. `record-cursor` fr_009 and `f009-roles` ROLE-02 are still red. |
| Pass 4 #2 role-lens-coverage | **Fixed (Observed).** role-lens-coverage and f022-role-lens pass. |
| Pass 4 #3 relationship tests | **Fixed (Observed).** needs-attention, priority and settings pass. |
| Pass 4 #4 store budgets | **Partly fixed.** The six budgets the owner listed pass. Six more are still red (below). |
| Pass 4 #5 RS numbers (DEC-F022-10) | **Fixed.** The owner ruled option a; the notes carry the mapping table. I did not re-check each row of the table against the code. |
| Pass 4 #6 `test-results/` modified | **Not fixed.** `interaction-store-calls.json` and `register-duplicate-timing.json` are still modified (git diff: 64 lines). |
| Feedback 5 ruling 4 (first load under 180,000) | **Not met.** The author reports 182,149 and did not run it again; not fixed by lazy loading (already lazy). |
| Feedback 5 ruling 5 (messaging-seed) | Met (14 of 14 pass). |
| Feedback 5 ruling 6 (parity test for a missing audience) | Met (access-mock-parity passes, new T-PAR-02). |

## Blocking
- `tests/system/record-cursor.test.ts:81` (fr_009): id `…6103` answers 200 where 404 is expected (Observed, still red). Ruling 1 called this an access defect and said to fix the code. `implementation-notes.md` ("Round pr feedback 5") says instead that it is a page-boundary shift and 200 is correct. That is **Inferred**, not Observed: no run shows 6103 is still in a scope the user kept. The test takes `movedAway` from the answer key's page 2, so a shifted boundary could also produce it. Fix: show with a run which scope 6103 holds and which scope the user kept. If it is one the user lost, fix the access code. If it is in reach, the owner decides whether the test changes or F-022's issue titles are placed after the earlier ones. Do not leave it as an unverified claim at an access gate.
- `tests/integration/f009-roles.test.ts:63` (ROLE-02): `not_found` where `allowed` is expected (Observed). The notes say CR-F022-01 B/H changes who may approve. A test that passes on the base and fails on F-022 is a changed earlier behaviour that is not yet approved by a person. Fix: the owner rules, with the test, line and rule (CR-F022-01 B/H) listed in the pack. Until then it stays blocking.
- `tests/system/f022-store-budgets.test.ts:108,122`: `namePositionApprover` 6 against 5 and `updateIssue` 17 against 5 are red (Observed); the notes list four more over budget (updatePositionVersion 10, updatePosition 11, createPositionVersion 12, retirePosition 6, all unlisted in ruling B). NFR-001 / SC-010 is unmet for these six doors and ruling B restated only six others. Budgets must not be raised by the builder. Fix: ask the owner (tech lead) to rule on these six (restate or cut the read-back) and list them in an open item. Leaving a red test in the F-022 suite is not acceptable at G5.
- First load: 182,149 gzip bytes against the 180,000 limit (`tests/performance/bundle-size.test.ts`; figure from the notes, I did not re-run). The base passes. The author says F-022's share is about 570 bytes, so the cut needed is small (about 2,150 bytes over the limit). Fix: find more to load lazily (anything F-022 added to the first-load path, e.g. its edits to `App.tsx`, `Shell.tsx`, `LinkedRecordsSection.tsx`), or the owner rules on the limit. Do not raise it.
- `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` are modified in the working tree (Observed). Ruling 7 says restore them and commit no run output. Fix: `git restore test-results` before committing.
- Checks not recorded: the security scan, the residency check and the graph-scopes check were not run (the notes say permission was asked and not given). Per A6 these are `not run`, not ✔. The gate cannot be passed on a pack that claims them. Fix: a person runs them, or the pack states them `not run` and the approver accepts that.

## Worth fixing
- The status in the notes' "How to read this change" says "first load not met", but the section's numbered list then restarts at 7, 1, 2, 3, 8, 9... (two item 7s, mixed order). Renumber so a reader can follow it; the older numbered items could move under a "Earlier parts" heading.
- Ruling 8 (record each file alone, then all together) is only partly recorded; I ran the 14 together and 3 files fail, so the notes' "Fixed (Observed, each run alone)" may not hold in a combined run for the budgets.
- The `updatePositionVersion` answer-key entry for ML-202 (200 against an Engager 403), the weakened "author who is also approver" spec, T085 pictures not looked at, and the CI-only security scan: as in pass 3, unchanged.
- `isF022Row` decides "whose a row is" by whether it has an audience or is `never-approved`. That is a rule about access held in three copies (mock, access model, answer key). They agree today (access-mock-parity passes), but a position row F-022 creates with a missing audience is the exact case the parity test must refuse; T-PAR-02 covers it. Keep the three in step at every change.

## Checked and found sound
- The widened-access failure (PACK-POS-001) stays fixed: access-mock-parity and access-visibility-routes pass (Observed).
- Relationship tests: needs-attention, priority and settings pass alone and with the others (Observed). No earlier key or test was edited for them, as far as `git status` shows.
- Role lens: `services/bff/src/role-lens/lens-for-lists.ts` applies F-015's `internalRole`, `externalRole` and `lens` on the four list doors; `f022-role-lens` (5 tests) and `role-lens-coverage` pass (Observed). F-022's own parameters are kept.
- messaging-seed 14 of 14 pass; only the three F-022 fingerprints were re-recorded, with a comment.
- No live connector, real data, secret-like value or non-Australian region found in the files changed this round (inspection of the change list). No earlier budget was raised.
- `tests/unit/zz-probe.test.ts` is deleted; it was a stray probe file and its removal is right.
