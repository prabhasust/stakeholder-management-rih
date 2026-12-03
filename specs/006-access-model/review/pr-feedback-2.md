# pr gate feedback #2

PR feedback 2 (product owner, also tech lead, security lead, architect and compliance owner under WVR-001; also the F-004, F-005, F-007, F-008, F-010 and F-048 owner under WVR-001). Not approved, for one reason: review pass 2 blocking 3 (an Idempotency-Key replay skips the access decision). This is the LAST round. Its scope is narrow, by decision: fix that defect, close what needs no new design, and move the rest out of F-006. Work in the foreground (never a background subagent). Do not start any work not listed here.

Fix, test first:
1. Blocking 3 (FR-008, FR-015, P7). Before any kept reply is replayed, run the caller's access decision against the current settings, on every route that keeps replies (access-report-export-route.ts, server.ts and scope-change-route.ts at least). A refusal is refused and logged as usual; only an allowed caller gets the kept reply, and it is not logged twice. Failing test first: export, remove the role mapping, replay the same key, expect 403 and one refused entry.
2. Verification: type-check, lint and the whole suite pass, apart from the five tests allowed in PR feedback 1 item D (the GEN-009 review record). If tests/unit/records-mock-access-decision.test.ts still imports canSeeRecord, fix the import, not the rule.
3. Decision 20 (Inferred): if a split log entry is re-held in full after a partial write, hold only the unwritten parts. Test first; if the defect is not real, say so with the test.

Close in this round (no new design needed):
4. T085 and T088 for every door except the scope change (moved below), and T111 (the carried-items list). Record the scope-change parts of T085 and T088 under F-049 in implementation-notes.md.

Moved out of F-006, by change request (I accept it as product owner at this gate):
5. Raise CR-F006-04 in change-requests.md: T066, T067, T068, T074, T075, T076, T093, T098 and T121 move to the new feature F-049 "Access settings restore, scope change and impact" (FR-012, FR-013, FR-014, FR-026, FR-031, FR-032 and AM-16, SIM-MCK-17). In tasks.md, change each of those nine boxes from [ ] to [-] and add "(moved to F-049, CR-F006-04)" at the end of the line. Change nothing else in tasks.md.
6. Until F-049 is built, every route for moved work refuses safely: the scope-change route and the settings restore answer 403 (or 501 where the contract allows) with a refusal entry, never a partial change. Add or keep a test for each. Say in the How to read note what is not yet built.
7. T106: mark [-] with "(security scan carried to G7, PR feedback 1 item 8)". The threat-to-test map stays in the notes.

Decided (G5-pack section 5):
- 1, 2, 3, 4, 12, 13, 15: keep the proposal.
- 5: ADR-001 to ADR-006 are accepted at this gate; mark them accepted.
- 6, 7, 9, 10, 11, 19, 21, 22: carried to F-049 with the proposal as the starting decision (6: hub table with an ADR; 7: F-006 rules take the next free ids; 9: derive moveStatus in the BFF; 10: impactTotals by G3 CR; 11: change F-005's two tests with T121; 19: add the two store columns; 21: re-read settings per run reset; 22: move the adapter's shared code to packages/).
- 8: CR-F006-03 condition 2 means "every F-005 and F-048 test passes unchanged since the tasks gate". The planned F-005 test edits of T031 (d) meet it. Record this in change-requests.md.
- 14: drop nextCursor when the page dropped a hit; test it.
- 16: follow the contract (404).
- 17: ADR and G3 change request before any sandbox run; carried.
- 18: correct the generator for EV-008, EV-011 and the export in this round only if it is a generator fix with no contract change; otherwise carry to F-049.

No commits (the coordinator commits). Run build, test, lint, type-check, check_residency.py, check_graph_scopes.py and check_traceability.py for 006 (FR-012, FR-013, FR-014, FR-026, FR-031 and FR-032 may show as partly covered, carrier F-049), and refresh the G5 and G6 packs.
