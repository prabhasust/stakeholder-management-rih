# Stop note (G01): Blocked — converge cannot run on F-020

**Blocked.**

- **Stage / feature:** converge, `020-ai-capture-inbound` (branch `sdd/F-020`, last safe commit `7db76595`).
- **What failed (Observed):**
  1. Governance step 2: no G5 pack exists for F-020 (`governance/packs/020-ai-capture-inbound/` holds G2, G3 and G4 only), and no G5 PR is merged.
  2. `/speckit-implement` has not finished. `tasks.md` has 14 ticked and 73 open tasks. The implementer's stop note in `implementation-notes.md` is still true: `governance/approvals/004-sign-in-with-entra/directory-review-GEN-023.yaml` is absent (only GEN-020 to GEN-022 exist). Every task that starts the mocks (T020 onward) is blocked.
- **G4 check (Observed):** it fails only on G3 STALE for four files in `specs/020-ai-capture-inbound/contracts/`. T001, T057 and T083 told the implementer to update them, so under the AGENTS.md rule this alone would not stop the run.
- **Why I did not append tasks:** 73 open tasks already cover the missing work. A Convergence phase now would duplicate them. `tasks.md` is unchanged. I wrote no `uat.md` or `G6-pack.md`, because there is no finished build to assess.

## Options
| Option | Consequence |
|---|---|
| A. A person compares the seeds and writes `directory-review-GEN-023.yaml` (see the implementation-notes stop note), or keeps the pack at 2.16.0. Then re-run `/speckit-implement`, then the G5 round, then converge. | Normal path |
| B. At the same time, decide the 12-versus-15 injection traps question (FR-037 item 4). | Avoids rework in T017 |

**Decider:** product owner (directory review, WVR-001) with the tech lead.
**Restart:** under G10, on a written decision.
