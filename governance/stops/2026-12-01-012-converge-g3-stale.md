Blocked

# Stop note — F-012 converge — G3 approval stale

## What I was doing
Running `/speckit-converge` for F-012 (branch `sdd/F-012`). Before the core step, the G4 check (`check_gate.py --feature 012 --gate G4`, and again via the mandatory `before_converge` hook `govgates.check`) was run. Observed both times:

- `G3: STALE — specs/012-background-service-and-scheduled/plan.md changed after approval`
- `G3: STALE — specs/012-background-service-and-scheduled/data-model.md changed after approval`

G4 itself is not reported stale.

## Why this blocks
The converge skill and AGENTS.md allow carrying on only when G3 is stale for plan documents that the approved tasks told the implementer to update. That does not fit here:

- `implementation-notes.md` says the staleness was present before any implementation edit and that implementation changed neither file.
- Both files were changed in tasks feedback 1, before G4. Their current hashes (`886534b096d6`, `f840c876b701`) equal the hashes recorded in `tasks.md` "Sources used", and the G4 approval note accepts them.
- No task in `tasks.md` tells the implementer to edit `plan.md` or `data-model.md`.

So this is "any other stale approval", which AGENTS.md says is a reason to stop. I did not run the core step, assess code, append to `tasks.md` or write `uat.md` or `G6-pack.md`. Nothing in the repository was changed except this note. (Earlier in this session I leaned towards carrying on; I corrected that on the hook's failure.)

Second item to settle: no commit or merged G5 PR exists for F-012. The work is uncommitted in the working tree (`git log main..HEAD` shows only earlier features' commits), and there is no `G5.yaml` approval. The G5 pack says the workflow commits after the code gate. A person should confirm that is intended before converge.

## Options
1. **Re-approve G3** for the two files (hashes above), then retry converge. Fastest; consistent with the G4 note that already accepted them.
2. **Raise a change request** recording tasks feedback 1 as a G3 change, then re-approve.
3. **Confirm in writing that this is the expected-stale case** (a G10 decision), so converge proceeds without a re-approval; the gate script's rule would need to cover it.

## Who decides
The user, as tech lead (G3 approval) and product owner.

## Last safe state
Base `d08acd0` (HEAD of `sdd/F-012`). F-012 work is uncommitted in the working tree and was not touched by this run.

## Sources used
| Path | Version | Hash (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/plan.md` | as on disk | `886534b096d6` |
| `specs/012-background-service-and-scheduled/data-model.md` | as on disk | `f840c876b701` |
| `specs/012-background-service-and-scheduled/implementation-notes.md` | as on disk | not computed |
