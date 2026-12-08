# Independent review: pr gate

Blocking findings: 3

Pass: 4. **Needs input.** The merge is committed and the system starts on pack 2.13.0. What is left: commit the working tree, run the secret scan, and decide one filter defect. Followed `E06-code-review.prompt.md`. Reviewed `ded2ce40` plus the uncommitted changes in the worktree. All evidence is simulated mode.

**Stale approvals (expected; re-approve at this gate).** **Observed** with `check_gate.py --gate G4`: G3 is stale for `plan.md`, `quickstart.md`, `contracts/risk-answer-key.schema.json` and `contracts/risk-screens-ui.md`; G4 is stale for `tasks.md`. The branch also changes two files in F-051's G3 record (`data-model.md`, `contracts/families-ui.md`; CR-F023-06).

## Earlier findings

| Pass 3 finding | State |
|---|---|
| B1: the tree does not start on pack 2.13.0 | **Fixed**: 40 risk test files, 383 tests pass; both review records match their seed hashes |
| B2: secret scan stops at `87653c5` | **Not fixed** (B2) |
| B3: screenshots out of date | **Fixed**: 46 pictures, including the Home card |
| G5 and G6 packs and `traceability.md` out of date | **Fixed** for G5 (not yet committed) and traceability; G6 says it is out of date |
| Home card says "Add a filter" | **Fixed** (M-28) |
| `hiddenRecordProblem` repeats the table mapping | **Fixed** |

## Blocking
- **B1 (High; FR-016, FR-019, F-016 FR-035). Uncommitted: `services/bff/src/risks/risk-relations.ts`, `risks/risk-page.ts`, `api/risk-link-doors.ts`, `tests/system/risk-removed-interaction.test.ts`:** the fix for an access defect is not in any commit. At `ded2ce40` a risk still shows the subject and status of a removed interaction, and the interaction can be related to another risk. Merging the branch head ships that. The fix itself is sound and its test passes. Fix: commit these four files, then the generation log, pictures, notes, tasks, traceability and G5 pack. Approve only that commit.
- **B2 (Medium). `tasks.md` T089; G5 pack section 5:** no recorded secret scan covers anything after `87653c5`, including the merge. My attempt was refused. Fix: after B1, scan `87653c5..<final head>` with `.gitleaks.toml` and record the result.
- **B3 (Medium; FR-020, Story 2 scenario 4). `apps/web/src/features/risks/risk-register-view.tsx:84` with `shared/theme-components/FilterSelect.tsx`:** the register's Status filter reads **"Any"** but lists only open risks. "Any" sends no status, and the list door's default is `open`. There is no "Open" choice, and no sign that closed risks are left out of "Risks (56)" or the matrix. `register-matrix-light-1440.png` shows the same 56 as the Home "Open risks" card. This was there at earlier passes and they missed it. Fix: test first; label the empty choice "Open" for Status only, keep "Closed" and "Open and closed", and retake the register pictures. It is not a security, access or data finding, so pr feedback 2 lets the coordinator carry it as a follow-up. That is their decision, and the owner will see it on screen.

## Worth fixing
- **Low. `mocks/record-store/SPEC.md:41` and `:45`; `description.ts:49`:** the merge left two rules numbered **RS-20** (F-023's risk rating and F-016's draft interaction). F-016 reached the base first, so renumber F-023's, or record the clash as the RS-14 clash is recorded.

### For the approver to decide
- **CR-F023-06:** the 5 × 5 Home grid carries no trust facts, although F-051 FR-041 says a card's trust facts come from the read's reply.
- **Test-first gap (Constitution P10):** T030, T067, T068, T072 and T077 (G5 pack section 3).
- **Test evidence (G5 pack section 5):** the full browser suite ran on 2.12.0, before the backend fix in B1. `register-list-and-pages` UI-01 failed three times under load before passing.
- **Spec wording:** SC-011 says "0 counts" where the card shows no count. FR-030 still says "type strip" (DEC-F023-15).
- **Traceability fails** (**Observed**): no test for FS-NOT-04, FS-POS-02, FS-R2-02, FS-RPT-01 or FS-SOC-03.

## Checked and found sound
- **Run in this review, on the working tree (Observed):** build, lint, type check, residency (12 locations unrecorded) and Graph scopes pass. `npm test -- risk --maxWorkers=3`: 40 files, 383 tests pass. Baseline check passes.
- **Not run by me:** the full `npm test` and the browser suites (the builder's results are in the G5 pack), and the secret scan.
- **Merge resolution** in `packages/`, `mocks/`, `services/` and `connectors/`: both features' doors, routes, body limits, access conditions and audited columns are kept. F-016's `soft-delete` condition asks nothing more of a risk. No conflict markers remain. I did not read the resolutions in the web shell, tests, schemas or generator.
- **Removed interactions:** the record search behind "Link interaction" finds no archived record, so a removed one is not offered.
- **Counts:** the records seed holds 118 risk rows (two per risk, 59 risks), 6 of them escalated (3 risks). The plan names 16 cases, which with 25 matrix risks and 18 earlier ones gives 59 (FR-026).
- **Review records:** GEN-019 and GEN-009-R9 were committed by a person; their `seedSha256` values equal the seeds'.
- **G5 pack:** the hashes I checked (spec, plan, tasks, notes, traceability, defects, answer key) match the working files. It has a "How to read this change" note.
- **Screens:** I opened the Home card, register table, matrix and risk page (light, 1440 px). People show synthetic names. I did not open the other 42.

## Assumed defaults for the approver
| Default (`implementation-notes.md`) | Effect |
|---|---|
| The 1 to 5 scales have built-in words | Client scale names would be a later change |
| The sensitivity badge shows on Sensitive as well as restricted risks | Matches other record headers |
| "Risk" is added to quick create, and the register has "See escalated risks" | Two extra ways in |
| An escalated risk still offers "Close risk", then says to clear first | The refusal is explained |
| A link made from a risk page has link type `mentioned` | As the pack's risk links |

## Sources used
| Path | Version | Hash (first 12) |
|---|---|---|
| Code under review | commit plus working tree | `ded2ce40f2c6` |
| `specs/023-risk-and-escalation-register/spec.md` | approved | `48f3da5ac64c` |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
| `specs/023-risk-and-escalation-register/review/pr-feedback-3.md` | at `ded2ce40` | not computed |
| Baseline manifest | verified by `check_gate.py --baseline` | not computed |
