# pr gate feedback #2

Code gate decision 2 for F-028: the rebase to pack **2.10.0** (coordinator agent under DLG-001, 7 Dec 2026). PR review pass 2 found 0 blocking findings. F-050 has merged into the base (a227fd7, pack 2.9.0), so F-028 now takes 2.10.0, as decided at convergence and pr decision 1.

**Merge in progress (started by the coordinator):** `git merge --no-ff --no-commit chore/sdd-factory-setup` in this worktree.
- Generated data files take the base's version as placeholders and are staged. Regenerate them: the answer keys, `generated/*.json`, and `seeds/sys-006.json` and `sys-009.json`.
- **18 files still hold conflict markers. Resolve them and stage each one** (`git add <file>`). Do not commit; the coordinator commits the merge.
  - `apps/web/src/features/shell/components/Shell.tsx`, `apps/web/src/shared/components/AiLabel.tsx`, `apps/web/src/shared/components/InAppLink.tsx`: keep F-050's themed markup and tokens, and add F-028's Ask button, pane and on-demand loading. No colour or size literal (token-use check in fail mode).
  - `data/synthetic/generate-pack.ts`: a union of both item lists and both answer keys, including F-050's design-system items and invented names, and F-028's 14 questions and traps.
  - `docs/architecture/architecture.md`: keep both sections. F-050 is §13. Give F-028 the next free section number, and note the renumber in implementation-notes.
  - `package.json`: a union of both sets of scripts. No dependency change: `package-lock.json` must stay as on the base.
  - `specs/006-access-model/contracts/access-answer-key.schema.json` and the version tests (`all-seeds-pack-version`, `assistant-seed`, `f009-pack`, `framework-*`, `generator-access-pack`, `register-*`): set the version literal to **2.10.0**, and keep both features' other changes.
  - `tests/integration/outlook-*.test.ts`, `tests/security/ring-fencing-surfaces.ts`: a union. `builtBy` includes F-019, F-028 and F-050.

Then:
1. Set the pack to **2.10.0** everywhere the version lives: `pack.json`, the packVersion consts in the F-006 and two F-009 contracts, and `directory-changes.json` `reviewRecordId` `GEN-009-R6`. Run `npm run generate`, `validate` and `reconcile`. `seeds/sys-001.json` and `sys-001-changes.json` must differ from the base **only** in `packVersion` and `generationId` (GEN-016) or `reviewRecordId` (GEN-009-R6). Record both SHA-256 in implementation-notes. If anything else differs, stop with a G01 note.
2. Write no `governance/approvals` file. The coordinator drafts GEN-016 and GEN-009-R6. Until a person records them, tests that start the system fail on "no review record yet". Record that by name as expected; everything else must pass.
3. The bundle budget still holds for the combined first load: F-050's theme plus F-028's header button, under 173,532 bytes gzip. Keep the Ask pane on demand.
4. Run `npm test`, build, lint (token-use 0 findings), type-check, residency, graph scopes and `npm run tokens:contrast`, and record them. T042 is ticked once the version step and the regeneration are done.

Then stop at the pr gate.
