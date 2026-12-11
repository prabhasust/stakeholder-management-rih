# pr gate feedback #1

G5 (code) returned for F-037 Public feeds and consultation by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-037), 11 Dec 2026. 76 of 78 built; pr review pass 1 blocking 3. Build in this revise round:
1. T077 (HIGH): make both T-RATE-01 cases in tests/unit/public-sources-limits.test.ts pass when the file runs alone, by fixing the limiter or the test clock, never by loosening the counts (FR-012, NFR-INT-03). Show three runs alone passing.
2. CR-F037-07 (decided at G6, not yet applied): add the item kinds directory-change, policy-item, consultation and submission to the kind enum, and the two new service personas to permittedViewers, in specs/048-local-data-pack-at/contracts/local-pack.schema.json; nothing else in that file. Then tests/contract/local-pack.test.ts must pass. Note: the base has since raised maxItems in the same file to 10000 (CR-F024-07); your change sits beside it at the base merge.
3. T078: restore test-results/register-duplicate-timing.json to the committed version.
4. Worth fixing: show the local-start-simulation cases this feature changed passing at their default limits alone; if they need a longer limit, record it for a person instead of raising it. Confirm in implementation-notes that the edits to local-start-simulation.test.ts and public-feeds-engine.test.ts keep every earlier assertion.
5. Not for this round: the full npm test, the secret scan and traceability run on the laptop at the code gate, after the base merge (the base now has F-024 at pack 2.19.0; F-037 will take the next pack there). Do not raise the pack in this round.
Test first, one task per commit.
