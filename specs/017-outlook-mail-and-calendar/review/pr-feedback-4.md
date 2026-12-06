# pr gate feedback #4

Code gate decision 4 for F-017 (coordinator agent under DLG-001, 6 Dec 2026). This replaces step 1 of decision 3, because the builder's sandbox may not run `git merge`.

The coordinator has started the merge in this worktree (Observed): `git merge --no-ff --no-commit chore/sdd-factory-setup` (base 50ae1a1, with F-014).
- The 7 generated files (the answer key, writing audit, canonical hashes, generated pack, seeded hub users, sys-002 and sys-021) are resolved to the base's version as **placeholders only**. Step 3 regenerates them. Do not hand-edit them.
- **Still conflicted, for you to resolve:** `data/synthetic/generate-pack.ts`, `docs/architecture/architecture.md` and `tests/unit/all-seeds-pack-version.test.ts`. Keep both features' intent (F-014's register and internal-people generation, and F-017's Outlook forms). The version test asserts the literal "2.7.0".
- When they are resolved, `git add` them and finish the merge with `git commit` (message: "Merge base (F-014) into F-017 for the 2.7.0 rebase"). Do not run `git merge` again and do not abort the merge.

Then do steps 2 to 5 of decision 3 exactly as written: pack 2.7.0 and the CR-F017-05 pins; `npm run generate` and `npm run validate`; the sys-001 (GEN-013) and change-record hashes, with a version-only diff check (if anything else changed, stop); the sys-002 and sys-021 counts; and every check. Then stop at the pr gate.
