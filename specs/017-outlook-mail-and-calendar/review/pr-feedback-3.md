# pr gate feedback #3

Code gate decision 3 for F-017: the rebase round (coordinator agent under DLG-001, 6 Dec 2026). This carries out decision 1 item 3. F-014 has merged into the base `chore/sdd-factory-setup` (merge 9362072, replanning 50ae1a1) with pack 2.6.0.

1. Merge the base into `sdd/F-017` (`git merge chore/sdd-factory-setup`). The coordinator's trial merge (Observed, then aborted) gives 10 conflicts:
   - **Generated files:** data/synthetic/answer-key/answer-key.json, answer-key/writing-audit.json, generated/canonical-hashes.json, generated/pack.json, generated/seeded-hub-users.json, seeds/sys-002.json and seeds/sys-021.json. Do not hand-merge these. Resolve them by regenerating (step 3).
   - **Code and docs:** `data/synthetic/generate-pack.ts`, `docs/architecture/architecture.md` and `tests/unit/all-seeds-pack-version.test.ts`. Resolve them by keeping both features' intent: F-014's register and internal-people generation and F-017's Outlook mail and calendar forms. Write in implementation-notes.md what each side contributed.
2. Set `data/synthetic/config/pack.json` to **2.7.0**. Raise the packVersion const in specs/006-access-model/contracts/access-answer-key.schema.json and the two F-009 contracts to 2.7.0 (CR-F017-05, accepted under DLG-001 for re-approval at G5). The version tests assert the literal "2.7.0".
3. Run `npm run generate`, then `npm run validate`, and commit the regenerated files.
   - Record in implementation-notes.md the new sha256 of `data/synthetic/seeds/sys-001.json` (new generation GEN-013) and of `data/synthetic/seeds/sys-001-changes.json` (new change-record generation GEN-009-R3, if it changed).
   - Confirm with a diff that the only changes in sys-001 and sys-001-changes, against the base, are the version fields. If any other field changed, stop.
   - **Do not write** `governance/approvals/004-sign-in-with-entra/directory-review-GEN-013.yaml` or a GEN-009-R3 review: they are human-owned. The product owner records them. Until then, name each test that fails only because those reviews are missing.
4. Check that the regenerated sys-002 and sys-021 keep their data-model §8 counts (65 and 80 records, as at the last code gate) and that every F-014 seed item is unchanged apart from the version. Record the counts (Observed).
5. Run the build, lint, type-check, `npm test`, the offline suite and the graph-scopes and residency checks (with /usr/bin/python3 first on PATH). Record each result. Every test must pass, apart from those named in step 3.

Then stop at the pr gate.
