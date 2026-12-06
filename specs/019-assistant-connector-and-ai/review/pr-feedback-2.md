# pr gate feedback #2

Code gate decision 2 for F-019: the rebase round (coordinator agent under DLG-001, 6 Dec 2026). F-014 (2.6.0) and F-017 (2.7.0) have merged into the base `chore/sdd-factory-setup` (F-017 merge 061b532, replanning closed). F-019 takes pack **2.8.0** (decision 1 item 3; mid-build decision 6).

1. **The merge has been started for you.** Your sandbox may not run `git merge`, so the coordinator ran `git merge --no-ff --no-commit chore/sdd-factory-setup` in this worktree (Observed).
   - The 13 generated data files (under data/synthetic/answer-key, generated and seeds) are set to the base's version as **placeholders**. Step 3 regenerates them. Do not hand-edit them.
   - **Still conflicted, for you to resolve** (11 files): data/synthetic/generate-pack.ts, docs/architecture/architecture.md, mocks/ring-fence-probe/probe.ts, scripts/local-system/served-contracts.ts, scripts/local-system/start-system.ts, scripts/local-system/system-definition.ts, services/bff/src/server.ts, tests/integration/local-start-simulation.test.ts, tests/security/ring-fencing-surfaces.ts, tests/unit/framework-pack-items.test.ts and vitest.offline.config.ts.
   - Keep all three features' intent: F-014's register doors, items and offline suites; F-017's Outlook parts, mocks and suites; and F-019's assistant mock, connector, ask route, plants and suites. In the system definition and start-system, every part and port from all three must be present, with no port clash.
   - Write in implementation-notes.md what each side contributed per file.
   - When no conflict marker is left, `git add` the files. **Do not run `git commit`, `git merge` or `git merge --abort`**: the coordinator commits the merge for you after checking it.
2. Then, in the same round:
   - set `data/synthetic/config/pack.json` to **2.8.0**;
   - raise the packVersion const in specs/006-access-model/contracts/access-answer-key.schema.json and the two F-009 contracts to 2.8.0 (CR-F019-06, accepted under DLG-001 for re-approval at G5);
   - make the version tests assert the literal "2.8.0";
   - tick T012 with that recorded.
3. Run `npm run generate` and `npm run validate`.
   - Record the sha256 of sys-001.json (GEN-014) and sys-001-changes.json (GEN-009-R4). They must differ from the base only in their version and generation fields. If anything else changed, stop.
   - Record the sys-009 assistant seed counts, and check that the sys-002 (65) and sys-021 (80) Outlook seeds still hold their counts.
   - **Do not write any governance/approvals file.** The product owner records GEN-014 and GEN-009-R4. Name each test that fails only because those reviews are missing.
4. Run the build, lint, type-check, npm test and the offline suite where you can. If a command is refused, say which.
5. If a git command is refused, stop and list exactly what is staged and what is not.

Then stop at the pr gate.
