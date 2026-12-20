# pr gate feedback #2

PR gate, round 2: decided by the coordinator under DLG-001, taking the most restrictive option where the draft left a choice. The independent review (pass 2) found no blocking finding. The branch is now merged with the base that holds F-031 and F-042 (merge-step; F-045 renumbered to pack 2.35.0, architecture section 34, review records GEN-037 and GEN-009-R27). Do not merge the base again and do not renumber. Observed: no human-owned file (.gitleaks.toml, governance/decisions, governance/semantics, governance/harness, governance/standards, policy, .specify, AGENTS.md, CLAUDE.md, .github, .claude) differs between F-045's merge base and the branch; those in the pack's diff are base drift.

1. data/synthetic/config/directory-changes.json: set reviewRecordId to GEN-009-R27, the record merge-step wrote. Then run npm run generate. tests/unit/f009-pack.test.ts TS-F009-GEN-02 must pass alone.

2. tests/fixtures/messaging-seed/seeds-before.json: the merge took the base's copy. Re-record it after your last regeneration, and make the F-045 comment in tests/unit/messaging-seed.test.ts name the files F-045 changes and the current review record ids.

3. Earlier features' tests on this base: keep every base check and both set-asides (F-042's and F-045's). Do not reorder pack items: F-045's items follow F-042's wider-backend items, which follow F-031's data quality items (DEC-F031-PACK-01, CR-F042-01). buildPolicyWatch may keep reading only the items before the data quality and wider-backend items, provided its output is unchanged; say so in a comment and in implementation-notes.md.

4. Budgets: the owner's ruling "Raise to measured, both" stands (list 14, decide 32/28/22, link 23, 50 rows 21). Correct the NFR-PERF-10 text in plan.md and nfr-verification-plan.md so it no longer claims that 50 rows cost the same as one row: state the measured 21 against 11 and the 50-row page cap. Record in implementation-notes.md the loosened lost-race check (> 1) and the item-page case opening PACK-ITEM-725000, with the reason for each.

5. tests/integration/store-budgets.test.ts (or wherever the five store-budget cases live): give each case a 30 s timeout with a one-line comment saying why (each case takes 3 to 5 s; it timed out at 5 s beside other files). Do not change any ceiling.

6. T035, T113, T117 and T118 stay unticked; they are a person's steps (Spectral under H4, the secret scan, a --changed run on an idle machine) and a G5 entry condition. Do not attempt them. Do not tick them.

7. Run alone, and record as Observed: store-budgets, record-door-conventions, admin-live-replies, record-store-contract-file, records-mock-description, records-mock-rules, canonical-model, record-store-mapping, f009-pack, generator-access-cases, navigation-catalogue, data-quality-pack, data-quality-earlier-keys, messaging-seed, activity-pack, capture-pack, f022-pack-seed, accountability-pack, relationship-pack, framework-pack-items. Then run build, lint and type check, and record the type check exit code. Do not run the full npm test; the coordinator runs the gate suite.

8. Commit by cause in the format T### [FR-###] summary. Restore test-results/ (git checkout HEAD -- test-results), and commit nothing under it. The G3 and G4 documents the merge and this round change are re-approved by a person at the code gate.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
