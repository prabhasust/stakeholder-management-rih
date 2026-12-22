# Specification Analysis Report — F-045 Policy and consultation watch

**Needs input.** Read-only analysis of `spec.md`, `plan.md` and `tasks.md` (protocol `prompts/analyze-report.md`, skill `speckit-analyze` 2.7.0, role B07). No artefact was edited. Run on 2026-12-18 on branch `sdd/F-045`.

Critical Issues Count: 0

Findings are marked **Observed** (checked in this session) or **Inferred** (reasoned from the text).

## Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | tasks.md T083, T103; test-strategy.md T-SRC-01; spec.md US4-5, FR-014; G3.yaml notes | US4-5 and FR-014 say that the job's refusal of an unapproved source is an audit record with **who, when and what**. The G3 ruling says: "The entry carries who (the service identity), when and what." T083 / T-SRC-01 checks only target, operation, outcome and reason, and T103 says the line has "target, operation, outcome and reason **only**". As written, that rule would fail the who/when check the ruling requires. **Observed** (text). | Change T083 (and the T-SRC-01 row) to check that the operational-log line names the watch read's service identity and the time. Remove "only" from T103, or reword it as "no payload, no receipt id, no grant". |
| G1 | Coverage gap | HIGH | tasks.md H1, T002(c), T046, T094, T098; G3.yaml notes; git | G3 records OI-F045-SVC as approved: the Catalogue SYS-006 `acts_as` lists the policy watch read in base commit `19ea4778f`. That commit is **not** an ancestor of `sdd/F-045` (**Observed**: `git merge-base --is-ancestor` says not merged; the Catalogue on this branch has no "policy watch" text). The tasks still treat OI-F045-SVC as open (H1). No task brings the base in. Without it, the started system leaves the job unregistered. T046, T094 and T098 could then only show the "not registered" path. That would make FR-016 and SC-006 (showcase step 14 end to end) a P10 gap ("a part that works only when a test wires it by hand"). | Before T001, add a step to update `sdd/F-045` from the base that contains `19ea4778f`: a driver or human action, or an explicit task. Update H1 to "done at G3 (commit 19ea4778f)". Make T046, T094 and T098 prove the registered path through `startSystem()`, keeping the not-registered path as a negative case with a test Catalogue fixture. |
| G2 | Coverage gap | HIGH | G3.yaml notes; privacy-assessment.md §6; plan.md P6, P8 rows | The G3 notes tell the next stage to "Fill in privacy-assessment.md §6 from these answers, citing DEC-F045-P03-CON16. Mark the G3 conditions P6 (OI-F045-SVC, DEC-F045-03) and P8 (P-03) as met, citing commit 19ea4778f, once the base is merged." No task does this (**Observed**: `tasks.md` has no mention of `privacy-assessment`, `DEC-F045-P03` or `19ea4778`). Threat L6 (REG-004 / DC-09) also stays without a recorded closure. | Add a task after the base update. It fills in privacy-assessment.md §6 (REG-004 / DC-09 "Not applicable", data classes accepted, P-01 accepted and re-reviewed at G5), records P6 and P8 as met with the citation, and lists both files under "Plan documents updated" for re-approval at G5. |
| G3 | Coverage gap | HIGH | G3.yaml notes; tasks.md T109, H4, Rules ("do not edit contracts/") | The G3 ruling says: "The Spectral lint is a G5 entry condition and needs a person. The tasks stage adds a task for its fixes." No task applies the lint fixes. T109 and H4 only record lint as not run. A fix would change `contracts/policy-watch-bff.openapi.yaml`, which the task rules forbid because G3 hashes it. That leaves no path at all. | Add a task after H4: apply what the Spectral run finds in the contract under a named change request, re-run T-CTR-01, and list the contract in "Plan documents updated" for re-approval of G3 at G5. Say in the rules that this task is the one exception. |
| G4 | Coverage gap | MEDIUM | spec.md FR-014; data-model.md §7 row "Watch item stored or updated"; tasks.md T019, T036, T039 | FR-014 says that every watch item stored MUST be audited (who = service identity). Data-model §7 meets this with the store's change history (`watchItemStored`, who = `MOCK-RECORDS-POLICY-WATCH-PERSONA`). No task checks it: T019 covers "every write door" only (the job is not a door), and T039 checks "0 access-log entries by the job". **Inferred**: this part of FR-014 can be built without any test noticing. | Extend T036 or T039 to check one change-history entry per stored or updated watch item, with the persona as who, the time, and `watchItemStored`. Make the "0 access-log entries" check explicitly about F-006 access-log writes. |
| G5 | Coverage gap | MEDIUM | spec.md FR-001 ("on the interval set in a setting"); tasks.md T013, T046 | No test checks that the job's schedule comes from `policyWatch.readIntervalDays`. T013 checks the setting definition only, and T046 registers the job with no schedule check. | Add to T039 or T046: with the test clock, a setting of 2 days runs the job after 2 days and not after 1. A missing setting stores nothing (fail closed). |
| I2 | Inconsistency | MEDIUM | tasks.md Format line; tasks T003, T004, T011, T013, T015, T017, T048, T066, T068, T100; test-strategy.md | tasks.md says "Test ids `T-XXX-nn` are rows of `test-strategy.md`; the row is the pass condition", but 9 ids have no row: T-CTR-02, T-CALL-01, T-SET-01, T-PROB-01, T-HARNESS-01, T-NAV-01, T-SLOT-01, T-RCP-UNIT-01 and T-KBD-01 (**Observed**). The pass conditions exist only in the task text. | Add the 9 rows to `test-strategy.md` (not hashed by G3), or change the Format line to say that the task text is the pass condition for these ids. |
| I3 | Inconsistency | MEDIUM | spec.md FR-010, US3-1, US3-4, OI-F045-SVC row, header; plan.md DEC-F045-07, DEC-F045-08 | The spec (G2) says a receipt status is refreshed "each time a user opens it (or the watch list row that shows it)" and that the receipt identifier is shown. The plan (G3) caps CON-16 calls at 10 per list request, shows `not_checked` past the cap, and shows the identifier only to Q4 roles. The spec also still says OI-F045-SVC is open ("the plan gate will not pass while it is open"), and its header still says "for review at G2". These narrowings are recorded rulings (plan feedback 1 ruling 2) and restrict rather than widen, but A4 rule 1 puts the spec above the plan. | Record in `G4.yaml` that DEC-F045-07 and DEC-F045-08 narrow FR-010 and US3-1, or raise a spec change request so that the spec text matches. No task change is needed. |
| L1 | Terminology drift | LOW | tasks.md T026, T032 ("SYN SEED-02", "SYN SEED-03"), T058, T072 ("NFR PERF-10"), T100, T101 ("NFR UX-01", "NFR UX-05"), T102 ("NFR PERF-02"), T056 ("BRU-010"; spec uses BRU-10) | IDs are written without the hyphen or with the wrong form, so `check_traceability.py` cannot see them (**Observed**: they do not appear in its output). | Write them as `SYN-SEED-02`, `NFR-PERF-10`, `NFR-UX-01`, `BRU-10`, and so on. |
| L2 | Inconsistency | LOW | tasks.md T013 tag; Coverage table row FR-011 | T013 (the read interval and other settings) is tagged FR-003, but the interval belongs to FR-001. The coverage table lists T106 (the run book) as a build task for FR-011. | Tag T013 with FR-001. List only T077 / "no lodge operation" for FR-011. |
| L3 | Inconsistency | LOW | tasks.md T058; nfr-verification-plan.md store-call budgets | T058 gives the `decideSuggestion` budget as "13 or 11". The NFR plan also gives 14 on a lost race, which archives the link just made. | Add the lost-race case (14) to T058. |
| L4 | Underspecification | LOW | spec.md edge case "consultation already closed when first read"; tasks.md | No task checks that a consultation first published as a policy item and already closed when first read is listed as a policy item only. | Add one case to T041 or T037. |
| L5 | Constitution (P10 reporting) | LOW | tasks.md T028, T102, T104 | These tests check things that already hold, or that hold by design. Unlike T003, they do not tell the implementer to record that they will not fail first. P10 says such tests are reported as a gap, never as a pass. | Add the T003 wording to them: "say so in the notes instead of claiming a failure". The planted cases are their proof. |

No other findings. Duplication: none found. No placeholders (TODO, ???, `<placeholder>`) were found in the three artefacts.

## Resolution after tasks feedback 1 (re-checked against the edited `tasks.md`)

All 13 findings are addressed in `tasks.md`, `test-strategy.md` and `architecture/change-requests.md`; none remains open as a task gap. I1: T083, T103 and T-SRC-01 now require the service identity and the time. G1: base merged at 7c91569d4a (Catalogue lists the watch read; **Observed** `git merge-base --is-ancestor 19ea4778 HEAD`); H1 done; T046, T094 and T098 prove the registered path through `startSystem()`, with "not registered" as a fixture negative case. G2: T112. G3: T113 and CR-F045-13, the one exception to the contracts freeze. G4: T039 (T-HIST-01). G5: T039 (T-SCHED-01). I2: nine rows added to `test-strategy.md`. I3: raised as SCR-F045-01 in `review/impact.md` and as H8, for spec re-approval at G4. L1 to L5: ids (spelled correctly, then the six that are not in `spec.md`, NFR-PERF-02, NFR-PERF-10, NFR-UX-01, NFR-UX-05, SYN-SEED-02 and SYN-SEED-03, were dropped from the task tags so that `check_traceability.py --feature 045 --stage tasks` reports **Observed** `TRACEABILITY PASSED`), T013 tag, FR-011 row, T058 (14), T041 (T-LIST-07), T028, T102 and T104 wording corrected. The 113-task size is held by the coordinator (H7); the tasks are grouped by story in `tasks.md`.

## Coverage summary

The table is built from tasks.md "Coverage" and the success-criteria mapping. **Observed**: `check_traceability.py --feature 045 --stage tasks` reports `TRACEABILITY PASSED`, "Requirements without tasks: none", "Tasks without trace IDs: none" and "IDs in tasks not in spec: none".

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T006, T007, T009, T011, T012, T036, T039, T040, T043–T046, T071 | Interval schedule untested (G5); registration depends on G1 |
| FR-002 | Yes | T004, T005, T036, T037, T045, T082, T088 | — |
| FR-003 | Yes | T022, T023, T041, T047–T051 | — |
| FR-004 | Yes | T041, T047, T050, T051 | — |
| FR-005 | Yes | T004, T005, T014, T021, T041, T047, T053, T060, T097 | — |
| FR-006 | Yes | T052, T053, T058, T059, T060 | — |
| FR-007 | Yes | T015, T016, T053–T055, T061, T064, T065 | — |
| FR-008 | Yes | T054, T056, T061, T062, T064, T065 | — |
| FR-009 | Yes | T057, T063–T067 | — |
| FR-010 | Yes | T022, T023, T068–T073, T075–T080 | Narrowed by DEC-F045-07, -08 (I3) |
| FR-011 | Yes | T074, T077 | — |
| FR-012 | Yes | T070, T078, T081, T082, T088, T089, T103 | — |
| FR-013 | Yes | T013, T014, T083–T085, T090–T092 | Who/when of the job refusal (I1) |
| FR-014 | Yes | T019, T020, T054, T055, T061, T062, T069, T073, T077, T078 | Watch-item-stored history untested (G4) |
| FR-015 | Yes | T042, T047, T050, T051, T064, T065, T079, T080, T100, T101 | — |
| FR-016 | Yes | T003, T017, T018, T094–T097 | Started-system path depends on G1 |
| FR-017 | Yes | T040, T043, T044, T098, T099 | Started-system path depends on G1 |
| FR-018 | Yes | T024, T028, T031 | — |
| FR-019 | Yes | T026, T032, T033 | — |
| FR-020 | Yes | T027, T029, T034 | — |
| FR-021 | Yes | T027, T034 | — |
| FR-022 | Yes | T025, T030, T032 | — |
| NFR-001 | Yes | T003, T085, T092, T108 | — |
| NFR-002 | Yes | T087, T093, T110 | — |
| NFR-003 | Yes | T004, T005, T086, T093, T105 | — |
| SC-001 | Yes | T041, T053 | — |
| SC-002 | Yes | T039 | — |
| SC-003 | Yes | T081, T082 | — |
| SC-004 | Yes | T021, T096, T097 | — |
| SC-005 | Yes | T074 | — |
| SC-006 | Yes | T098, T099 | Depends on G1 |
| SC-007 | Yes | T025, T027, T034 | — |
| SC-008 | n/a (outcome; a person's) | H5 | Usability walk-through by the product owner, at G5 |

Requirements without a task: **none**.

**Constitution alignment issues**: none that breach a MUST. Each of P1 to P21 was checked against the plan's Constitution Check and the tasks. P6 and P8 were G3 conditions, and the approver recorded their answers in G3.yaml; tasks for them are missing (G1, G2). P10 has the reporting point in L5. P21 is covered by T104 (pictures) and T050, T064 and T079 (named states).

**Unmapped tasks**: none. Every task carries at least one requirement or baseline ID (**Observed**, traceability check).

## Metrics

- Total requirements: 33 (FR-001 to FR-022, NFR-001 to NFR-003, SC-001 to SC-008; SC-008 is an outcome measure carried by a person)
- Total tasks: 113 (T001 to T113), plus 8 human actions (H1 to H8)
- Coverage: 100 % of FR and NFR (25 of 25), and 7 of 7 buildable SC
- Ambiguity count: 1 (FR-014 "watch item stored" audit vs "0 access-log entries", G4)
- Duplication count: 0
- Findings raised in the first pass: High 4 (I1, G1, G2, G3) · Medium 4 (G4, G5, I2, I3) · Low 5 (L1 to L5); all addressed (see "Resolution")
- Critical Issues Count: 0

## Next actions

- No CRITICAL finding, so G4 is not blocked by this analysis. The four HIGH findings come from G3 approval notes that the tasks have not picked up yet. **Recommended**: the tasks author fixes I1, G1, G2 and G3 in `tasks.md` before `/speckit-implement` (re-run `/speckit-tasks` with this report, or edit by hand), and a person brings base commit `19ea4778f` into `sdd/F-045`.
- MEDIUM: G4, G5 and I2 are small additions to existing tasks or `test-strategy.md`. For I3, the approver records it in `G4.yaml` or raises a spec change request.
- LOW: fix when the tasks are next edited.

Would you like concrete remediation edits for the top 8 issues (I1, G1, G2, G3, G4, G5, I2, I3)? None will be applied without your approval.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/045-policy-and-consultation-watch/spec.md` | G2 approved | `1daa23bb656d` |
| `specs/045-policy-and-consultation-watch/plan.md` | G3 approved | `b7f84ba00559` |
| `specs/045-policy-and-consultation-watch/tasks.md` | Draft for G4, after feedback 1 | `82f2c66d022a` |
| `specs/045-policy-and-consultation-watch/test-strategy.md` | G3 pack, rows added at tasks feedback 1 | `e12da25ec389` |
| `specs/045-policy-and-consultation-watch/data-model.md` | G3 approved | `71eeeff73faa` |
| `specs/045-policy-and-consultation-watch/threat-model.md` | G3 approved | `63cf83cdb38d` |
| `specs/045-policy-and-consultation-watch/nfr-verification-plan.md` | G3 pack | `3a8a491ad4bc` |
| `governance/approvals/045-policy-and-consultation-watch/G3.yaml` | 2026-12-18 | (read only) |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `prompts/analyze-report.md` | Unversioned | (read only) |
