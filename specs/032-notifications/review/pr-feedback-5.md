# pr gate feedback #5

PR gate, round 3: decided by the coordinator under DLG-001, taking the most restrictive option where the draft left a choice. The coordinator merged the base, which now holds F-042, into the branch: F-032 is renumbered to pack 2.34.0, GEN-037, GEN-009-R27 and architecture section 34. Do not merge the base again and do not renumber. Observed: no human-owned file differs between F-032's merge base and the branch.

1. Access plant count (P-ACCESS-PLANTS, SDS 9.6: exactly 20). Keep the baseline at 20.
   - Remove PLANT-ACCESS-F032-001 from the pack's access plants.
   - This withdraws the coordinator's round 2 wording "add a new item with a new id", which broke the approved count.
   - If F-032 needs a notification access check, write it against the existing PLANT-ACCESS-007, read only, or against a fixture held inside the test. Do not add a pack plant and do not raise an F-048 change request.
   - tests/unit/test-plants.test.ts, tests/unit/access-plants.test.ts and document-pack syn_chk_11 must pass unchanged.
2. tests/contract/teams-answer-key.test.ts: give PLANT-ACCESS-007 its key entry exactly as the base held it, so the key covers all 14 SYS-003 records.
3. Store-request budgets (OI-F032-BUDGETS): the product owner ruled on 19 Dec 2026, verbatim, "Raise to measured, both".
   - Measure each failing f022-store-budgets case alone (submitPositionVersion and the 6- and 7-request cases). Set its budget to that count, as the new ceiling.
   - Change it in tests/system/f022-store-budgets.test.ts and in the matching row of specs/022-issues-positions-and-message/nfr-verification-plan.md. Add a comment citing the ruling.
   - Record the measured counts as Observed in implementation-notes.md.
   - The JSON files under test-results/ are run output, not budgets: restore them (git checkout HEAD -- test-results) and correct the note that said none was touched.
4. Data class, a correction of the coordinator's rounds 1 and 2: `KindClass` in packages/access-model/vocabulary.ts is the access model's record kind (business, report, configuration, technical, totals), not the privacy data class.
   - F-032's tables stay `business` there.
   - `general-personal` is the privacy classification. Record it in F-032's data model and privacy notes only.
   - Change no code from `business`. If a round 1 or 2 note said otherwise, correct it.
5. F-031's and F-042's tests after the merge: run alone data-quality-pack, data-quality-earlier-keys, messaging-seed (re-record seeds-before.json after your last regeneration, naming which feature changed each file), f009-pack, activity-pack, capture-pack, f022-pack-seed, role-lens-key-f042-guard and wider-backend-seeds. Fix only F-032's own causes. The rules for set-asides are as before: name your own seeds and keys, and never absorb a changed earlier value.
5a. data/synthetic/config/directory-changes.json: set `reviewRecordId` to the change-records review record that merge-step wrote on this branch. Expect GEN-009-R27; check governance/approvals/009-joiners-movers-and-leavers/. Then run `npm run generate`. f009-pack TS-F009-GEN-02 must pass alone.
5b. Port clash, found by the coordinator's merge: the Teams mock (mocks/teams/server.ts, DEFAULT_TEAMS_MOCK_PORT) and F-042's warehouse mock (mocks/data-warehouse/server.ts) both default to 3455. With the start command's own ports (`npm run start:local`), the start fails. F-042 merged first, so F-032 moves.
   - Use 3458. It is free on the base and on every open feature branch (Observed, 19 Dec).
   - Change it everywhere F-032 names the port: the mock, connectors/teams (index.ts, settings.ts), the contract default in specs/032-notifications/contracts/teams-activity-graph.openapi.yaml, ADR-F032-05, CON-04.md, SANDBOX-HANDOFF.md, the mock's SPEC, the runbook and the release notes.
   - Record it as a change request in implementation-notes.md (CR-F032 next number, "port moved after F-042 took 3455"). These are F-032's own approved files; the owner re-approves them at G5.
   - Show the full local start ready, with every part on its own port: run the local-start test alone (tests/integration/local-start.test.ts).
6. T084 (data-request procedure) stays the compliance owner's. T085: the coordinator runs the pictures check. T111 and T121: the coordinator's gate suite runs gitleaks, and the dependency scan is the owner's. Leave all four unticked. Do not run the *-offline suites, the full npm test or the browser set; the coordinator runs the gate suite.
7. Run build, lint and type check, and record each as Observed. Commit by cause in the format `T### [FR-###] summary`. Nothing goes under test-results/.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
