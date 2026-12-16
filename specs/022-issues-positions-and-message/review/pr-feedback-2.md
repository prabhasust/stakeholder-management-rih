# pr gate feedback #2

G5 (code) returned for F-022 Issues, positions and message library by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-022), 16 Dec 2026. 78 of 86 tasks ticked (91 percent), but the full test run is red, no started-system, browser, probe or picture test has run, and six tasks are open, so the code gate cannot pass. Decision recorded with --no-run: the next round starts only after the owner's items below, because without the GEN-034 record another round cannot test anything.

Rulings (coordinator, within DLG-001):
1. Store-request budgets (pack section 4 item 4): no budget is raised and no door's reply shape changes (that would be a public API change). Cut store calls inside each door (batch reads, read each record once per request) as DEC-F033 did for NFR-PERF-10. A door that still cannot meet its budget without an API change keeps its test red and is listed for the tech lead at G5.
2. approver_not_eligible reading level (item 6): the message must meet grade 8. Change the words in contracts/issues-positions-ui.md UI-05 and in library-messages.ts together, wording only, recorded as CR-F022-RL (approved by the coordinator): for example "That person can't approve this position. Choose another approver and submit again." Keep whatever wording scores 8 or below; remove the grade 9 allowance from the test.
3. local-pack schema (section 3): CR-F022-LP approved by the coordinator: add `issue-interaction` to the `kind` enum of specs/048-local-data-pack-at/contracts/local-pack.schema.json, additive only, with a line in F-022 implementation-notes naming the CR. tests/contract/local-pack.test.ts must then pass.
4. Every door answering 503 outside simulated mode (item 5): accepted as built (fails closed); note it in sandbox-handoff.md.
5. Access-log entries (item 7): accepted as built; no new RefusalReason.
6. The three G02 conflicts ML-202 and ML-203 (items 1 to 3) are access rules, which are not delegated. Interim, the most restrictive: the code follows the approved rights and contract (403 in all three cases). The three answer-key entries and their tests stay as written and red until the owner decides. Do not change the key or the rights.
7. RS-20 to RS-26 numbering (item 8, DEC-F022-10) and T003 stay held for the owner.

Owner items before the next round: (a) uv run tools/sdd.py seed-record F-022 for GEN-034; (b) the three G02 conflicts above. Then the coordinator sends this feedback again (sdd-cloud run) so the builder applies rulings 1 to 3, runs the started-system, e2e, a11y and picture suites, and finishes T045, T055, T066, T068 and T085.
