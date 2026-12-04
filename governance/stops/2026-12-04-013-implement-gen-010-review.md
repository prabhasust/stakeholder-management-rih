# Stop note: F-013 implement stopped before T009 for the GEN-010 directory review

**Blocked.** Written under G01 by the implement run (role B08) on 2026-12-04.

## What I was doing

I was running `/speckit-implement` for F-013 (`specs/013-record-screens-framework`) as a continuation run. T001 to T008, T014, T020 and T021 are ticked. T008 regenerates the Local pack at version 2.5.0 (DEC-F013-05). Its last step says: "If `sys-001.json` changed (OI-F013-02), record it in `implementation-notes.md` and stop for a person's directory review before T009."

## What blocked me

1. **`sys-001.json` changed (OI-F013-02).** Only two tokens changed: `generationId` went from GEN-009 to GEN-010, and `packVersion` from 2.4.0 to 2.5.0 (Observed by word diff). No directory record changed. The identity seed carries the pack version, so any pack version change makes a new generation (`data/synthetic/directory/generate-directory.ts` `recordGeneration`). F-004's seed loader refuses GEN-010 until `governance/approvals/004-sign-in-with-entra/directory-review-GEN-010.yaml` exists. That file is human-owned. Until it exists, every test that starts the identity mock fails (Observed: `records-seed-version`, `local-start-f008`, `local-start-simulation`). That blocks T009 to T019, T024 to T031 and T034.
2. **Other features' files pin pack 2.4.0.** No accepted CR lets F-013 change them:
   - `specs/006-access-model/contracts/access-answer-key.schema.json`: `packVersion.const` is `2.4.0`. This is F-006's contract.
   - `tests/unit/generator-access-pack.test.ts`: `NEW_PACK_VERSION = "2.4.0"`.
   - `tests/unit/all-seeds-pack-version.test.ts` line 20: `"2.4.0"`.
3. **F-005's settings test.** `tests/integration/record-validation-reference.test.ts` (T-DM-13) compares the settings rows with an exact list. The `records.listPageSize` row that DEC-F013-08 adds is not on it.

4. **F-006 assumes the pack has no archived record.** FR-041 requires at least two archived records. F-006's tests disagree about them:
   - `tests/integration/records-mock-access-rules.test.ts` (T-MCK-02) lists each table with the default list, which leaves archived rows out. It expects the result to equal `recordVisibility` for every row.
   - `access-answer-key`, `access-plants`, `records-mock-access-decision` and `access-visibility-routes` expect a visibility row, a grant and a refusal for every row, archived ones included, and opening by id returns an archived row.

   Building the key from every row (this run's choice) leaves only T-MCK-02 failing. Building it from active rows only (the earlier run's choice) left the other four failing. PROPOSAL: in the same CR, let T-MCK-02 compare its list only with rows of `statecode` 0, or list with archived rows included.

Items 2 to 4 conflict with the task rule "Changes to another feature's files only as a change request allows … Each keeps that feature's own tests passing unchanged." I did not choose between DEC-F013-05/08 and that rule.

## Options

| Option | Consequence |
|---|---|
| A (recommended). The synthetic-data owner reviews GEN-010 and writes `directory-review-GEN-010.yaml`. The F-006 and F-005 owners accept a small CR (or an extension of CR-F013-02) that lets the three 2.4.0 pins read 2.5.0 and lets T-DM-13 leave `records.listPageSize` out of its comparison, as it already does for F-006's access settings. | The run restarts at T009 under G10. F-005, F-006 and F-007 keep every behavioural assertion. |
| B. Withdraw DEC-F013-05 and keep pack 2.4.0 with the additions. | Breaks the pack versioning rule D4 (an additive change raises the minor version). It needs a G3 change and re-approval. Not recommended. |
| C. Withdraw DEC-F013-08 and keep the page size in code. | FR-009 says the default page size is a setting. It needs a spec change. Not recommended. |

**Who decides:** the synthetic-data owner (product owner role, WVR-001) for the review and DEC-F013-05. The F-005 and F-006 owners for the CR.

## State of the branch

- Branch `sdd/F-013`. Nothing committed by this run (implement guardrails). The last safe state is the snapshot commit `4312720` plus this run's uncommitted changes: `data/synthetic/generate-pack.ts`, `framework-items.ts`, the regenerated pack files, `tests/contract/record-store-orderby-search.test.ts`, `tasks.md` (T007 and T008 ticked) and `implementation-notes.md`.
- `npm run build` must be re-run at restart; the result is in the status block. The full test suite has 26 known failures (Observed at 12:47, before this run's fixes). After the fixes, the remaining ones are items 1 to 3 above, the environment failures listed in `implementation-notes.md`, and the guard `start-helper-guard`, which fails by design until T015.

## Restart check (continuation run, 2026-12-04 12:56)

**Still blocked.** G4 gate check passed (Observed). `directory-review-GEN-010.yaml` still does not exist, and the three
2.4.0 pins are unchanged (Observed). The run did T022 and T023, which do not start the system: 100 unit tests pass
(Observed). Still open and blocked by this note: T009 to T019, T024 to T031 and T034. The closing tasks T032, T033 and
T035 to T037 describe or check the finished feature (the start path, the moved tests, the read doors), so they wait
until the blocked tasks are done. Restart under G10 at T009 once option A is in place.

## Restart check (continuation run, 2026-12-04 13:00)

**Still blocked.** G4 gate check passed (Observed). `directory-review-GEN-010.yaml` still does not exist, no CR or
G10 restart decision has been recorded, and the three 2.4.0 pins are unchanged (Observed).
`tests/integration/local-start-f008.test.ts` still fails with `part=mock-SYS-001 result=failure` (Observed). No task
could be done in order, so this run made no code change. Restart under G10 at T009 once option A is in place.
