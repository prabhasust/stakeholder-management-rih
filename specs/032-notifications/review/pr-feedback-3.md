# pr gate feedback #3

PR gate: sent back by the coordinator under DLG-001. The branch is merged with the base that now holds F-031 (merge 794d2c8b6ef; F-032 renumbered to pack 2.34.0, GEN-036, GEN-009-R26, architecture section 33). Do not renumber again and do not merge the base again.

Observed, run alone on sdd/F-032 after the merge: 6 cases fail in four files. Fix these, and change nothing else in the files that came with F-031 or F-022.

1. tests/integration/data-quality-pack.test.ts syn_seed_03: it pins "2.32.0" for PACK_VERSION and pack.json. Compare with PACK_VERSION from tests/helpers/pack-version.ts instead, and keep a comment that F-031 took 2.32.0 and F-032 2.33.0.
2. tests/integration/data-quality-earlier-keys.test.ts (fr_025: sys-003.json differs; fr_026 and fr_026 DEC-F031-PACK-01 ruling B: teams-answer-key.json is not at the base commit). It compares with base commit 7ceccb8984 (pack 2.31.0). Keep that commit and keep every check. Set aside only F-032's own changes, each named in a comment citing F-032:
   - (a) the seed files F-032 changes (sys-003.json and any other) in a named set F032_SEEDS;
   - (b) answer keys not at the base commit (teams-answer-key.json and any other F-032 key) in a named list F032_KEYS, not by catching the git error;
   - (c) in the ruling B test, remove F-032's own ids as well as F-031's.
   The only allowed differences stay counts that grew and lists that gained entries. If an earlier entry is removed or shortened, that is a behaviour fix in the generator, not a test change. F-030 and F-042 get the same rulings for their own files.
3. tests/unit/messaging-seed.test.ts t_seed_07 (and tests/fixtures/messaging-seed/seeds-before.json): re-record the fingerprints from the regenerated seeds only for the files the merge changed. Say in the comment which feature changed each.
4. tests/system/f022-store-budgets.test.ts nfr_001: submitPositionVersion makes 9 store requests against its budget of 6. The base passes this file, so F-032 adds them. Find which F-032 writes run inside that door (notification or reminder writes, most likely). Keep F-022's budget: batch F-032's writes into the door's existing change set, or move them out of the request path as the plan allows. Do not raise the budget. If neither is possible within the approved plan, leave the test failing and record the measured count and the reason in implementation-notes.md as OI-F032-BUDGETS for the owner.
5. Record-store contract version: the base's 1.8.0 is F-031's additive change. F-032's additive change (srih_notifications, srih_notificationchoices, RS-47 to RS-51) takes 1.9.0. Update the OpenAPI version and its history text, the mock description, the connector, and the tests that pin the version (record-store-contract-file, records-mock-description, and any other) to 1.9.0, so a 1.8.0 already on the base keeps its meaning.
6. T016/T134 textCheck on F-034's SettingDefinition is a public-interface change. Write an ADR as a Proposal (status Proposed) in the folder the other ADRs use, citing T016/T134 and CR-F032 if one exists. Change no approved file. The owner accepts or rejects it at G5.
7. T107 PLANT-ACCESS-007: do not weaken the test. Assert what the plant requires, that the person may not open the record. If the seed does not allow that assertion, record it in implementation-notes.md as an open item and keep the "not told" assertion as well.
8. T084 (DSAR find, correct and export procedure) stays an open item for the compliance owner. Do not invent the procedure.
9. T111/T121: do not run gitleaks yourself; the coordinator's gate suite runs it and the coordinator records the result. Run the dependency scan if your tools allow it, and record the result in implementation-notes.md. If they do not, record that it was not run. Leave T111 and T121 unticked unless all their checks ran.
10. Restore the tracked test-results/ files (git checkout -- test-results) and commit nothing under test-results/.

T022: general-personal stands; it is the more protective class.

Then run, one at a time and alone: these four files, plus f022-pack-seed, capture-pack, framework-pack-items, record-store-mapping, canonical-model, records-mock-description, records-mock-rules and record-store-contract-file. Do not run the full npm test; the coordinator runs the gate suite and the pictures check.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
