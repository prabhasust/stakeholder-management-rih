# pr gate feedback #1

PR feedback 1 (product owner, also architect, tech lead and security lead under WVR-001). Not approved. Fix blocking items 1 to 4 test first; item 5 is decided here. Then re-run every check and refresh the G6 pack.

1. Move across scopes, timed-out DELETE that SharePoint applied (pr-review.md blocking 1; FR-006, SC-004, threat D-02). A file must never end in no reachable place without an IncompleteMove.
   a. Mock first: add a fault that applies a write and then delays its reply past the attempt limit (as real SharePoint does, Story 6 scenario 2). Keep T-FLT-02's "a repeat leaves one file".
   b. Failing test: time out the DELETE after it was applied; expect moved, or a held IncompleteMove (holdState held_unreachable). Never a bare bad_data.
   c. Fix: in the remove step, once this call has sent a DELETE, a 404 on the guard's re-read means "removed": record remove_old_item and promote. The journal, not a 404 alone, decides (FR-006).
   d. Same class: a timed-out copyItem is repeated only after looking in _srih-move again (findStaged), with a test.
   e. documents-gateway.ts lines 209-211: send the security event and raise the alert separately, catch and log each failure, and always return the connector result with its IncompleteMove journal. Test that a failing event sender still returns the journal and still raises the alert.
2. T097 (C2): a failed list-item fields update must not skip the label. Validate kept fields against ListItemFields before any call; still call applyLabels when the fields update fails; report stored_label_not_applied when the label fails (FR-035, FR-010, SC-013). Test first.
3. T096 (C1): add the case that a kept field that is not text, number or true/false is dropped and named; see it fail with the drop removed; record the run (P10). The behaviour is accepted as built.
4. T098 (C3): npm run probe runs the four document doors (probeDocumentDoors), so a document leak fails the probe (FR-019, US7 scenario 12). Test first. The probe may still report incomplete for F-043's untested doors and the missing canary list; a document door that leaks must fail it.
5. Spectral (sandbox-handoff item 1): decided. Spectral is not installed and adding it is a new dependency; the lint of the three contract files moves to G7 with the product CI (H-item for the tech lead). Record the new deadline in implementation-notes.md and the G6 pack.

Also fix in this round (small, not blockers):
- retryCount: carry the real count out of retryConnectorCall / repeatStep into the diagnostic and failureResult, as F-005 does, with a test.
- T099 (C4): extend the connector audit test to check the SYS-010 applyLabels events end to end.
- T100 (C5): run T-SET-03 five times alone and in the full suite; record the cause of the 1-in-4 failure, and fix it if it is F-007's.
- quick-xor-hash.ts header: say what the hash is really used for (store-once same-bytes check).
- document-store-connector.ts line 85 formatting; implementation-notes.md line 3 status and section 4a T080 note (G02-F007-01 is decided and built).
- RD-03/RD-04: give the reasons for the long files and functions in the "How to read this change" note; no split required in this round.

Accepted as built: assumed defaults Q1, Q3 to Q8 in pr-review.md; G3 re-approval of plan.md (DS-01 to DS-10, spec hash) and document-store-graph.openapi.yaml 1.1.0 (additive); CR-F007-01 and CR-F007-02 schema changes; bundled WIP commits (the coordinator commits); security scan carried to G7.

No commits (the coordinator commits). Run build, test, lint, type-check, npm run probe, check_residency.py, check_graph_scopes.py and check_traceability.py for 007.
