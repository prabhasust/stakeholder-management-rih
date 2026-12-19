# pr gate feedback #7

F-031 pr gate, round 7: rejected by claude-coordinator under DLG-001 (the most restrictive option at every crossroads). THIS FEEDBACK IS THE WRITTEN DECISION THAT RESTARTS THE BUILD (G10). You ticked no task in rounds 3, 5, 6, 7 and 9 because the remaining steps needed a person. The coordinator has now done those steps on the laptop. Close out with these rulings and do not stop on the items below again.

DONE ON THE LAPTOP (18 Dec 2026, sdd/F-031):
- 6bee00314b: the tracked scratch folders .f031-tmp/ and scratch-f031/ were removed. test-results/ has no change against the base (Observed). Keep it that way: commit nothing under test-results/, .f031-tmp/ or scratch-f031/.
- 997bad6247 and 2dd5605db4: the base was merged with sdd-cloud merge-step.
  - The pack is 2.32.0 (F-022 holds 2.31.0 on the base).
  - The architecture section is 32.
  - F-031's record-store rules are RS-45 and RS-46 (F-022 holds RS-38 to RS-44).
  - The 85 generated data files were regenerated as one set from the merged code.
- 8efc66d8d6: F-031's record-store contract change is now 1.8.0, because F-022 holds 1.7.0. One merged filter in accountability-pack.test.ts was fixed.
- The human-owned files in the "changes since base" list (.claude/settings.json, the constitution, AGENTS.md, .gitleaks.toml) have no diff against the merge base. That was base drift and is settled.
- Observed after the merge: type check shows 1 error (tests/system/record-cursor.test.ts:89, the known base error). The 14 merged test files run alone: 421 of 421 pass.

RULINGS:
1. T142: the pack bump and seed regeneration were done by the merge. Tick T142 citing 997bad6247 and 2dd5605db4. The directory change seed's review (GEN-009-R25) is the product owner's, recorded on the laptop after this round. Note it in the G5 pack as pending the owner, and do not write it yourself.
2. T143: confirm the regenerated set is consistent. Run `npm run generate` (it must leave no diff), then `npm run validate` and `npm run reconcile`, and record the results. Then tick T143 with Observed results.
3. CR-F031-02 and every plan document that says record-store contract 1.7.0: change it to 1.8.0. List those files in the G5 pack for re-approval.
4. T137:
   - Run `npm run generate:api-types`. Every *-types.ts other than features/data-quality/data-quality-types.ts that then differs from the base must be restored to the base's version, and you record which files.
   - tsconfig.json "jsx": "react-jsx": revert it unless an F-031 file needs it. If one does, name the file and the reason in implementation-notes.md.
5. tests/unit/framework-pack-items.test.ts: use the base's 30 s limit, not 60 s. No time limit is raised (WVR-PERF-01). If the test does not pass alone within 30 s, make F-031's data step cheaper. Do not weaken the test.
6. T138 and T002: do not run the full `npm test`. The coordinator runs the gate suite at the next pr gate. Leave both open with that reason.
7. The 16 tasks BLOCKED by DEC-F031-01 (T086, T088, T089, T092 to T102, T132, T133) stay open and are not built. List them in the G5 pack under OI-F031-DEC01, with FR-016, FR-020, FR-022, SC-008 and SC-009 shown as not met.
8. DEC-F031-PACK-01 is recorded in governance/decisions/DECISIONS.md (18 Dec 2026). Cite it there; it no longer lives only in the feedback. The guard keeps only what ruling B allows: F-031's ids added and the counts that follow from them. Remove any other exception.
9. Fail-first for T007, T008, T043 to T047, T061 and T139: cite the failing run where the history or the notes show one. Where none exists, say so plainly in the G5 pack. Never re-create a failing run after the fact.
10. Security review at merge: list register-facts.ts `datesOnly`, the CR-F031-03 diff and the 500-row export alert in the G5 pack for the security lead. Confirm in the pack that thresholds, access filtering and sensitivity rules are unchanged (DEC-F031-PACK-01).
11. T136 (CR-F031-07, F-034's owner) and T139 (F-015's owner) stay open for those owners; say so in the pack.
12. Commit one task per commit (`T### [FR-###] summary`). Open the G5 pack with the A6 status block, with each check Observed or `not run`.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
