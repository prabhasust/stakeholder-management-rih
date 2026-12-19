# Stop note (G01) — F-042 implement: G3 stale on two contracts; T019 and T038 still open

**Needs input.** Feature F-042, stage implement, branch `sdd/F-042`. Last safe state: HEAD `5cee4ae7`. The working tree is uncommitted and carries the earlier rounds' work. I made no edits in this run.

## What blocks it (Observed)
1. `check_gate.py --feature 042 --gate G4` fails: G3 STALE for `contracts/data-warehouse.openapi.yaml` and `contracts/reporting-tool.openapi.yaml`.
   - `git diff` shows contract changes made by an earlier round: `interactionType` enum became a pattern, the commitment `status` gained an enum (open, in-progress, done, cancelled), and `escalatedOn` became nullable.
   - No approved task tells the implementer to change them. T002 and the CR table cover the server port only. AGENTS.md carries on only for plan documents a task told the implementer to update, so this is a stale approval I may not carry on from.
   - These are public contract changes, which AGENTS.md says need a G3 change request.
2. T019 stays unticked. Open question A (implementation-notes): the answer key lets `own-G` export their own commitment (key count 125), but the F-006 role table gives the engager no export right (hub counts 126). Every option changes access or the answer key, so it needs a person.
3. T038 is the closing task. It needs the full `npm test` and a person's Spectral run, and it follows T019.

## Options
- A. Raise a G3 change request for the contract edits and re-approve G3. *Recommended: the edits tighten the contracts to the canonical values, and the tests rely on them.*
- B. Revert the contract edits. This breaks the mapping and contract tests, so it is a plan change.
- For T019: decide whether the answer key or the F-006 role table changes (open question A). Recommended: fail closed, so the key drops to 126 and `own-G` gets no export.

## Who decides
Product owner or tech lead for G3. The F-006 owner for question A.

## Next human action
Choose A or B and the T019 option, re-approve G3, then restart implement under G10 at T019.
