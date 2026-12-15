# Independent review: spec gate

Pass: 2

Blocking findings: 0

Scope of this pass: the first-pass findings, then what spec feedback 1 added (Story 0, FR-032 to FR-045, SC-012 to SC-015, A-06 to A-09, Q6, Q7, P-03, P-04). The G2 pack hashes for `spec.md` and `clarifications-pending.md` match the files (checked with `shasum`). The pack's count of 17 lines marked "assumed - pending review" matches a grep of `spec.md`. `spec-feedback-1.md` matches the hash in Sources used (`a69c5b167f05`). I did not run the G2 check (it is the gate under review). The product owner's decision file is not in this checkout, so I checked Story 0 against `review/spec-feedback-1.md` only.

## Earlier findings (pass 1), status
All eight "worth fixing" items from pass 1 are **not fixed**. The spec text for them has not changed. None was blocking then, and none is now.
- Board move targets (Overdue and Done are not valid targets, FR-004, Story 1 sc. 7): not fixed.
- Cancelled commitments (FR-004, FR-007): not fixed.
- "Key facts" in the drawer is undefined (FR-006, Story 1 sc. 10): not fixed.
- "Notification text built from" a card (FR-013, Story 2 sc. 12) when notifications are F-032's: not fixed.
- Board move missing from reduced-motion scenario (FR-019, Story 3 sc. 6): not fixed.
- "Go to record" in the command bar (FR-015) while record search is out of scope: not fixed.
- BRU-14 reminder is wider than the baseline (FR-009, Q4): not fixed. It is presentation only and the approver reads it as scope.
- "in the F-013 framework" (FR-021, ADVISORY): unchanged.

## Blocking
None.

## Worth fixing
New in this pass, all in text that Story 0 added:
- `spec.md` FR-045 and the Story 1 and Story 2 scenarios, SC-001: FR-045 says the board (FR-004) and matrix (FR-005) MUST move to F-021 and F-023 if the plan estimates more than 40 tasks. The spec still requires them unconditionally in Story 1 sc. 6 to 9, SC-001, FR-023 and the scope-coverage rows. If they move, those requirements become unmet or orphaned, and F-021 and F-023 take on scope they have not agreed to. Fix: mark FR-004, FR-005, Story 1 sc. 6 to 9 and the matching SC-001, FR-029, FR-030 parts as "conditional on FR-045", or say that `review/moved-out.md` and a spec change at G3 re-state them. Not blocking, because the product owner and coordinator decided it.
- `spec.md` FR-044, SC-012, Story 0 sc. 15: "a visible change" has no test a person or tool can apply. SC-012 says "from both the F-050 before and after pictures", FR-044 only says "compared". Fix: state the check (for example a pixel-difference threshold, or the reviewer's listed changes accepted at the coordinator screenshot review). All four screens exist in `evidence/before` and `evidence/after` in light, dark and contrast, so the comparison base is real.
- `spec.md` FR-036: "the capture inbox count shows only where its feature is switched on (F-010 FR-009)". F-010 FR-009 is cited for the Ask switch. I could not confirm it covers the capture inbox count. Fix: cite the switch that governs the count, or state that the count is absent until F-018 is merged.
- `spec.md` FR-032: it names CSS custom properties (`--component-button-primary-case`). ADVISORY: this is acceptable as a pointer to F-050's tokens, since the owner named them. The plan could carry it.
- `spec.md` FR-042: the spec changes merged F-010 tests. The access assertions stay and the changes are listed, so this is controlled. The G5 pack must list each changed test.
- `spec.md` FR-040 and Story 0 sc. 11: "Prepare a briefing" and "Check commitments" depend on pages that may not exist yet. The rule (shown only where the page exists for the role) handles it. The answer key (FR-030) must hold the tiles per seeded user, which FR-029 and FR-030 require.

## Checked and found sound
- Story 0 carries all seven owner points from `spec-feedback-1.md`: P-01 (FR-032), P-02 (FR-033), shell refresh (FR-034 to FR-038), My work Home (FR-039 to FR-042), no "same as before" rule (FR-043), screenshot proof (FR-044, SC-012), order and size (FR-045, SC-015). Numbering starts after FR-031, so no earlier id moved. The old P-01 is renamed P-03.
- Keyword record search is correctly out of scope, with the reason (public API change, carrier open). FR-015 says "the feature the product owner names". The header search entry opens the command bar as it stands.
- Notifications are absent, not disabled (FR-036, Story 0 sc. 6). Tiles are absent, not disabled (FR-040). Nothing new is added to the user menu (FR-035). No logo, photo or organisation colours (FR-034, FR-035, FR-027).
- Behaviour, data, access rules and DOM text stay fixed (FR-043). No role gains a right and no new door is added (A-04, A-08, FR-041). Home cards show only for records the user may open.
- Greeting boundaries and the hero button are marked assumed or Proposal with an owner (A-07, A-09, Q6, Q7). Both are presentation only and neither contradicts an approved source nor weakens a control.
- Scope-coverage table has new rows for FS §9.3 header row, FS §9.4 S1, design reference §1.1 and NFR-DAT-10. Sources used lists the new inputs. Gate status is accurate.
- Thresholds from pass 1 (7 and 8 days, 3 s at 95%, 2.5 s, 200 ms, 0.1, 4.5:1, 3:1, 768 and 1200 px) are still stated where used. 0 `[NEEDS CLARIFICATION]` markers.
- Integration touchpoint (SYS-006, CON-08) and governance flags are unchanged and still correct. Nothing is sent outside the organisation.

## Assumed defaults for the approver
| Item | Default |
|---|---|
| Q1 | Position facts: Status, Owner, Issue it belongs to, Next review date (accepted in spec feedback 1) |
| Q2 | "Rating" allowed only on a risk (accepted) |
| Q3 | Notes one level deep (accepted) |
| Q4 | BRU-14 reminder in the composer, every time (accepted) |
| Q5 | Board overflow: first page plus "Show all <n> in the table" (accepted) |
| Q6 / A-07 | Morning before 12:00, afternoon 12:00 to 16:59, evening from 17:00, Canberra time; first name is the first word of the display name, none if absent |
| Q7 / A-09 / P-04 | Hero "Log an interaction" button shows only where the tile shows, in sentence case |
| A-06 | Home summary line of counts is absent until the supplying features are merged; the plan names them |
| P-03 | Under 768 px a board or matrix opens as its table twin |
