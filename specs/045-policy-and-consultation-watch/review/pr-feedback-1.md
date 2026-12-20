# pr gate feedback #1

PR gate, round 1: decided by the coordinator under DLG-001. The branch is merged with the base that holds F-031 (merge a9b9b816d). F-045 is renumbered to pack 2.35.0, GEN-036, GEN-009-R26, architecture section 33 and record-store rules RS-47 to RS-52. It takes record-store contract 1.9.0. Do not merge the base again and do not renumber. Observed: no human-owned file differs between F-045's merge base and the branch; the files the pack listed are base drift.

1. Store-request budgets (NFR-PERF-10, FR-006; OI-F045-BUDGETS): the product owner ruled on 19 Dec 2026, verbatim, "Raise to measured, both".
   - Measure each of the five store-budgets cases alone, and set its budget to that count, as the new ceiling. Change it in the test and in the plan's budget row. Add a comment citing the ruling.
   - Any later rise must fail. Record the measured counts as Observed in implementation-notes.md.
   - Make the G5 and G6 packs agree on the numbers.
2. T115 (policy-watch-bff.openapi.yaml sc_010): option (a), as ruled at convergence (CR-F045-13). Inline the shared fields with additionalProperties: false. Do not change F-013's checker.
3. T116 (admin-live-replies fr_009): option (b), as ruled. Change F-045's own setting definitions to fit F-034's SettingLimits.allowed. Do not change F-034's contract.
4. Record-store contract: the merge made it 1.9.0 (F-031 holds 1.8.0). Update the tests that pin the version, record-store-contract-file and records-mock-description, to 1.9.0, adding a history comment for F-045. Also add a 1.9.0 line for F-045 to connectors/record-store/SPEC.md and mocks/record-store/SPEC.md.
5. F-031's own tests now fail on later features (the same rulings as F-030, F-032, F-039 and F-042):
   - data-quality-pack syn_seed_03: compare with PACK_VERSION, not "2.32.0".
   - data-quality-earlier-keys: keep base commit 7ceccb8984 and every check. Set aside only F-045's own seeds (sys-013, sys-023 and any other) in a named set F045_SEEDS, and its new keys not at that commit in F045_KEYS. In the ruling B test, remove F-045's own ids as well.
   - messaging-seed t_seed_07: re-record seeds-before.json after your last regeneration, naming which feature changed each file.
6. data/synthetic/config/directory-changes.json: change `reviewRecordId` from "GEN-009-R25" to "GEN-009-R26". Then run `npm run generate`. f009-pack TS-F009-GEN-02 must pass alone.
7. Checks for a person: the Spectral run (DEC-F045-16, H4) is the owner's; record it as not run, with the command. gitleaks: "not run: coordinator gate suite". Record type check as Observed only with its exit code.
8. Run alone, and record as Observed: store-budgets, record-door-conventions, admin-live-replies, record-store-contract-file, records-mock-description, records-mock-rules, canonical-model, record-store-mapping, f009-pack, data-quality-pack, data-quality-earlier-keys, messaging-seed, generator-access-cases and navigation-catalogue. Then run build, lint and type check. Do not run the full npm test.
9. Commit by cause in the format `T### [FR-###] summary`. Nothing goes under test-results/.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
