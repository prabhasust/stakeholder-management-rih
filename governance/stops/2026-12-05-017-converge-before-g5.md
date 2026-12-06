# Stop note: F-017 converge run before G5 is reviewed and merged

**Blocked.** Feature 017-outlook-mail-and-calendar, stage converge, branch `sdd/F-017`. Written under G01.

## What I was doing

Running `/speckit-converge` for F-017 (non-interactive run).

Governance step 1 (G4 check) passes under the AGENTS.md rule for stale approvals during implement and converge (**Observed**):
- `check_gate.py --feature 017 --gate G4` reports G3 STALE for exactly four files: `plan.md`, `data-model.md`, `threat-model.md` and `contracts/outlook-ports.md`.
- T002 and T003 tell the implementer to change those four files (`tasks.md` line 20, "Stale approvals", and the T002/T003 file lists). The G5 pack lists them under "Plan documents changed in implement, to re-approve here". G4 itself is not STALE. A person re-approves the four files at the code gate.

## What blocked me

Converge governance step 2 requires all G5 PRs for the feature to be merged by humans. That is not true (**Observed**):

- `governance/approvals/017-outlook-mail-and-calendar/` holds G2, G3 and G4 only. There is no G5 decision.
- `governance/packs/017-outlook-mail-and-calendar/G5-pack.md` opens with **Needs input**. It says nothing is committed by the agent, pushed or deployed.
- `sdd/F-017` is not merged into `main` (160 commits ahead). The last commit is `a5be2be` (driver snapshot), and `implementation-notes.md` has uncommitted changes.
- `tasks.md` has three open tasks, each waiting on a person:
  - T016 (CR-F017-01, pack version 2.6.0): three approved contracts of F-006 and F-009 pin `2.5.0`; mid-build decision 2 leaves the version to the coordinator at G5.
  - T039 (NFR verification and security): its test is "all commands exit 0", and `npm test` cannot exit 0 until T016 is decided.
  - T040 (run book, rollback, release notes): `check_traceability.py --stage implement` fails on five IDs F-017 does not close.

The skill says: if any governance check fails, stop and do not run the core step. Converging now would also mostly restate T016, T039 and T040 under new IDs. I did not run the assessment. I changed no file except this note. `tasks.md` is unchanged, and I wrote no `uat.md` and no `G6-pack.md`: a G6 pack before G5 would claim evidence that has not been reviewed.

## Options

1. **Decide T016's pack version at G5 (and the five traceability IDs for T040), finish T016, T039 and T040 with `/speckit-implement`, re-approve the four G3 plan documents, review the G5 pack and merge the G5 PR. Run `/speckit-converge` after that (recommended).** Same path as F-007 (`2026-12-03-007-document-store-connector-converge-before-g5.md`).
2. Make a written decision that converge may run before G5 for this feature, as a status check. Findings would mostly repeat the three open tasks, and the G6 pack would rest on unreviewed code. Not recommended.

**Decider:** the product owner (who also holds the tech lead role under WVR-001), with the coordinator for the pack-version decision and the owners of F-006 and F-009 for their pinned contracts.

## State of the branch

- **Last safe state:** commit `a5be2be`, plus the uncommitted change to `implementation-notes.md`. None of it is mine.
- **Building:** not run in this session. The G5 pack records that `npm test` cannot exit 0 until T016 is decided.

## To restart (G10)

1. Written decisions on T016's pack version and on the five IDs blocking T040.
2. `/speckit-implement` for F-017.
3. A person re-approves the four G3 plan documents, reviews G5 and merges.
4. `/speckit-converge`.
