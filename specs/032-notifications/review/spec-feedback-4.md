# spec gate feedback #4

Fix the blocking finding in the independent review (`specs/032-notifications/reviews/spec-review.md`). It is mechanical. Regenerate the G2 pack after the last spec edit, and make these changes:

1. `governance/packs/032-notifications/G2-pack.md`, section 1: replace the SHA-256 values with the current file hashes.
   - Spec: the pack has `2c716c87…`, and the file is `fcc826141a25…`.
   - Checklist: the pack has `b0bc63f3…`, and the file is `3747aaa828e8…`.
   - Clarifications: the pack has `7c282996…`, and the file is `885e9a2bf9ba…`.
   - Recompute all of them with `sha256sum` after your final edit. Do not copy these values.
2. `G2-pack.md`, assumed-defaults table: replace the A-03 "Consulted users" row. It now says "They get nothing", which contradicts the spec. The new row should say that consulted users are recipients under the same rules as informed users (FS-COM-02). They get an in-hub entry only for a record they may open. They get a Teams message only when the stored "Teams allowed" is yes. Muting follows Q4.
3. `G2-pack.md`, header and history: change "revision 3, after spec feedback 2" to cover spec feedback 3. Add a spec feedback 3 entry covering these points:
   - A-03 and FS-COM-02.
   - FR-046, with F-032 wiring the "set to no" step in F-006's change path.
   - The FR-041 and Story 5 scenario 13 ring-fencing case.
   - The FR-002 timing for reminders.
4. `G2-pack.md`, section 3: change FS-COM-02 from "Covered in part" to "Covered", to match the spec.
5. `G2-pack.md`, section 2: re-count the acceptance scenarios, which still say 91. Add Story 1 scenarios 9 and 10 and Story 5 scenario 13. Check the other totals too.
6. `specs/032-notifications/spec.md`: make these small fixes from the review's "Worth fixing" list, then recompute the hashes in step 1.
   - Line 5 and "Sources used" (lines 642 to 644): mention spec feedback 3.
   - Coverage row "FS-ACC-01 to FS-ACC-05": add Story 5 scenario 13.
   - Story 1 scenario 9: replace "has Teams allowed for commitment reminders" with "has not muted Teams for commitment reminders, and the stored Teams allowed is yes".
   - FR-046: add one sentence saying the plan lists the G3 change request and ADR for the F-006 change-path change.
7. Do not edit any human-owned file. Do not reopen any ruling.

Rejected by the coordinator under DLG-001 (the cloud draft accepted as written; most restrictive option).
Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
