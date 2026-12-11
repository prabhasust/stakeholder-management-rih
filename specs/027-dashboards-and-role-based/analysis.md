Ready for review

# Specification Analysis Report — F-027 Dashboards and role-based reporting

Prepared 2026-12-10 by the analyze agent (role B07); updated the same day after tasks feedback 1 (`review/tasks-feedback-1.md`). `S/` means
`specs/027-dashboards-and-role-based/`. **Observed** = checked in this checkout in this session; **Inferred** = reasoned.

Critical Issues Count: 0

Counts after tasks feedback 1: 0 CRITICAL, 0 HIGH, 0 MEDIUM; three LOW (L5, L6, L7) stay with a person, see below. The first analysis found 5 HIGH, 8 MEDIUM and 7 LOW; the table below is that first analysis, and
the next section says how each was resolved.

## Resolution after tasks feedback 1

| ID | Resolved by |
|---|---|
| H1 | T003 removed. SCH-07 is an open item in `checklists/open-items.md` for a person to apply to `spec.md` at the code gate; the plan governs the build. No task edits `spec.md` |
| H2 | `getDashboardsAccess` gained `503` in `contracts/reports-bff.openapi.yaml` (**Observed**: all ten operations now list 503); named in the tasks preamble and the G4 pack as a plan-document update |
| H3 | T072 (new, after T051) runs T-RF-01, T-RF-02, T-HID-01 and T-CAN-01 over xlsx, docx, pptx and the board pack, each seen failing against a deliberately broken export; T027 checks `leftOut` against the key for views |
| H4 | T045 moved to Phase 12 after T051, T057 and T061 and lists all 22 pictures of `dashboards-ui.md` §7 |
| H5 | Key (T014, T015) before T013; T021 before T020; T070 (export-route tests) and T071 (probe and repeat-key) split out and placed around T050; the remaining completion conditions say "passes once T0nn lands" |
| M1 | T050 states the rule: F-006's parameter, a repeat returns the first reply; nothing kept (FR-015). One **PROPOSAL** for a successful export's repeat, with a stop if more is needed |
| M2 | T020 uses RPT-09 log and status view, RPT-11 faults, RPT-12 reset |
| M3 | T038 registers only; T071 runs the probe after T050 with a user who holds the export right, one 200 as positive control, 404 not counted as refused, board pack included |
| M4 | T015 follows `data-model.md` §4.6 |
| M5 | T039 has the V7 to V10 navigation check |
| M6 | T029 names the doors and applies organisation and date itself |
| M7 | T053 has the "This list is no longer available" case (T-PV-05, new id in T069) |
| M8 | T042 and T057 name `shared/theme-components/StatusBar.tsx` |
| L1 | T001 and T062 record P10 gaps (T069 section "P10 gaps for the code gate") |
| L2 | T064 lists the three tests not named `reports-*` |
| L3 | T044 is not [P] |
| L4 | T001 says four files; T015 under "Implementation"; T031 names `reports-request-id.test.ts`; T057 reads F-013's `building-blocks-ui.md` |
| L5, L6 | `plan.md` (SCH range) and `traceability.md` are G3 documents and not edited by this stage; listed in `review/impact.md` for a person; `check_traceability.py --stage tasks` **Observed** PASSED after the changes |
| L7 | Glossary owner (unchanged) |

## Findings (first analysis)

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| H1 | HIGH | `tasks.md` T003; `governance/approvals/027-…/G2.yaml`; `AGENTS.md` "Stale approvals" | T003 edits `spec.md` during implement. The G2 record binds `spec.md` by hash (`ca88d6843ace`), and the gate check for G4 runs the whole chain (**Observed**, `check_gate.py` `required_gates`). After T003 the check reports **G2** STALE. `AGENTS.md` lets a run carry on only for G3 and G4 STALE, so converge, or any retried implement run, must stop. | Make the SCH-07 edit now, before G4, and re-approve G2 and G3 with it. Remove T003, or reduce it to "confirm SCH-07 is recorded". |
| H2 | HIGH | `tasks.md` T001; `S/test-strategy.md` T-CTR-01; `S/contracts/reports-bff.openapi.yaml:31-53` | T001 requires every hub operation to list 401, 429 **and 503**. `getDashboardsAccess` lists 200, 401, 403 and 429 only (**Observed**). The first task therefore fails against an approved contract it is not told to change. 503 is needed there: this route logs refusals, and a log that cannot be written is 503. The G3 parse check did not test statuses (G3 pack §4). | Add 503 to `getDashboardsAccess` before G4 (re-approved at G3), or name the contract edit in T001. |
| H3 | HIGH | `tasks.md` T027, T046, T047; `S/test-strategy.md` T-RF-01, T-RF-02, T-HID-01, T-CAN-01; spec FR-011, FR-012, FR-016, SC-001, SC-003, SC-004 | Four access sweeps must cover exports and the board pack. T027 writes them in Phase 7, for views and drill pages only, before exports exist. T046 extends only T-RF-03 to files. No task sweeps files for canaries, hidden-field values, opinion markers, restricted rows or out-of-scope rows. T027 also drops T-RF-02's check that `leftOut` equals the answer key and appears in no reply or file. | Add to T046: extend T-RF-01, T-RF-02, T-HID-01 and T-CAN-01 to xlsx, docx, pptx and the board pack. Put the `leftOut` check back in T027 or T031. |
| H4 | HIGH | `tasks.md` T045 (Phase 8); `plan.md` "States captured before G5"; `S/contracts/dashboards-ui.md` §7 pictures 18 to 22; constitution P21 | T045 omits the personal-view pictures the plan lists: menu, save dialog, list with chart, "Too many rows to chart", "Some saved filter values are no longer available". It also needs the export menu, the board-pack button and the error words, which are built later (T051, T061). So T045 cannot finish in its phase, and the list screen changed by T057 has no picture task. | Move T045 to Phase 12 after T057 and T061, with all 22 pictures of `dashboards-ui.md` §7. |
| H5 | HIGH | `tasks.md` T011, T013, T019, T020, T031, T037 | Completion conditions that cannot be met in the stated order. (a) T011 and T013 need T008 to pass in full, but T-SEED-03 reads the answer key (T015) and the mock (T019 to T021). The same answer-key rule covers T-SEED-01, 02, 04, 05 and 07. (b) T019 and T020 need T016 and T017, which run through `startSystem()`, but the mock joins the start path only in T021. (c) T037 needs T031, which includes the probe part (T038) and an `Idempotency-Key` case on the export routes (T050), and T028's board-pack refusal (T050). An implementer would see three failures and stop. | Say "passes once T0nn lands" on each, or reorder: the key (T014, T015) straight after T012; T021 before T020; the export and probe cases split out of T028 and T031. |
| M1 | MEDIUM | `tasks.md` T050; `plan.md` P7 row; `reports-bff.openapi.yaml:144,185`; F-006 `access-bff.openapi.yaml:318-323` | Plan and T050 use `Idempotency-Key` "only to refuse a double press", with nothing kept. The contract references F-006's parameter, whose text says a repeat **returns the first reply** for 24 hours. Neither says what status a refused repeat gets, and the contract declares no 409 on exports. A kept file would also breach FR-015. | State the rule and the status before T050: for example, the export is produced again and only the browser blocks a second press. |
| M2 | MEDIUM | `tasks.md` T020; `S/data-model.md` §6; `S/mock-specification.md:45-48` | T020 uses the wrong mock rule ids. It says RPT-09 faults, RPT-11 reset, RPT-12 status view. The approved ids are RPT-09 log and status view, **RPT-11 faults, RPT-12 reset** (**Observed**). | Correct the ids in T020. |
| M3 | MEDIUM | `tasks.md` T038; `mocks/ring-fence-probe/door-registry.ts:183`; constitution P10 | T038 probes `exportDashboardView` before T050 builds it. The probe's existing record classifier counts 404 as "refused" (**Observed**), so the same pattern would pass vacuously. A Retail-side user without the export right gets 403, which also proves nothing. `produceBoardPack` is marked for the probe in the contract but not tried. | Use a Retail-side user who holds the export right, require one 200 as a positive control, add the board pack, and re-run `npm run probe` in T050. |
| M4 | MEDIUM | `tasks.md` T015, T029; `S/data-model.md` §4.6 | T015 defines `leftOut` as all the viewer's restricted rows. §4.6 limits it to interactions, commitments and risks in the period, and to "Me" when set. The key would disagree with the code. | Point T015 at §4.6. |
| M5 | MEDIUM | `tasks.md` T028; `S/test-strategy.md` T-VIEW-02; spec FR-002, Story 1 scenario 4 | T-VIEW-02's check that V7 to V10 have **no Dashboards item in their navigation** is in no task, although T041 switches the item on. | Add it to T039. |
| M6 | MEDIUM | `tasks.md` T029 (T-AREA-03); `services/bff/src/records/record-door-fields.ts:30-34` | The test compares figures with "the app's own list doors" by organisation and date. The commitment and interaction list doors filter only by status, type or sentiment (**Observed**), and the commitment list is a proving list because F-021 is not built. | Name the doors, and say the test applies organisation and date to the rows they return. |
| M7 | MEDIUM | spec Edge cases (saved view on a removed list); `dashboards-ui.md` §5 | No task or test covers "This list is no longer available". The design is also unclear: the views menu lives on the list that would be gone. | Add a case to T053 and say where the owner sees it, or record the edge case as not built. |
| M8 | MEDIUM | `S/contracts/dashboards-ui.md:6-7`; `tasks.md` T042, T057 | The contract places the chart `StatusBar` in `shared/records/`. That one is the record save-status bar. The labelled count bar is `shared/theme-components/StatusBar.tsx` (**Observed**; `Card` also exists twice). | Name the theme-components path in T042 and T057. |
| L1 | LOW | `tasks.md` T001, T062; constitution P10 | T001 and T062 test what already exists. A broken copy is a good check, but a test written after its code is still a P10 gap for the code gate. | Record both as P10 gaps, not as passes. |
| L2 | LOW | `tasks.md` T031, T040, T064, T067; plan "Commands" | `access-probe-reports.test.ts`, `powerbi-theme.test.ts` and `f027-carried-requirements.test.ts` do not match `reports-*`, so T064's offline suite and the plan's feature command miss them. | List them in T064. |
| L3 | LOW | `tasks.md` T044 | Marked [P] beside T041, but both edit `package.json`, against the list's own rule. | Remove [P]. |
| L4 | LOW | `tasks.md` T001, T015, T031, T057 | T001 says five contract files and names four. T015 sits under "Tests first". T031 omits `reports-request-id.test.ts`. T057 omits F-013's `building-blocks-ui.md` from CR-F027-05. | Tidy. |
| L5 | LOW | `plan.md:4,18,177`; `spec.md` "Gate status"; `test-strategy.md` ids and T-FLT-04 | Plan says SCH-01 to SCH-05 (now SCH-06). Spec ends "G2: not approved". The strategy repeats T-FLT-07, and T-FLT-04 still says "non-`general` class". | Correct at the next revision; T069 already lists the id. |
| L6 | LOW | `S/traceability.md` | The committed copy says `tasks.md` is missing. The check itself passes (below). | Regenerate before G4. |
| L7 | LOW | spec "Terms used"; `governance/harness/glossary.yaml` | No reporting term (dashboard, drill-through, board pack, personal view) is in the glossary (**Observed**). The spec marks them Proposed. | Glossary owner to decide. |

**Why none is CRITICAL.** `prompts/analyze-report.md` calls a constitution breach, a requirement with no task, or tasks
that contradict the plan CRITICAL. Every requirement has a task. H4 is the closest: T045 cites T-UI-03, whose definition
in the strategy already includes every plan state, so the requirement is assigned but badly listed and placed. H3 is
partial coverage of requirements that do have tasks. The approver may rate either higher.

## Coverage summary

| Requirement | Has task? | Tasks | Notes |
|---|---|---|---|
| FR-001 to FR-009 | Yes | T026, T028 to T030, T033 to T035, T037, T039, T041 to T043, T061 | FR-002 navigation check missing (M5) |
| FR-010 to FR-012, FR-016 | Yes, partly | T005, T025 to T027, T029, T031 to T033, T038 | Export and pack sweeps missing (H3); probe (M3) |
| FR-013 to FR-015 | Yes | T004 to T006, T022, T023, T031, T032, T036, T037 | `leftOut` check (H3, M4) |
| FR-017 to FR-020 | Yes | T046 to T051 | M1 |
| FR-021 to FR-023 | Yes | T052 to T057 | M7 |
| FR-024, FR-025 | Yes, partly | T039, T040, T042 to T045, T051, T057 | Pictures (H4) |
| FR-026 to FR-028, FR-030 | Yes | T058 to T063 | — |
| FR-029, FR-031 to FR-037 | Yes | T001, T005, T007, T022 to T024, T047, T065, T068 | — |
| FR-038 to FR-041 | Yes | T016 to T021 | M2, H5 |
| FR-042 to FR-047 | Yes | T008 to T015 | H5 |
| FR-048, FR-049 | Yes | T027, T028, T032, T037, T039, T041, T042, T046 | — |
| NFR-001 to NFR-005 | Yes | T005, T018, T021, T039, T063 to T065 | — |

Requirements without tasks: **none**. Success criteria: SC-001 to SC-014 all map to test tasks; SC-001, SC-003 and SC-004
only in part (H3).

`check_traceability.py --feature 027 --stage tasks`: **Observed** TRACEABILITY PASSED. Requirements without tasks: none.
Tasks without trace IDs: none. IDs in tasks not in spec: none.

## Constitution alignment

No MUST is breached. Points to watch: **P10** (L1, M3), **P21** (H4), **P7** (H3: the access rule on exported files is
built but not swept by a test). **P5** stays open until a person lints (DEC-F027-11). **P12** is waived to the
end-to-end pass (WVR-PERF-01).

## Registers (B07 rule 5)

SYS-006, SYS-008, SYS-010 and SYS-011 are in the catalogue. Every GTE control in the Constitution Check is in the gate
catalogue. The plan lists no direct call, and T037 tests that. Glossary: L7.

## Unmapped tasks

None. T066 and T069 are record tasks with trace IDs. (T003 was removed.)

## Metrics

| Metric | Value |
|---|---|
| Requirements (49 FR, 5 NFR) | 54 |
| Success criteria | 14 |
| Tasks | 71 (69, less T003, plus T070 to T072; 69 accepted as for F-025, not split) |
| Coverage (requirements with at least one task) | 100% |
| Ambiguities | 3 (M1, M6, M7) |
| Duplications | 1 (T-FLT-07, handled in `tasks.md`) |
| Critical issues | 0 |

## Next actions

1. A person decides G4. At the code gate, apply SCH-07 to `spec.md` (open item) and re-approve the plan documents listed in the G4 pack, including the 503 line.
2. A person decides whether H3 and H4 would have been CRITICAL (moot: both are fixed).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `S/spec.md` | G2 record of 2026-12-10 | `ca88d6843ace` |
| `S/plan.md` | G3-approved | `1072cebf59e4` |
| `S/tasks.md` | after tasks feedback 1 | `51ee6336b01b` (hash changes with any later edit; the G4 pack carries the final one) |
| `S/data-model.md` | G3-approved | `f256ae58079e` |
| `S/test-strategy.md` | G3 | `20fcd74635c0` |
| `S/contracts/reports-bff.openapi.yaml` | G3-approved, `getDashboardsAccess` 503 added | `8a893a86ac3e` |
| `S/contracts/dashboards-ui.md` | G3-approved | `4eabd6eb9516` |
| `S/mock-specification.md` | G3 | `145163d393f7` |
| `S/architecture/change-requests.md` | G3 | `8a40b4850fac` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
