Ready for review

# Specification Analysis Report — F-051 Theme across every screen

Stage: analyze (role B07). Read-only for `spec.md`, `plan.md` and `tasks.md`; none was changed.

Artifacts analysed (SHA-256, first 12; **Observed** with `shasum -a 256` in this session):

| File | SHA-256 (12) | Note |
|---|---|---|
| `spec.md` | `4c5c8f30f3dc` | Equals the hash in the G3 pack |
| `plan.md` | `bff9bf7b4f57` | Equals the G3 approval record |
| `tasks.md` | `25730d405986` | 38 tasks (T001 to T038); untracked in git at the start of this stage |
| `test-strategy.md` | `bc3960db731f` | Equals the G3 pack |
| `checklists/open-items.md` | `b35ae6f9b477` | Equals the G3 pack |
| `.specify/memory/constitution.md` | `973481983343` | 1.4.0 |

Checks run in this session (**Observed**):

- `python3 governance/scripts/check_gate.py --feature 051 --gate G3` → `GATE CHECK PASSED` (waiver WVR-001 noted).
- `python3 governance/scripts/check_traceability.py --feature 051 --stage tasks` → `TRACEABILITY PASSED`; requirements without tasks: none; tasks without trace IDs: none; IDs in tasks not in spec: none.
- Task count: 38 (`grep -c` of task lines), within the cap of 40.
- `.specify/scripts/bash/check-prerequisites.sh` was **not run** (the session was refused permission to run it); the feature folder was read directly.

## Findings

CRITICAL means: violates the constitution, a requirement has no task, or tasks contradict the plan. None was found.

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| C1 | HIGH | spec.md FR-025 (L151), NFR-002 (L197), SC-008 (L217); plan.md TS-18 row, Performance table; test-strategy.md TS-18; tasks.md T033 | FR-025 requires a page performance test "for every screen of FR-056", and NFR-002 and SC-008 cover "pages F-051 changes" (every screen). The plan (TS-18) and T033 measure five pages only: the shell, Home, sign-in, the stakeholder list and the person page. Tasks match the plan, so this is a spec-to-plan gap, not a task contradiction. | Tech lead decides at G4: either widen T033 to the route list of T027 (no new task needed), or record that the five pages are the representative set and amend FR-025 and SC-008 wording at the next G2 change. |
| C2 | MEDIUM | plan.md Decisions (DEC-F051-14); open-items.md L38; tasks.md T012, T013 | DEC-F051-14 (counting method for the count read: aggregate as the user, else a capped page walk of 50 pages of 100, 503 above the cap) is due at **G4** with the tech lead, and is still open. T013 records the choice only at build time; T012 tests both methods. | Tech lead records the choice in the G4 approval, so T013 builds one method and T012 tests the chosen one plus the cap. |
| I1 | MEDIUM | tasks.md T001, T003, Dependencies (L172); test-strategy.md TS-01 | T001's contract test also parses token contract 2.1.0 (written in T005) and validates the count-door reply against the operation added to `register-bff.openapi.yaml` in T013. So `families-contracts.test.ts` cannot pass after T003, although T003 names TS-01 and the US2 section's independent test runs it. The Dependencies section does not say this. | Note in `implementation-notes.md` (implementer) that T001's token and count-door parts turn green at T005 and T013; or have the approver accept T001 as staying red until T013. No change to the plan. |
| I2 | MEDIUM | spec.md Edge Cases (L130); tasks.md T014 | The spec says an unavailable Home card read is "429 or 503" and shows F-013's general message for that row. T014 tests 503 only. | Add a 429 case to T014's registry test when it is written (the same one outcome rule). |
| I3 | MEDIUM | tasks.md T008; plan.md "Screens" rows 1, 2, 7 | T008 asserts the sidebar and header "on every route of the Screens table", but sign-in (row 1), access refused (row 2) and hub unavailable (row 7) have no shell, and phase-2 screens are not yet restyled at T008. The assertion as written cannot pass on those rows. | Read T008 as "every route that shows the shell"; the implementer records the excluded rows in `implementation-notes.md`. |
| G1 | MEDIUM | spec.md A-11 (L238, owner coordinator, due G4); tasks.md T027, T028 | A-11 (F-016's interaction screens and F-028's Ask pane merge before F-051 reaches G5) is due at G4 and not yet confirmed. T028 handles both outcomes, so it does not block. | Coordinator confirms or rejects A-11 in the G4 record. |
| A1 | LOW | spec.md FR-045 (L176); tasks.md T005, T018, T031 | FR-045 puts the dark and contrast tokens in phase 1 and "the dark and contrast sets" in phase 2. Tasks set values in T005, take dark and contrast phase-1 screenshots in T018, and complete the sets in T031. Workable, but the spec wording is ambiguous. | Align FR-045 wording at the next spec change ("first values in phase 1; complete and proved in phase 2"). |
| D1 | LOW | tasks.md T031, T035 | Both T031 and T035 write the dark and contrast screenshots of shell-home, sign-in, the stakeholder list and the person page. | T035 reuses T031's images, or T031 drops the screenshot clause. |
| U1 | LOW | spec.md A-09/P-04; tasks.md T014, T015 | T014 tests the hero "Log an interaction" button (shown only with the tile); T015's build text does not name it. | Implementer builds it in T015 (covered by T014's test). |
| P1 | LOW | tasks.md T032, T033; constitution P10 | T032 (accessibility) and T033 (performance) write and run checks and fix findings in one task. The rules section requires a planted bad example where a check can only pass from the start; T032 and T033 do not name one. | Plant one failing example in each (for example an unlabelled button for axe) so the first failing run is recorded as P10 asks. |
| I4 | LOW | spec.md Status (L7), Gate status (L417–419); plan.md header (L3) | Both still say G2 is "to be re-approved"; G3.yaml notes say G2 was re-approved by rebind before G3. | Update the status text at the next spec or plan change. |
| I5 | LOW | spec.md origin table (L23); plan.md Summary (L11) | The origin table does not list SC-011 (present under Success Criteria); the plan Summary cites "SC-010 to SC-020", which includes SC-012, replaced by FR-044. | Align the ranges at the next change. |
| T1 | LOW | spec.md "Terms used"; tasks.md rules (L38); open-items OI-F051-07 | "Home card", "type strip" and "design target" are used as code and test names but are only proposed for the glossary (due G5). | Glossary owner decides OI-F051-07 at G5, as planned. |
| N1 | LOW | tasks.md T001, T005, T007, T009, T013 | Tasks may edit G3-approved contract files of this feature (T001, only to fix a compile fault) and of merged features F-050, F-010, F-013, F-014 (CR-F051-01 to -04). This makes those approvals stale, as `tasks.md` already states. | No change; approver re-approves at G5 under the AGENTS.md stale-approval rule. |

## Coverage summary

Every requirement F-051 keeps has at least one test task before a build task (**Observed**: `check_traceability.py` and the `tasks.md` "Coverage" table read against the spec).

| Requirement key | Has task? | Task IDs | Notes |
|---|---|---|---|
| FR-016, FR-038 | Yes | T008, T009 | |
| FR-021 | Yes | T004–T007, T029, T030 | |
| FR-024 | Yes | T004, T005, T031 | |
| FR-025 | Yes | T032, T033, T035, T036 | Performance part narrower than the spec (C1) |
| FR-026 | Yes | T010, T011, T014, T015, T034 | |
| FR-027 | Yes | T034 | |
| FR-029, FR-030, FR-031 | Yes | T001–T003, T025, T026 | |
| FR-032, FR-033, FR-053 | Yes | T004, T005 | |
| FR-034 | Yes | T006–T009 | |
| FR-035, FR-036 | Yes | T008, T009 | |
| FR-037 | Yes | T010, T011 | |
| FR-039, FR-040, FR-055 | Yes | T014, T015 | |
| FR-041 | Yes | T012–T015, T036 | DEC-F051-14 open (C2) |
| FR-042 | Yes | T014, T015, T036 | |
| FR-043 | Yes | T016, T017, T019–T024, T036 | |
| FR-044 | Yes | T018, T035 | |
| FR-045 | Yes | T018 (stop), task order | |
| FR-046, FR-047, FR-048 | Yes | T004, T005, T008, T009, T030 | |
| FR-049 to FR-052 | Yes | T005–T007, T030 | |
| FR-054 | Yes | T004, T005, T031 | |
| FR-056 | Yes | T016, T017, T019–T028 | |
| FR-057 | Yes | T029, T030 | |
| FR-058 | Yes | T025, T026 | |
| NFR-001 | Yes | T032 | |
| NFR-002 | Yes | T033 | C1 |
| NFR-003 | Yes | T002, T003, T036 | |
| SC-006, SC-013, SC-016 | Yes | T004–T009, T029–T031 | |
| SC-007 | Yes | T032, T036 | |
| SC-008 | Yes | T033 | C1 |
| SC-010 | Yes | T001–T003 | |
| SC-011, SC-017 | Yes | T018, T034, T035 | |
| SC-014, SC-018, SC-019 | Yes | T012–T015, T036 | |
| SC-015 | Yes | T018, task order | |
| SC-020 | Yes | T025, T026 | |

Requirements without tasks: **none**. Moved-out ids (FR-001 to FR-015, FR-017 to FR-020, FR-022, FR-023, FR-028, FR-063 and the listed FS, BRU and NFR ids) appear only in T038's verification-only moved-out check; no task builds them.

**Constitution alignment issues**: none. P1 to P20 checked against the plan's Constitution Check and the tasks: P5 contracts precede code (T001; I1 is an ordering note, not a breach); P6 the count read runs as the signed-in user; P7 refusal shows nothing (T014, T036); P10 test before build in every pair, start-path and probe for the count door (T012, T036; P1 is a LOW evidence note); P15 no new package (inline SVG icons and donut). Open items for later gates (D14 OI-F051-04, REG-004 OI-F051-05 at G5) are tracked, not marked passed.

**Unmapped tasks**: none. T037 traces to P17 and FR-044; T038 to the NFRs and SCs it verifies.

## Metrics

- Total requirements: 52 (36 FR, 3 NFR, 13 SC)
- Total tasks: 38
- Coverage: 100% (52 of 52 have at least one task)
- Ambiguity count: 2 (A1, I3)
- Duplication count: 1 (D1)

Critical Issues Count: 0

## Next actions

- No CRITICAL issue: G4 may be approved. Before or with approval, the tech lead decides **C1** (performance scope) and **C2** (DEC-F051-14); the coordinator answers **G1** (A-11).
- `tasks.md` is untracked in git; commit it (person or sdd driver) before G4 is recorded, so the approval hash matches a committed file.
- MEDIUM items I1, I2, I3 can be carried by the implementer as notes in `implementation-notes.md` without editing `tasks.md`; or edit `tasks.md` by hand before approval if the approver prefers.
- LOW items: spec and plan wording at the next change.

Remediation edits for the top issues (C1, I1, I2, I3) can be drafted on request; none is applied here.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | `4c5c8f30f3dc` |
| `specs/051-design-system-families-for/plan.md` | G3 approved 7 Dec 2026 | `bff9bf7b4f57` |
| `specs/051-design-system-families-for/tasks.md` | 38 tasks | `25730d405986` |
| `specs/051-design-system-families-for/test-strategy.md` | as in G3 | `bc3960db731f` |
| `specs/051-design-system-families-for/checklists/open-items.md` | as in G3 | `b35ae6f9b477` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/approvals/051-design-system-families-for/G3.yaml` | 7 Dec 2026 | `800d04ff2561` |
| `prompts/analyze-report.md` | unversioned | not hashed |
