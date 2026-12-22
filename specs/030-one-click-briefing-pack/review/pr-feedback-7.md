# pr gate feedback #7

F-030 pr gate, round 7: rejected by claude-coordinator under DLG-001 (the most restrictive option at every crossroads). Independent review pass 7: 1 blocking finding. The coordinator adopts the feedback below and adds the order of fixes for item 1.

ORDER OF FIXES FOR ITEM 1 (c1, c4, c5). Stop at the first one that works:
(a) Sort: check the LIST-commitments sort rule. If a field sorts before the due date (status, title or similar), set that field on c1, c4 and c5 so they sort behind every earlier row. They stay overdue.
(b) Who sees them: give c1, c4 and c5 an owner or a ring-fence scope that the four users of list key lists[1] cannot see, while the briefing requester for FS-COM-03 and Story 1 step 5 still can. Take the expected counts from the answer key (P10).
(c) Due date: only if (a) and (b) both fail, and only for whichever of c1, c4 and c5 the FS-COM-03 count does not need. Move its due date to after T, and say in the notes which story step loses an overdue item.
If none of (a) to (c) works, write in implementation-notes.md exactly why each failed, with the list key, the four users and the sort rule, and stop. The coordinator then rules: the guard is never widened.

Fix the one blocking finding, then tidy the pack. Work file by file:

1. `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts:105` fails (35 pass, 1 fail) against `data/synthetic/answer-key/framework-answer-key.json`.
   - `/lists[1]/users[0..3]/visible[...]/page` changes for earlier rows (20 shown, for rows 22-25, 47-50, 72-75, 97-100).
   - Cause: the F-030 overdue commitments `c1`, `c4` and `c5` still sort among earlier commitments and push earlier rows to the next page. You moved `c2`, `c3` and `c6` only.
   - Ruling 2 of `review/pr-feedback-6.md` (DEC-F031-PACK-01) already decides this. No earlier row may move.
   - Change the synthetic commitment data (owner, scope or due date; the files are in the F-030 fixtures and generator) so `c1`, `c4` and `c5` sort behind every earlier row in each list key.
   - Check the `LIST-commitments` sort rule first. If the sort uses a field before the due date, such as status or title, use that field.
   - Keep `c1`, `c4` and `c5` overdue for FS-COM-03 and Story 1 step 5.
   - Do not widen the guard and do not allow a `page` change.
   - If no data change can satisfy both, stop and write the options in `implementation-notes.md`. Do not rule on it yourself.
2. Run `git checkout HEAD -- test-results/` so `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` are no longer modified.
3. In `governance/packs/F-030/G5-pack.md`, remove the stale round 5 block (lines 35-74) or label it history. Make line 25 match line 8 (residency and graph-scopes). Keep one A6 `STATUS`, `CHECKS` and `NEXT HUMAN ACTION`. Show `scan` as `not run`.
4. Replace the nine-sweep sentence in the pack with a table: command, result and time per sweep.
5. Re-run the verification until its exit code is 0. Report any check that did not run as `not run`.


Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
