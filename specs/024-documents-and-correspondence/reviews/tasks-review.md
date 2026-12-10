# Independent review: tasks gate

Pass: 1

Blocking findings: 1

Relied on: G3 record for F-024 (`governance/approvals/024-documents-and-correspondence/G3.yaml`) exists. I did not run the G4 check, since it is the gate under review. Reviewed `tasks.md` and `analysis.md` against `plan.md`, `test-strategy.md`, E05 and `prompts/author-self-check.md`. I read the files and ran greps. I did not run tests, because none exist yet at this gate.

## Blocking
- `tasks.md` T097 (line 203): the screenshots are taken at 1440 × 900, **1280 × 800** and 390 × 844. `plan.md` line 307, `test-strategy.md` TS-28 and T094 all say **1024 × 768**. At 1280 px nothing is captured in the 768–1199 px tablet range (FS 9.7), so SC-012 and FR-026 would pass without that evidence. I confirmed this by grep. The cause is `contracts/document-screens-ui.md` line 106, which says 1280 × 800 while also saying "tested at 1024 × 768". This is the analysis report's C1, and it leaves the report at "Blocked". Fix: change T097 to 1024 × 768 and edit `analysis.md` so it records C1 as fixed. Have T097 or T102 correct `document-screens-ui.md` line 106 and list it as an updated plan document. T102 already names that file.

## Worth fixing
- T083 (line 181) and T037 (line 111): the tests build bad-`url` copies of a seeded row and a 501-document set inside the test. This contradicts the file's own "No hand-written data" rule (line 29). `analysis.md` H1 raises it. Either add pack cases (`DOC-EDIT-BAD-URL-*`, a 501-document case) with answer-key entries, or the approver records the exception. The approver must choose one. It is not blocking because the plan (TS-20) prescribes the current approach and the checks are boundary and negative cases.
- T040 (line 114) says `editAddress` is asserted at "T081". The test is T083, because T081 is the tags browser test. T043 (line 117) says `editAddress` stays null "until T083", but the build task is T084. Fix both references.
- T077 (line 170) tests the 403 for the three `documents.*` keys only. FR-008 and SC-006 also require that other users cannot change the topics list. Add a case: each non-administrator persona changing a topic through F-014's reference door gets 403 and the list is unchanged. (`analysis.md` M4.)
- Header lines 16 and 18 and T105 treat DEC-F024-01 to -04, -06, -09, -10 and -14 as undecided, although the G3 record accepted them. This can make the G5 pack report accepted decisions as open. State the G3 acceptance in the header. (`analysis.md` M2.)
- `plan.md` lines 390 and 392 both use OI-F024-09, once for the sandbox malware check and once for glossary terms. T099 and T105 depend on it. Give the glossary item a new number. This is a plan edit, so it falls under the stale-approval rule. (`analysis.md` M3.)
- `analysis.md` is headed "Blocked" with a critical count of 1. After the T097 fix it must be re-run or re-stated so the report shows 0 critical.
- The task count is 106, against a cap of 40 that F-023 accepted. The tasks file states this. The approver decides. The phases are ordered by story and each task is traced, so I judge the size acceptable for 15 operations, 7 screens and 6 change requests.
- NFR-002 (reading level) has no measure. T034 checks message structure only. Have T103 record a named reviewer's check of M-01 to M-27. (`analysis.md` L1.)
- T060 cites NFR-AVL-11. Q6 chose not to hold uploads, and IT-122 is covered only in part. Mark the citation "in part" so the G5 traceability does not overstate it.

## Checked and found sound
- Test-first order holds. Each build task follows its failing-test task. The cross-door tests T027–T033 are explicitly expected to fail until T091, and the file says so. T001 is the first task (P5).
- Every requirement (30 FR, 3 NFR, 12 SC) has a test task and a build task in the coverage table. `analysis.md` reports the traceability script passing.
- No task writes a human-owned file. Contract, plan and architecture edits (T001, T003, T046, T102) are named as updated plan documents, and the stale-approval note covers them.
- Tests assert observable behaviour: statuses, bodies, counts, byte equality, refusal bodies identical to a random id's. Refusals and grants are paired (T008, T058, T070, T077, T088). Answer-key replay (T033) fails on a count of 0. Import-scan and answer-key isolation tests are proved on a planted case first.
- Fault coverage: all five fault modes appear for the record store, document store and labels (T005, T006, T030, T060). Request ids and no content in logs are covered (T032). Sandbox-only items are handed to a person (T099).
- Synthetic data only. Pack counts, determinism and the footer are tested at T015. Q6 (no queue) is respected and `already_stored`/`document_removed` are covered (T061).
- Carried G3 items 1–3 map to T003, T061 and T001.
- No task sets a connector to live, deploys, or touches `.github/`.
