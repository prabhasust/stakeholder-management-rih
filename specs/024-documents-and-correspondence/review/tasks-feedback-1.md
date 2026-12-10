# tasks gate feedback #1

G4 (tasks) returned for one revision for F-024 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026.

Blocking (review pass 1): T097 takes the pictures at 1280 x 800, so nothing is captured in the 768 to 1199 px tablet range (FS 9.7). Use 1024 x 768 as plan.md, TS-28 and T094 say, so SC-012 and FR-026 have tablet evidence.

Also fix (Worth fixing of the review):
1. T083 and T037: no hand-written data. Add pack cases (DOC-EDIT-BAD-URL cases and a 501-document case) with answer-key entries, and have the tests read them.
2. Fix the task references: T040 asserts editAddress at T083 (not T081); T043 says null until T084 (not T083).
3. T077: add the topics list: each non-administrator persona changing a topic through the F-014 reference door gets 403 and the list is unchanged (FR-008, SC-006).
4. Header and T105: state that the G3 record accepted DEC-F024-01 to -04, -06, -09, -10 and -14, so the G5 pack does not report them as open.
5. Give the glossary item in plan.md a new open-item number (OI-F024-09 is used twice); update T099 and T105.
6. Re-run analysis.md after the fixes so it shows 0 critical.
7. T103 records a named reviewer check of the reading level of M-01 to M-27 (NFR-002).
8. T060: mark the NFR-AVL-11 citation as in part (Q6, no queue).

Accepted: 106 tasks, above the cap of 40, as F-023 was: the phases are ordered by story and each task is traced, for 15 operations, 7 screens and 6 change requests.
