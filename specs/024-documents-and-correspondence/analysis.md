Ready for review

# Specification Analysis Report — F-024 Documents and correspondence

Stage: analyze (read-only). Inputs: `spec.md` `db7bce26723d`, `plan.md` `854405fe181f`, `tasks.md` `d67d5a587fc3`,
constitution 1.6.0 `b181f3125d7d`. G3 check **Observed** passed (`check_gate.py --feature 024 --gate G3`). The plan
documents named by the G3 record match their recorded hashes (**Observed**). `check-prerequisites.sh` could not be run
in this session (not executable, and running it through `bash` needed an approval this session did not have). The
feature folder was read directly instead; spec, plan and tasks are all present.

Severity rule (`prompts/analyze-report.md`): CRITICAL = violates the constitution, a requirement has no task, or tasks
contradict the plan.

Critical Issues Count: 0 (was 1 at the first pass; see "Resolution after G4 feedback #1")

## Findings (first pass)

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Inconsistency (tasks vs plan) | CRITICAL | tasks.md T097 (l. 203); plan.md "Screens and the design foundation" (l. 307); contracts/document-screens-ui.md l. 106; test-strategy.md TS-28; tasks.md T094 | T097 takes the screenshots at **1440 × 900, 1280 × 800 and 390 × 844**. The plan lists **1440 × 900, 1024 × 768 and 390 × 844**, and so do TS-28 and T094. At 1280 px the page is in the desktop range (≥ 1200 px), so no picture is taken in the FS 9.7 tablet range (768 to 1199 px). Under P21, the screenshots must be taken at the viewports the plan lists, and "a check on a screen is not moved to another size". The cause is the G3-approved UI contract, which itself says "1280 × 800" while noting "768 to 1199 tested at 1024 × 768". | Change T097 to 1024 × 768, to match the plan, TS-28 and T094. Have T097 or T102 correct `document-screens-ui.md` l. 106 and list that file as an updated plan document (stale-approval rule in AGENTS.md). Then run analyze again. |
| H1 | Constitution / brief alignment (test data) | HIGH | tasks.md T083 (l. 181); test-strategy.md TS-20; tasks.md T037 (l. 111); tasks.md "No hand-written data" rule (l. 29) | T083 builds its bad-`url` cases (`http:`, `javascript:`, another host, not a URL) by changing a copy of a seeded `.docx` row inside the test, and types the expected `editAddress: null` into the test. T037 tests the cap with "501 documents", but the Local pack has about 80. Both break the tasks' own "no hand-written data" rule and the F-024 brief ("never write test data by hand"), and come close to P10 ("not from … a made-up record"). Not graded CRITICAL: the plan (TS-20) prescribes this exactly, G3 feedback asked for it, and both are negative or boundary checks rather than checks of seeded-record results. | **Proposal**: add pack cases (e.g. `DOC-EDIT-BAD-URL-*`, and a cap case or a generator option for 501 documents) with answer-key entries under FR-027 item 7/12. Otherwise the G4 approver records that test-built negative inputs are accepted for T083 and T037. |
| M1 | Inconsistency (cross-reference) | MEDIUM | tasks.md T040 (l. 114) | T040 says `editAddress` and `actions.editInMicrosoft365` "are asserted at **T081**". T081 is the UI-04 tags browser test. T043 (l. 117) and "Dependencies and order" (l. 222) both say **T083**. | Correct the reference to T083. |
| M2 | Inconsistency (decision status) | MEDIUM | tasks.md "Base, decisions and carried items" (l. 16, 19); T105 (l. 211); G3.yaml notes; plan.md "Decisions and waivers" | The G3 record says "DEC-F024-01 to -06, -09, -10, -12 to -14 as proposed", i.e. accepted at G3. Tasks treat only -05, -07, -08, -11, -12 and -13 as decided. They say CR statuses "stay Proposed until a person records them", and T105 carries "DEC statuses still Open" into the G5 pack. The G5 pack could then report approved change requests (and the merged-feature edits they allow in T009–T014 and T046–T050) as open. | Add the G3 acceptance of DEC-F024-01 to -06, -09, -10 and -12 to -14 to the tasks header. T105 then carries only items still open (OI-F024-*). ADR and CR file statuses stay for people to update. |
| M3 | Duplication (identifier) | MEDIUM | plan.md "Decisions and waivers" (l. 390, l. 392); tasks.md l. 18, T099, T105 | `OI-F024-09` is used twice in the plan: for the sandbox malware-detection check and for the proposed glossary terms. Tasks use -09 for the sandbox item, and T105's "OI-F024-01 to -11" leaves it unclear whether the glossary item is carried. | Give the glossary item a free number (e.g. OI-F024-12) in the plan. T105 then names the full range. |
| M4 | Coverage gap (SC-006) | MEDIUM | spec FR-008, SC-006; tasks.md T077 (l. 170) | FR-008 makes the topic list a setting that only the hub administrator may change, and SC-006 requires that "0 settings changes by other users succeed". T077 checks the 403 for the three `documents.*` keys only. For topics it checks just that an administrator's change applies next. The refusal for other users depends on F-014's reference doors (configuration class, **Observed** `register-reference-doors.ts:10`), and no F-024 test exercises it. | Add to T077: a topic change by each other persona through F-014's reference door gives 403, with the list unchanged. |
| L1 | Ambiguity (measurability) | LOW | spec NFR-002 ("about a Year 8 reading level"); nfr-verification-plan.md NFR-002 row; tasks T034, T103 | No task measures reading level. T034 checks only message structure (what happened, what to do next), and the NFR plan's method is "message table reviewed". | Have T103 record the review of M-01 to M-27 with a reviewer named, or a readability score, as **Observed** evidence. |
| L2 | Coverage (deferred measure) | LOW | spec NFR-001, SC-009; tasks T054, T103 | Only quick speed checks run in this feature. The 95% measure is deferred to the end-to-end pass under WVR-PERF-01 (DEC-F024-11). This is documented and waived, not a gap, but SC-009 is not met inside F-024. | No change. The G5 pack keeps SC-009 as "deferred", not passed (T103 already says so). |
| L3 | Traceability wording | LOW | tasks.md T060 (l. 141) | T060 cites NFR-AVL-11 ("work is not lost"). Q6 (option A) chose against holding the upload, and IT-122 is "covered in part" with a baseline change request pending (OI-F024-08). The citation could read as full coverage. | Note "in part (Q6; OI-F024-08)" in the G5 traceability, or drop the ID from T060. |
| L4 | Terminology drift (IDs) | LOW | tasks.md T008, T014, T056, T071, T076 | Tasks write `BI-015`, `BRU-009`, `BRU-010`, `BRU-011`, where the spec writes `BI-15`, `BRU-09`, `BRU-10`, `BRU-11`. The traceability script accepts both (**Observed** pass), but a person searching for one form misses the other. | Use the spec's form in later notes. |
| L5 | Wording | LOW | plan.md Summary item 3 (l. 34) | "Seven Document columns (parent, retention label, label state, file name, file size, removal)" names six. T005 lists the seven (`parentTable` and `parentRecord` make up "parent"). | No task change; T102 may clarify the as-built text. |
| L6 | Size | LOW | tasks.md l. 7 | 106 tasks, above the cap of 40 that F-023's tasks gate accepted. Tasks state this and leave it to the reviewer. | The approver decides, as at F-023 G4. |

## Coverage summary

All 45 requirements (FR-001 to FR-030, NFR-001 to NFR-003, SC-001 to SC-012) have at least one task. Each FR and NFR
has both a test task and a build task. Source: tasks.md "Coverage", checked against `check_traceability.py --feature 024
--stage tasks` → **TRACEABILITY PASSED** ("Requirements without tasks: none; Tasks without trace IDs: none; IDs in tasks
not in spec: none"), **Observed**.

| Requirement Key | Has Task? | Task IDs (test → build) | Notes |
|---|---|---|---|
| FR-001 | Yes | T008, T023, T033, T056, T058, T067 → T024, T065, T068 | |
| FR-002 | Yes | T005, T056 → T009, T065 | |
| FR-003 | Yes | T006, T023, T047, T056, T057, T059 → T012, T013, T048, T065, T066 | |
| FR-004 | Yes | T023, T057, T067 → T024, T065, T068 | |
| FR-005 | Yes | T006, T021, T030, T060, T061, T067 → T003, T022, T065 | |
| FR-006 | Yes | T032, T041, T052, T062 → T044 | |
| FR-007 | Yes | T005, T023, T067, T078, T081 → T009, T011, T024, T080, T082 | |
| FR-008 | Yes | T023, T063, T076, T077 → T013, T024, T064, T079 | M4: topic refusal for other users |
| FR-009 | Yes | T005, T033, T069, T070, T074 → T009, T010, T072, T073, T075 | |
| FR-010 | Yes | T069, T071, T074 → T072, T073, T075 | |
| FR-011 | Yes | T037, T039, T071 → T042 | |
| FR-012 | Yes | T039, T040, T069, T070 → T043, T072, T073 | |
| FR-013 | Yes | T037, T038, T047, T049 → T042, T048, T050 | |
| FR-014 | Yes | T040, T051 → T043, T053 | |
| FR-015 | Yes | T041, T051, T052 → T044, T053 | |
| FR-016 | Yes | T051, T083, T085 → T084, T086; T099 sandbox | H1 (T083 test-built inputs) |
| FR-017 | Yes | T045 → T046 | |
| FR-018 | Yes | T033, T078, T081, T087, T092 → T080, T082, T091, T093 | |
| FR-019 | Yes | T008, T033, T088, T092 → T091, T093 | |
| FR-020 | Yes | T007, T040, T090, T092 → T014, T043, T091 | |
| FR-021 | Yes | T005, T032, T059, T078, T088, T089, T092 → T009, T010, T065, T066, T080, T091, T093 | Seven-year retention: F-006/F-008 (spec) |
| FR-022 | Yes | T008, T028, T029, T038, T040, T041, T045, T049, T070, T083, T089 → T014, T042, T043, T044 | |
| FR-023 | Yes | T035, T049, T051, T094 → T036, T053 | |
| FR-024 | Yes | T025, T030, T034, T049, T051, T060, T067, T074, T081, T092, T094 → T003, T026, T036, T065 | |
| FR-025 | Yes | T001, T005, T006, T027, T028, T030, T063 → T010–T014, T026, T064 | |
| FR-026 | Yes | T035, T097 → T050, T053, T068, T075, T082, T086, T093, T095, T098 | C1 (T097 viewports) |
| FR-027 | Yes | T015 → T017, T019 | |
| FR-028 | Yes | T016, T033 → T018, T020 | |
| FR-029 | Yes | T015 → T019, T020 | |
| FR-030 | Yes | T015 → T017 | |
| NFR-001 | Yes | T031, T054 → T004; T103 | L2 (95% deferred, WVR-PERF-01) |
| NFR-002 | Yes | T025, T030, T034, T049, T051, T067, T074, T081, T085, T092, T094 → T095 | L1 (reading level) |
| NFR-003 | Yes | T015, T096 → T002, T020; T103 | |
| SC-001 | Yes | T056, T057, T059, T067 | |
| SC-002 | Yes | T060, T061 | |
| SC-003 | Yes | T038, T039, T040, T049, T051 | |
| SC-004 | Yes | T028, T029, T038, T041, T045, T058, T090 | |
| SC-005 | Yes | T070, T071 | |
| SC-006 | Yes | T063, T076, T077, T078 | M4 |
| SC-007 | Yes | T083, T085, T099 (sandbox, a person) | |
| SC-008 | Yes | T078, T087, T088, T089 | |
| SC-009 | Yes | T054 | L2 |
| SC-010 | Yes | T016, T033 | |
| SC-011 | Yes | T001, T005, T006, T027, T096, T106 | |
| SC-012 | Yes | T035, T094, T097 | C1 |

Requirements without tasks: none.

## Constitution alignment

- **P21** (screens are built when they are seen; pictures at the plan's viewports, and no check moved to another size):
  breached by T097 as written. See C1.
- **P10** (answer-key rule; no made-up record): close to the line in T083 and T037. See H1. The plan prescribes this
  and G3 accepted it, so it is reported as HIGH for the approver to decide, not as a breach.
- All other principles: no conflict found. P5 is met by T001 as the first task; P7 by T058, T061 and T029; P12's
  waiver WVR-PERF-01 is recorded (DEC-F024-11); and no task writes a human-owned file.

## Unmapped tasks

None. Every task carries at least one trace ID (**Observed**, traceability check). T002 and T004 are setup tasks,
traced to NFR-003 and NFR-001.

## Metrics

- Total requirements: 45 (30 FR, 3 NFR, 12 SC)
- Total tasks: 106
- Coverage: 100% (45 of 45 with at least one task)
- Ambiguity count: 0 (L1 resolved)
- Duplication count: 0 (M3 resolved)
- Critical Issues Count: 0

## Resolution after G4 feedback #1 (10 Dec 2026)

Findings above are the first-pass findings; each is now resolved in `tasks.md` or `plan.md` (**Inferred**: re-read
after the edits; the traceability script was not re-run in this session).

| ID | Resolution |
|---|---|
| C1 | T097 now uses 1024 × 768; it corrects `document-screens-ui.md` l. 106 and T105 lists that file as an updated plan document. |
| H1 | Pack cases `DOC-EDIT-BAD-URL-HTTP/-JS/-HOST/-NOTURL` and `DOC-CAP-501` added to T015, T018 key minimum and T019; T083 and T037 read them from the answer key. |
| M1 | T040 now says T083; T043 says null until T084. |
| M2 | New "Accepted at G3" row in the tasks header (DEC-F024-01 to -04, -06, -09, -10, -14); T105 carries OI-F024-01 to -12 only. |
| M3 | Glossary item renumbered OI-F024-12 in `plan.md`; tasks header and T105 name -01 to -12. |
| M4 | T077 adds the 403 and unchanged-list check for each non-administrator persona changing a topic through F-014's reference door. |
| L1 | T103 records a named reviewer's reading-level check of M-01 to M-27. |
| L3 | T060 marks NFR-AVL-11 "in part (Q6, no queue; OI-F024-08)". |
| L2, L4, L5, L6 | Unchanged, accepted (L6 accepted by the reviewer at G4 feedback #1). |

## Next actions

1. A person reviews G4. No critical finding remains.
2. LOW items L4 and L5 may wait for T102 and T105.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/024-documents-and-correspondence/spec.md` | re-approved at G3 | `db7bce26723d` |
| `specs/024-documents-and-correspondence/plan.md` | edited (OI-F024-12 renumber) | `44ad5d81f469` |
| `specs/024-documents-and-correspondence/tasks.md` | for G4 (untracked) | `6247570ebf5a` |
| `specs/024-documents-and-correspondence/data-model.md` | G3-approved | `340c199253cc` |
| `specs/024-documents-and-correspondence/research.md` | G3-approved | `952087e56e91` |
| `specs/024-documents-and-correspondence/test-strategy.md` | on this branch | `b9583c54d460` |
| `specs/024-documents-and-correspondence/nfr-verification-plan.md` | on this branch | `f61ba0fd3e69` |
| `specs/024-documents-and-correspondence/contracts/document-screens-ui.md` | G3-approved | `f34479adbf8b` |
| `governance/approvals/024-documents-and-correspondence/G3.yaml` | 2026-12-10 | read in this session |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` (per spec; not re-hashed) |
| `prompts/analyze-report.md` | Unversioned | read in this session |
| `prompts/author-self-check.md` | Tasks and analyze list | `1bc0523273b1` (per tasks; not re-hashed) |
| `services/bff/src/api/register-reference-doors.ts` | merged F-014 | read l. 1–20 in this session |
