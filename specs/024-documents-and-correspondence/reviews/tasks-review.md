# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Relied on: G3 record for F-024 (`governance/approvals/024-documents-and-correspondence/G3.yaml`). I did not run the G4 check, since it is the gate under review. I re-read `tasks.md`, `analysis.md` and `review/tasks-feedback-1.md` and checked each earlier finding with grep. I did not run tests, because none exist yet at this gate.

## Earlier findings (pass 1)
| Finding | Status |
|---|---|
| Blocking: T097 viewport 1280 × 800 | **Fixed.** T097 (line 206) now says 1440 × 900, 1024 × 768 and 390 × 844. It also corrects `document-screens-ui.md` line 106 at implement time and T105 lists that file. The "1280" now remains only in the contract file line 106 (to be corrected by T097, as the plan-document rule allows) and in the history text of the review and analysis files. |
| H1 / T083, T037 hand-written data | **Fixed.** T015 adds `DOC-EDIT-BAD-URL-HTTP/-JS/-HOST/-NOTURL` and `DOC-CAP-501`. T019 generates them. The answer-key table (lines 83–84) has entries. T037 and T083 read them from the key. |
| T040 / T043 references | **Fixed.** T040 says T083, T043 says T084. |
| T077 topics refusal | **Fixed.** T077 adds a 403 case for each non-administrator persona changing a topic, with the list unchanged. |
| Header and T105: G3 acceptance | **Fixed.** Header line 17 "Accepted at G3". T105 carries OI-F024-01 to -12 only. |
| OI-F024-09 used twice | **Fixed in `plan.md`** (line 392 is now OI-F024-12). The old number remains in a second file, see below. |
| `analysis.md` critical count | **Fixed.** It shows 0 critical, with a resolution section. |
| NFR-002 reading level | **Fixed.** T103 records a named reviewer's check of M-01 to M-27. |
| T060 NFR-AVL-11 | **Fixed.** Marked "in part: Q6, no queue; OI-F024-08". |

## Blocking
None.

## Worth fixing
- `checklists/open-items.md` line 29 still numbers the glossary item OI-F024-09, while line 14 and `plan.md` use -09 for the sandbox malware check, and `plan.md` now uses -12 for the glossary. The duplicate this round removed from `plan.md` survives in this file. Fix: renumber line 29 to OI-F024-12. This is a plan-folder edit and falls under the stale-approval rule. It does not change what is built, so it is not blocking.
- The new pack cases (`DOC-EDIT-BAD-URL-*`, `DOC-CAP-501`) are added by the task list, not listed in `data-model.md` §11. T015 says they use the "at least" wording of FR-027. T105 or T102 should note the §11 addition in `implementation-notes.md` so the G5 pack shows them.

## Assumed defaults for the approver
| Item | Default |
|---|---|
| 106 tasks, above the cap of 40 | Accepted by the coordinator in feedback #1, as for F-023. |
| Test-first, cross-door tests T027–T033 expected to fail until T091 | Stated in the file; approver confirms by approving. |

## Checked and found sound
- Test-first order holds, with T001 first (P5). Every requirement has a test task and a build task (analysis coverage table; traceability script reported passing).
- Tests assert observable behaviour, and refusals are paired with grants (T008, T058, T070, T077, T088).
- Fault modes, request ids and sandbox hand-off (T099) are covered. Synthetic data only. Q6 (no queue) is respected.
- No task writes a human-owned file, sets a connector to live, deploys or touches `.github/`.
