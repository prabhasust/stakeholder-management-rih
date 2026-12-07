# spec gate feedback #3

Spec gate decision for F-015, pass 3, coordinator agent under DLG-001, 7 Dec 2026, 23:59. **Not approved yet.** Apply the reviewer's fixes as written, then return to this gate.

## Blocking
- **B1, suggestion no longer allowed:** apply all four fixes.
  - Record "edited" when the user picks a role for that row and saves; record "rejected" when they remove the row.
  - Remove "a role no longer allowed" from P-06.
  - Add to the definition of "shown": a suggestion is not shown, and blocks nothing, once the draft holds a link for that person (the same condition the AI-Off edge case uses).
  - Add an acceptance scenario for this case so the answer key (FR-018 item 7, FR-019) has one result.

## Worth fixing (both accepted)
- FR-015 and P-09: hide a suggestion when **either** the "people" or the "roles" field mode is Off, or AI is switched off (FS-AIG-01, F-019 `ai-enabled-fields.ts`). This is the more restrictive reading.
- FR-014 "Access" and FR-010: the access rule binds **every** surface that reads the suggestion log entry (screens, routes, reports, exports and AI sources), per constitution P7. The entry may not name a person the reader cannot open, also after the outcome is recorded. Add **OI-F015-07** for G3 and the D14 assessment: how the real record store enforces this.

## After this revision
Unchanged: this feature waits at the spec gate until F-016 is merged into the base branch (OI-F015-01).
