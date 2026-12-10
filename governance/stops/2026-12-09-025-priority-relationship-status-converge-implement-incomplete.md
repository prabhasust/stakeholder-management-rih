# Stop note — F-025 converge run before implement has finished

**Needs input**

- Stage: converge. Feature: 025-priority-relationship-status-and. Date: 2026-12-09.
- Last safe state: commit `5b840f5e` (a WIP commit; the working tree also holds uncommitted F-025 work, so the branch is not clean).

## What I was doing
The governed converge step: G4 check, then confirm G5 PRs are merged, then the core step.

## What blocked me
1. **G5 is not met (Observed).** `governance/packs/025-priority-relationship-status-and/` holds G2, G3 and G4 packs only, and `governance/approvals/.../` holds G2, G3 and G4. There is no G5 pack and no merged F-025 PR. The skill says to stop if this check fails.
2. **Implement has not finished (Observed).** In `tasks.md`, 14 tasks are ticked and 59 are not. `implementation-notes.md` is marked "Partial".
3. **An implement blocker still stands (Observed, from `implementation-notes.md`).** `governance/approvals/004-sign-in-with-entra/directory-review-GEN-022.yaml` does not exist. `startSystem` refuses the regenerated seed without it, so no test that starts the system can run (T027 to T032, T039 to T042, T047, T048, T056, T061 to T063, T072, T078, T079, T084 onward). The file is human-owned.
4. **G3 gate check (Observed).** It reports STALE only for `contracts/relationship-bff.openapi.yaml`. T001 told the implementer to change that file, so this is the expected case. I noted it and did not stop for it.

## Why converge would not help now
Almost every gap is already a task that has not been built. A Convergence phase would copy the unticked tasks, not add new work.

## Options
- **A (recommended):** the product owner reviews the GEN-022 seed against the base, as for GEN-021, and writes `directory-review-GEN-022.yaml`. Then re-run `/speckit-implement`. Run converge after implement finishes and G5 passes.
- **B:** if the owner wants the web-only tasks built without a started system, say so in a G10 decision. The implementer declined to build them untested.
- **C:** run converge anyway as an early look. Any appended task would only restate open ones.

## Who decides
Product owner (GEN-022 review and the choice between A, B and C), then tech lead (G10 restart).

## Not done
The core step, `uat.md` and `G6-pack.md` were not produced. `tasks.md` is unchanged.
