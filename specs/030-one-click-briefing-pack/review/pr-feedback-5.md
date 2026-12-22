# pr gate feedback #5

F-030 pr gate, round 5: rejected by the coordinator under DLG-001 (most restrictive option at every crossroads). Independent review pass 5 has 4 blocking findings. Each is settled below, by a recorded product owner decision or by the restrictive choice, so you can fix all of them in this round.

THE BASE IS MERGED (laptop, 18 Dec 2026, commit 11a982472c, sdd-cloud merge-step).
- The pack is now 2.32.0, because F-022 holds 2.31.0 on the base. The driver wrote the seed review records GEN-035 and GEN-009-R25.
- The coordinator resolved 19 conflicts. Almost all were "both features appended", resolved as the base's entries plus F-030's:
  - door-registry.ts, access-model/index.ts, list-routes.ts, server.ts, problem.ts, ring-fencing-surfaces.ts;
  - the navigation, outcome-unknown, capture, activity, accountability, relationship, document and framework pack tests;
  - implementation-notes.md.
- Re-check these three:
  - (a) `tests/fixtures/messaging-seed/seeds-before.json` keeps the base's hashes for now. Recompute them for the 2.32.0 seeds.
  - (b) `tests/unit/framework-pack-items.test.ts`: F-030's items now come after F-022's. The test sets them aside with a filter (`isBriefingItem`) instead of relying on their position. Confirm it passes.
  - (c) The activity and relationship pack tests drop both F-022's and F-030's rows. Confirm they pass.
- The root type check shows one error (`tests/system/record-cursor.test.ts:89`). It is on the base too (Observed), so it is not yours, and the merge adds none.

RULING 1 (blocking 4, `local-pack.test.ts`): the product owner decided OI-F030-LOCAL-PACK in chat on 18 Dec 2026, verbatim: "Yes, calendar only". It is recorded as DEC-F030-LOCAL-PACK (`governance/decisions/DECISIONS.md`, commit a66f632a4e). CR-F048-CAL is accepted:
- F-048's Local pack schema (`contracts/local-pack.schema.json`) allows a positive dateOffsetDays for calendar events only, so F-030's upcoming meetings (BRF-CAL-01 to -04, 3 to 5 days after T) are valid.
- Every other item kind keeps the rule that no date is after T.
- `tests/contract/local-pack.test.ts` gains a case proving that a non-calendar item with a future offset is still refused.
Make the schema change under CR-F048-CAL, and list it in the G5 pack for F-048's owner to accept at merge.

RULING 2 (blocking 3, the earlier-keys guard): the product owner's DEC-F031-PACK-01 applies to F-030, verbatim: "No earlier record is removed, edited or reordered relative to the other earlier records, and no earlier record in the pack is changed. ... The same rule applies to F-030's new records." So:
- Remove the `pageIsFull` truncation allowance. An earlier row may never drop off a list, capped or not. If an F-030 record would push an earlier row out of a capped list, change the F-030 record (its due date, rating, scope or owner), never the guard.
- A number may change only in a named count field. A `sha256` may change only in a named seed-hash field. Anything else that differs fails.
- `BRIEFING_ID` matches only an element that is an F-030 record id, either the whole value or the element's own `id`. It must not match an id merely mentioned inside other text.
- Add the three self-tests the review lists: a dropped earlier row, a changed earlier value and an added non-F-030 element must each fail the guard.

RULING 3 (blocking 2, earlier tests timing out): no time limit is raised (the most restrictive option; the product owner's standing rule WVR-PERF-01 also defers long speed runs).
- Make F-030's data build cheap enough that earlier tests (`framework-answer-key` fr_040 and fr_041 at 5 s, `risk-ring-fence` fs_acc_03) pass inside their existing limits when run alone.
- Reduce F-030's volume or build it lazily. Weaken no test, and change no earlier test's limit.
- Re-count the FR-030 volume figures afterwards and state them in the notes.

RULING 4 (blocking 1, the nine security sweeps): run each of the nine sweeps alone, one file per run, on the merged branch with F-030's records present. Record each command, its result and its time in the G5 pack. All nine must pass. A sweep that does not finish inside its limit when run alone is a volume problem, so fix it under Ruling 3. Do not run the full `npm test`; the coordinator runs the gate suite at the next pr gate.

Worth fixing (fix all of these):
1. Run `git checkout HEAD -- test-results/` before committing, and correct the note that says there is no change.
2. The shaping of F-030's volume data so that earlier rows keep their place (far due dates, 1x1 risks, owner links) is accepted. It is how F-030 meets DEC-F031-PACK-01. State it plainly in the data notes and in the FR-030 volume figures.
3. Open the G5 pack with the A6 status block, with each check Observed or `not run`.
4. Re-run `uv run --with pyyaml python governance/scripts/check_residency.py` and record the result. Re-check the web bundle with `npm run bundle-size` and record the margin.
5. Tick the 3 remaining tasks with evidence, or say why each stays open. Fix the stray comma in `tasks.md` T040.

Carried, not blocking: the `not-a-list` markers on generateBriefing and exportBriefing, OI-F030-AI-WORDS and the DEC-F030-19 caps stay open for the product owner. Shared files changed for other owners are accepted at merge.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
