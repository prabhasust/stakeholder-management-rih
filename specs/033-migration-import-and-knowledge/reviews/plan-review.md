# Independent review: plan gate

Pass: 2
Blocking findings: 0

Scope of this pass: I checked the one blocking finding from pass 1 and the changes made to fix it. I read `review/plan-feedback-1.md` (coordinator decision DEC-F033-06) and the working-tree diff of six files. I raised no new items beyond what the fix touched. G0 to G2 are relied on as recorded: `check_gate.py --gate G2` passes. I did not run the G3 check, because G3 is the gate under review. I did not parse the contracts (see P5 below).

## Earlier findings
| Pass 1 finding | State |
|---|---|
| Blocking: staging row limit stated three ways | **Fixed** |
| Worth fixing 1: contract and data-model drift (`same-organisation-name`, `no-text-found`, extra fields) | Not fixed. The feedback said "change nothing else". Still worth fixing; not blocking. |
| Worth fixing 2: P5, contracts never machine-parsed | Not fixed. Still open. Run the parse once at TS-01. |
| Worth fixing 3: plan departs from FR-013's premise; say so in the pack | Not fixed. Still worth fixing. |
| Worth fixing 4: export rows (`general` only) against FR-030 and SC-007 wording | Not fixed. The feedback records Q5 as owner decision option A, final, 10 Dec. That settles the rule. Say in the pack which wording the answer key follows. |
| Worth fixing 5 to 7: `Files.ReadWrite` breadth, approver load, missing 403s | Not fixed. Not blocking. |

## Check of the fix (Observed: diff read, then grep of every limit in the feature folder)
- `data-model.md` §1.2: `rowCount` is 0 to 2,000. `rowNumber` is 1 to 2,000, with the CSV (1,000) and workbook (2,000) limits stated.
- `contracts/migration-bff.openapi.yaml`: `MigrationBatch.rowCount` and `MigrationRow.rowNumber` have a maximum of 2000. These lines did not change, so they already agreed. The `startMigrationBatch` description now states the 2,000-row workbook limit, with a 400 beyond it. The CSV door keeps 1,000 rows.
- `research.md` R-13 has a row per source plus a staged-rows-per-batch row. R-02 and R-03 agree with it. R-03 no longer says "Proposal".
- `test-strategy.md`: TS-05 tests the CSV edges, 1,000 accepted and 1,001 rejected with a 400 and no batch. TS-06 tests the workbook edges, 2,000 accepted and 2,001 rejected with a 400 and no batch. Together they cover all four edges the decision asked for.
- `open-items.md` DEC-F033-06 is recorded as Decided. `ADR-F033-01` agrees.
- I found no remaining place that says 1,000 for the workbook or the row model. `workbooks-seed.schema.json` (maxItems 2000), CON-07 and the ports file (2,000 rows) already agree.
- The run changed no human-owned file. `git diff --name-only` lists only files under `specs/033-…`.

## Blocking
None.

## Worth fixing
- `research.md` R-13, "CSV file" row: the reason "bounded staging request (≤ 17 change sets)" was worked out for 1,000 rows. A 2,000-row workbook stage in one request is twice that, about 34 change sets if the same sizing holds. The new "staged rows per batch" row does not restate it. Check that the 2,000-row staging request still fits NFR-PERF-02 and the connector throttle, or state the change-set count for the workbook door. TS-06's 2,000-row case will show this, but the plan should say what is expected.
- `contracts/notes-workbooks-ports.md` (`readTable`) says more than 2,000 rows is `bad_data` `too_large`. The BFF contract says 400 for the same case. State in the contract that the BFF maps `too_large` to a 400 for this door, so TS-06 has one expected status.
- `threat-model.md` T-05 lists "1,000 rows" without saying it is the CSV limit. Add "(CSV)" and the 2,000-row workbook limit, so the denial control matches R-13.
- The pass-1 worth-fixing items above that are still open.

## Assumed defaults for the approver (confirmed by approving)
| Default | Where | Note |
|---|---|---|
| Row limits: CSV 1,000, workbook 2,000, stored maximum 2,000 | DEC-F033-06, decided | A coordinator decision under DLG-001, no longer an assumption |
| Q5 option A: export rows `general` or `general-personal`, not ring-fenced | OI-05 | Owner decision, final. Restrictive. |
| The other defaults in the pass-1 table | `open-items.md` | Unchanged. None contradicts an approved source, weakens a control or adds scope. |

## Checked and found sound
- Everything listed as sound in pass 1 still holds. This round changed no design element, only limits and their statements.
- The fix adds no scope. A 2,000-row workbook limit was already in the contract, CON-07 and the seed schema. The fix aligns the stored model with those.
- P5 (contracts parsed) stays Open from my side, because I did not run the parse. TS-01 is the first task.
