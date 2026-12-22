# pr gate feedback #6

F-030 pr gate, round 6: rejected by the coordinator under DLG-001 (the most restrictive option at every crossroads). Independent review pass 6 has 3 blocking findings. Each is decided below, so nothing is left for you to stop on. THIS FEEDBACK IS THE WRITTEN DECISION THAT RESTARTS THE BUILD (G10): you stopped in rounds 4 to 7 on open items that are now settled. Do not raise them again; build to these rulings.

RULING 1 (blocking 1, OI-F030-SWEEP-VOLUME; decided as DEC-F030-COORD-SWEEP): option (b), volume rows only for the volume runs.
- F-030's volume rows (400 interactions, 200 commitments, 200 risks, 800 links) are no longer part of the shared pack that every earlier sweep reads. Load them only for the FR-030 volume runs (the briefing volume test and the T-SEAL-03 run), through the generator or a test loader that the volume test calls. Keep T-SEAL-03's volume unchanged; do not cut it (option a refused).
- F-030's normal records (the briefing items and BRF-CAL-01 to -04 meetings) stay in the shared pack, so all nine sweeps still cover F-030's records through every earlier door.
- The volume test must itself prove the ring-fence over every volume row: for each requester in the answer key, the briefing shows only rows in that requester's scope and sensitivity, with expected counts taken from answer-key entries (P10), and it fails on a count of 0.
- No time limit is raised, for any sweep or test.
- Then run each of the nine sweeps alone, one file per run, on the branch. All nine must pass. Record each command, its result and its time in the G5 pack itself (not only in the notes).
- List the plan documents this changes (plan.md volume section, test-strategy.md, data notes) in the G5 pack for re-approval.

RULING 2 (blocking 2, OI-F030-PAGE-FIELD): option (b). The owner rule DEC-F031-PACK-01 is not widened.
- Remove the `withoutPage` / `FRAMEWORK_PAGE_SIZE` allowance from `earlier-keys-only-gain-briefing-ids.test.ts`. An earlier row's `page` may not change.
- Change F-030's overdue commitments (owner, scope or due date) so they no longer sort ahead of any earlier row in an earlier list key. You choose which; no earlier row may move.
- Keep the self-test at lines 151-160 and add a case proving that a changed `page` together with a changed `id` fails.

RULING 3 (blocking 3, counts and totals): option (b).
- Put the risk key's `counts` and `total` back into the comparisons in `relationship-pack.test.ts` and `activity-pack.test.ts`. Expect each total as the earlier total plus a fixed, named constant for F-030's risks (for example `F030_RISKS_IN_KEY`), computed from the answer key. DEC-F031-PACK-01 allows a number to change only in a named count field; this is that field.
- Revert your edit to `tests/system/record-cursor.test.ts:86`. Its type error (line 89) is on the base and is not yours.

Worth fixing (fix all of these):
1. Run `git checkout HEAD -- test-results/` and commit nothing under `test-results/`. The call-budget move (person 8 to 10, organisation 14 to 11) is not accepted. Correct the "no change in git status" note.
2. State the volume-shaping choices (far due dates, 1x1 risks, "Zone" titles, owner links, retail-facing volume risks) in the data notes file, as well as in the implementation notes.
3. Re-count the FR-030 volume figures from the generated output and `config/briefing-plan.json`, and state them with the command used.
4. Run `uv run --with pyyaml python governance/scripts/check_residency.py` and `check_graph_scopes.py`, and record the results. The bundle check is the test `tests/performance/bundle-size.test.ts`: run that file alone and record the margin.
5. The A6 status block shows type check as ✘ with the reason "record-cursor.test.ts:89, on the base", not ✔.
6. T001, T036 and T040 may stay unticked with a reason; the coordinator's gate suite at the next pr gate closes them. Do not run the full `npm test`.

Carried, not blocking: the `not-a-list` markers, OI-F030-AI-WORDS and the DEC-F030-19 caps stay open for the product owner. Shared files changed for other owners are accepted at merge.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
