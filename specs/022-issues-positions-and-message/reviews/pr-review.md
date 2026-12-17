# Independent review: pr gate

Pass: 6

Blocking findings: 3

Gate state: G3 STALE (contract files T002 and T021 told the implementer to change) and G4 STALE (`tasks.md` changed) are expected at this gate; a person re-approves them. I relied on the G0 record. I did not run the G5 check. This round changed only `implementation-notes.md` (new section "Round pr feedback 6") and added `review/pr-feedback-6.md`; no code, seed, test or key changed (Observed: `git status`, and the last two commits touch no code this round).

Tests I ran (Observed): `tests/system/record-cursor.test.ts` alone: 4 passed, 1 failed (fr_009, id `5eed0006-0000-4000-8000-000000006103` answers 200, 404 expected, test line 81). Matches the notes. Not run by me: the 14-file set, build, lint, type check, security scan, browser specs, smoke set, full `npm test`. The merge-step results (bundle-size, residency, graph-scopes, gitleaks) are recorded by the coordinator, not by me.

## Earlier findings (pass 5 and feedback 6)

| Earlier finding / ruling | State |
|---|---|
| Pass 5 #1 record-cursor fr_009 unverified claim | **Verified in the notes, still red.** The notes now print scope and sensitivity of 6103, 6105, 60008 and 60002 for SEED-USER-004 (kept scope: network); all four are in reach, so it is not a leak. I re-ran the test and confirm it is red; I did not re-run the printout (builder's figures, not reproduced by me). The cause given (3 F-022 retail-facing rows ML-105/106/110 join the 3 earlier ones on page 1, so the offset skips 6 more rows) fits the test code at lines 69–81. Ruling 1 said leave it red and list both options for the owner; that was done. Owner decision still needed. |
| Pass 5 #2 f009-roles ROLE-02 | Not fixed, by ruling (owner decides; test untouched). |
| Pass 5 #3 six store budgets | Not fixed, by ruling (no budget raised; tests red). The six are now named in the notes with measured and allowed counts. |
| Pass 5 #4 first load | **Fixed** per coordinator (bundle-size passes on the merged branch, base carries the trim). Not re-run by me. |
| Pass 5 #5 `test-results/` modified | **Fixed** per coordinator; I saw no `test-results` change in this round's commits. |
| Pass 5 #6 checks not recorded | **Fixed** per coordinator (residency and graph-scopes pass; gitleaks 0). Security scan result is the cloud gitleaks run only. These are recorded as Observed by the coordinator, not by the builder; the pack must say so. |

## Blocking
All three need an owner ruling, not more builder work. Approving as it stands would pass red tests at an access gate.
- `tests/system/record-cursor.test.ts:81` (fr_009): red on this branch, green on the base. Not a leak per the notes, but F-022's seed titles change an earlier feature's page boundary. Fix: the owner chooses (1) change the test to expect 404 only for ids outside the kept scope, or (2) change the titles of ML-105, -106, -110 in the plan so they sort after position 25 (also moves the answer key). Until chosen, the test is a known red.
- `tests/integration/f009-roles.test.ts:63` (ROLE-02): CR-F022-01 B/H narrows F-009's role-based approve to the named approver. Fix: the owner accepts it at G5 and updates the F-009 test, or reverts the rule. List the test, line and rule in the pack.
- `tests/system/f022-store-budgets.test.ts`: six budgets over (namePositionApprover 6 vs 5, updatePositionVersion 10 vs 5, updatePosition 11 vs 6, createPositionVersion 12 vs 5, retirePosition 6 vs 4, updateIssue 17 vs 5). NFR-001 / SC-010 unmet for these doors. Fix: the tech lead rules to raise each budget with a recorded decision (as DEC-F022-BUDGETS did for others) or the builder cuts the read-back calls. Builder must not raise them.

## Worth fixing
- The pack should list as "known, not F-022's (load)": interaction-every-surface, accountability-list, role-lens-faults, citing the coordinator's laptop re-run on base and branch. I did not reproduce that.
- The "How to read this change" numbering in the notes was flagged in pass 5 (two item 7s); I did not check whether it was renumbered this round.
- Earlier unchanged items: the `updatePositionVersion` answer-key entry for ML-202, the weakened "author who is also approver" spec, T085 pictures not looked at, and the access rule for "whose a row is" held in three copies (mock, access model, answer key; access-mock-parity covers it).

## Checked and found sound
- The fr_009 analysis is consistent with the test: `movedAway` is computed from the answer key's page 2 minus the live page 2, so extra skipped rows from a shifted boundary produce this exact failure, and the ids it names are in a kept scope.
- No test, key or seed was edited to make fr_009 pass; ruling 1's "do not edit the test or the key" was respected.
- No new credential-like value, live connector, real data or non-Australian region found in this round's changes (the round changed notes only).
- The widened-access fix (PACK-POS-001), role-lens coverage, relationship tests and messaging-seed were green at pass 5 and this round changed no code, so nothing could have broken them.
