# pr gate feedback #4

PR gate, round 2: decided by the coordinator under DLG-001, taking the most restrictive option at each point. Do not merge the base and do not renumber.

1. tests/integration/document-pack.test.ts syn_chk_02 (OI-F032-PLANT-ACCESS): option (b). Restore the earlier PLANT-ACCESS-007 item exactly as the base holds it. If F-032 needs a plant of its own, add a new item with a new id. Do not replace or edit an earlier security plant, and do not re-record the digest. Then syn_chk_02 must pass unchanged.
2. OI-F032-BUDGETS (f022-store-budgets: 9 requests against 6 and 7). Cost is not delegated, so this is the owner's decision. Until the owner rules:
   - do not raise any budget;
   - do not change any contract (the "store action works out the recipients" option is a contract change that needs a change request);
   - cut calls only within the approved plan (batch, or move work out of the request path);
   - record the measured counts as Observed under OI-F032-BUDGETS in implementation-notes.md, and leave the test failing if you cannot meet the budget.
3. data/synthetic/config/directory-changes.json: the merge renumbered the seed review record to GEN-009-R26, but `reviewRecordId` still says "GEN-009-R25". Change it to "GEN-009-R26", run `npm run generate` and commit what it changes. tests/unit/f009-pack.test.ts TS-F009-GEN-02 must pass alone. F-042 fixed the same miss.
4. T138: the data class is general-personal (round 1 ruling; the more protective class). Change any code, test or note that says `business` for F-032's tables to general-personal.
5. The *-offline suites timed out in the cloud run (600 s). Do not re-run them; the coordinator runs the gate suite and re-runs them alone on the laptop.
6. T084 (data-request procedure) and T085 (picture comparison) stay unticked. T084 is the compliance owner's. The coordinator runs the pictures check at the gate. T111 and T121 stay unticked: the coordinator's gate suite runs gitleaks, and the dependency scan is the owner's.
7. Run alone, and record as Observed: document-pack, f009-pack, f022-store-budgets, data-quality-earlier-keys, data-quality-pack, messaging-seed, record-store-contract-file, records-mock-description, records-mock-rules. Then run build, lint and type check.
8. Commit by cause in the format `T### [FR-###] summary`. Restore test-results/ (git checkout HEAD -- test-results) and commit nothing under it.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
