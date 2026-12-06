# Stop note: F-005 converge blocked by a stale G3 approval on the seed schema

**Blocked.** Feature 005-record-store-connector-and, stage converge, branch `sdd/F-005`. Written under G01.

## What I was doing

Running `/speckit-converge` for F-005 (non-interactive).

## What blocked me

1. **G4 gate check fails (Observed).** `check_gate.py --feature 005 --gate G4` reports `G3: STALE — specs/005-record-store-connector-and/contracts/records-seed.schema.json changed after approval`. `G3.yaml` records sha256 `4c8842db08b7…`; the file on disk hashes to `99adb7fe04b9…`. This is not the allowed exception: no task in `tasks.md` tells the implementer to update that file. T018 and T029 only validate against it. The allowed exceptions are plan documents the tasks told the implementer to update, and G4 going stale from tick-box edits to `tasks.md`.
2. **Convergence preconditions are still unmet (Observed).** `tasks.md` has 70 unticked tasks, there is no `G5-pack.md` and no merged G5 PR. This is the same condition as in `2026-12-01-005-converge-before-implement-finished.md`, which I found no written G10 decision on. The earlier note `2026-12-01-005-seed-names-vs-isolation-test.md` is also still open.
3. `.specify/scripts/bash/check-prerequisites.sh` returned `permission denied` (not executable). I did not work around it.

I changed no file except this note. `tasks.md` is unchanged, and I wrote no `uat.md` or `G6-pack.md`, since a G6 pack over a partly built feature would claim evidence that does not exist.

## Options

1. **Decide on the schema change, then finish the build (recommended).** Either re-approve G3 (the schema differs from what was approved) or raise a change request if the edit should be reverted or reviewed. Then record a G10 decision, re-run `/speckit-implement` for T029 to T098, merge the G5 PRs, and re-run converge.
2. Revert `records-seed.schema.json` to the approved hash. This is a human-owned decision; `governance/approvals/**` and the contracts are not mine to change.

**Decider:** the tech lead, with the product owner informed.

## State of the branch

- **Last safe state:** `bdd8b0c`. The working tree also holds uncommitted edits to `governance/approvals/005-record-store-connector-and/G4.yaml` and `specs/005-record-store-connector-and/implementation-notes.md`, which are not mine.
- **Building:** not checked in this run.

## Closed on 1 December 2026 (G10 restart decision)

**Closed.** Decided by the product owner, who also holds the tech lead role under WVR-001, and already done in this branch:
- Option 1 is chosen: `tests/unit/answer-key-isolation.test.ts` compares JSON keys, not raw text.
- `tests/security/foundation-scan.test.ts` flags only a string literal assigned to a secret-like name.
- The base branch is merged in. The generator is F-048's, and the pack is `srih-local-pack` 2.1.0, not 1.1.0.
What this note describes is no longer true. Do not stop for it again; continue from T029.
