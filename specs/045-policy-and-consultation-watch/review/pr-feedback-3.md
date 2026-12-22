# pr gate feedback #3

F-045 pr gate, round 3: sent back by the coordinator under DLG-001. F-045 was merged with the base that now holds F-039 (merge c0befa1776; pack 2.37.0, section 35, seed records GEN-038 and GEN-009-R28; fixture re-record 612e419f2a). The gate suite F-045-20261220T001034-1c08 was compared by case with F-039's suite, and every new failing file was run alone on F-045 and on a clean checkout of the base b968ca88f3 (Observed, 20 Dec 00:45-01:36 UTC). Eight files fail alone on F-045 and pass alone on the base, so F-045 must fix them. F-045 merged after F-039, so F-045 adapts; change no F-039 behaviour.

Ruling 1: tests/security/foundation-scan.test.ts, "contains no secret assignment or real-looking business record".
- Cause: tests/integration/policy-watch/mode.test.ts lines 10-11 assign the string "MOCK-TOKEN-NOT-USED" to policyWatchToken and credential.
- Fix: put the value in one constant with a plain name (for example const NOT_USED = "test-only") and use that constant in both places, so no string literal sits next to a secret-like name. Keep the test meaning.

Ruling 2: tests/contract/f039-seed-routing.test.ts, t_seed_07 "leaves the other 22 seed files ... as they were".
- Cause: F-039's fixture of the other seeds does not know F-045's seed changes (sys-001, sys-001-changes, sys-006, sys-008, sys-013, sys-023).
- Fix: as earlier features did for each other, set F-045's changed seeds aside in this test with a named set and a comment naming F-045, or re-record only those fingerprints after the last npm run generate. Do not loosen the check for any other seed.

Ruling 3: tests/unit/f009-pack.test.ts, TS-F009-GEN-02 FR-023 "two builds give byte-identical change records and answer key, equal to the committed" and "each committed file is byte for byte what the generator builds" (every-change-kind.yaml).
- Cause, to confirm: the committed F-009 change records and scenario files were not rebuilt after the merge wrote GEN-038 and GEN-009-R28.
- Fix: rebuild them with the generator (npm run generate, or the F-009 scenario build), commit only what it writes, and check the diff changes only the generation and review ids.

Ruling 4: tests/system/role-lens-answer-key.test.ts and tests/system/role-lens-lists.test.ts, RL-ROLES-ON-TYPES network-cleared LS-06: the list shows 34 records where the key says 31.
- Cause, to find: three records added by F-039 or F-045 now reach the network-cleared user list LS-06 with a role filter, and the role lens answer key does not include them. Find the three ids.
- Fix: if the user may see them under the access rules, extend the role lens answer key by script (the generator), never by hand; if the user may not see them, the door is wrong and that is a blocking access fault: stop and report it. Say which in implementation-notes.md.

Ruling 5: tests/system/export-lists.test.ts, fr_030 and fs_acc_03: the stakeholders export holds 39 rows where the key says 38, and the reply has fields the key does not expect.
- Fix: as ruling 4: find the extra row, decide from the access rules whether it belongs, and extend the export expectations by script; report an access fault if it should not be there.

Ruling 6: tests/security/admin-usage-marks.test.ts, T-AUSE-09 fr_022 "no door returns a mark": the settings reply contains the user id 0e5a1000-0000-5000-8000-3857451c9da2, which is also a usage mark user id.
- Cause, to find: F-045's policyWatch settings rows (written in sys-006) carry a hub user id that the settings door now returns.
- Fix: the settings door must not return a user id that a usage mark holds (fr_022). Either F-045's settings rows must not carry a user id, or the door must leave it out. This is a data-handling rule: take the stricter option (leave the user id out of the reply) and record it in implementation-notes.md.

Ruling 7: tests/performance/bundle-size.test.ts: first-load JavaScript is 184,716 bytes gzip on F-045 against the budget of 180,000; the clean base passes (Observed after npm run build on both).
- Fix: load F-045's screens lazily (route-level import), as earlier features did for Home cards. Do not raise the budget; a budget change is not delegated.

Not yours: tests/system/commitment-timeline-kind.test.ts fails alone on the base as well (base failure). The offline wrapper files, the ring-fence probes and the other new suite failures pass alone on F-045 (Observed).

Evidence to give at the end:
- Each of the eight files above run alone, passing (Observed), plus messaging-seed, f022-pack-seed, framework-pack-items, role-lens-pack and data-quality-earlier-keys run alone.
- npm run build and bundle-size passing.
- lint and type-check passing.
- Do not run the full npm test; the coordinator runs the gate suite after your return.
- Restore test-results/ with git checkout HEAD -- test-results as the last step.
- tasks.md changes only to tick boxes; record each fix in implementation-notes.md.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
