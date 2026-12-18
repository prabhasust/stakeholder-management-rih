# spec gate feedback #2

Spec gate decision for F-015, pass 2, coordinator agent under DLG-001, 7 Dec 2026, 23:55. **Not approved yet.** Revise `spec.md` for the items below, then return to this gate.

## Blocking findings: decisions
- **B1, saving a draft: option (b), keep F-016's rule.** This is the more restrictive choice, and it keeps the baseline integrity rule FS-DM-01 ("Every link shall carry exactly one role") and F-005's RS-04 unchanged. Option (a) would change an approved integrity rule, which is not a change this gate makes.
  - Every person row needs a role, picked or confirmed, before any save of the interaction, draft or not. This is F-016's rule as built (T047); cite it.
  - A pre-filled AI suggestion is **never** counted as the row's role. Until the user confirms or changes it, the row shows the suggestion with "AI suggested" and the save is refused with F-016's own missing-role sentence.
  - Rewrite Story 4 sc. 4, Story 5 sc. 4, FR-011, FR-014 (remove the "saving the draft for any other reason" sentence) and P-05 to match.
- **B2, link with no role: none is ever created.** Take the reviewer's third choice: a suggested person is held **without a link**.
  - Until a person acts, the suggested person and their suggested role live only in the pending AI Suggestion log entry (FS-AIC-03), which F-020 creates. In this feature's tests the entry is seeded from the answer key.
  - When the user confirms or changes the suggestion, the link is created at that moment with the chosen role, through F-016's save.
  - Key Entities stays "no new field on the link". `link.schema.json` and RS-04 are not changed. Remove any text saying a draft link may have no role; read F-016's `peopleWithoutRole` only as a read-back field, as CR-F016-07 defines it.
  - Record **OI-F015-06** for F-020: "AI capture holds suggested people in the AI Suggestion log entry, not as role-less links."

## Worth fixing (all accepted)
- Role source: say that this feature extends F-016's save so a confirmed suggestion is recorded with role source "AI confirmed" (and a changed one with "User"). If the link schema's role-source values lack it, raise a change request at the plan gate. Do not assume it.
- Refusal words: one same sentence for a visible and a hidden missing role (F-016 T053's sentence). Say in FR-010 that this refusal is the one place a hidden link has a visible effect, and that it names and counts nobody.
- Story 3 sc. 4: Roles seen is unchanged from today's behaviour (links on confirmed interactions only), so the test and the answer key agree.
- FR-018 item 1, SC-008, SYN-CHK-08 row: mark "Covered in part"; the whole-pack split is not checked here.
- F-028's sources list (`SourcesList.tsx`): not a list section for this feature. Add it to P-07 so FR-005's check excludes it by name.

## After this revision
F-016 is a hard dependency (OI-F015-01). Even with a clean review, this feature waits at the spec gate until F-016 is merged into the base branch; the coordinator approves G2 then.
