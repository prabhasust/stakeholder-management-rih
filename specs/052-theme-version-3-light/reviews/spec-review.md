# Independent review: spec gate

Pass: 2

Blocking findings: 0

Verdict (E01): Ready for human decision.

## Blocking

None.

## Earlier findings (pass 1)

| Finding | Result |
|---|---|
| B1 Breakpoints, drawer, bottom bar | Fixed (FR-005, FR-011, Edge cases). Matches `shell.css` |
| B2 0 px sizes against smaller text | Fixed (FR-011, Story 2 sc. 1 and 2) |
| B3 Version 2 colours not required to change | Fixed (FR-007 table and value check, Story 3 sc. 5 and 6). Two small gaps below |
| B4 Contract change not declared | Fixed (flag Yes, FR-027, Story 5 sc. 4). New roles are under-listed, below |
| B5 Brand setting narrowed | Fixed (FR-015: defaults, and profiles override colours as today) |
| B6 Contrast set weakened | Fixed (FR-010, FR-018: colours unchanged, 7:1 floor) |
| FR-018 wording | Fixed |
| Warm bar: one choice | Fixed (`#B7785D`, no second mark) |
| FR-013 missing states | Fixed |
| FR-003 gaps | Fixed (rows and a catch-all) |
| Record page title | Fixed (FR-001, Story 1 sc. 12) |
| Canvas departure | Fixed (OI-F052-01) |
| FR-023 against WVR-PERF-01 | Fixed |
| Base commit and standing layout test | Fixed (FR-021, `0f299759`) |
| `design-system.md` still version 2 | Fixed (FR-016, Story 5 sc. 5) |
| iOS zoom (advisory) | Fixed (FR-026) |

## Worth fixing

These come from text the fixes added. None changes what the user sees, and the plan can settle them.

- **`spec.md` FR-007, FR-027, Governance flags, A-05: more new colour roles are needed than the heading role.**
  - The progress track is given `#E8EEF2`, but today it is drawn with the table header colour (`theme-components.css` line 185), which becomes `#ECEFF5`.
  - The ink for counts on meaning bands is given black and white. Today it is `color.brand.onPrimary` (`home.css` line 95).
  - Both need new roles. The contract change names only "the new heading colour role", and neither has a stated contrast-set value.
  - Fix: in the plan, list every new role in the ADR and G3 change request. Give each its contrast value (today's: track `#0A0A0A`, ink `#000000`).
- **`spec.md` FR-007, version 2 value check (a)**: the dark attention pill text in the table, `#F6D29B`, is the value on the base (`base.ts`, `base.tint.warn-text`). Fix: say that check (a) covers only values that differ in the table, or the builder will meet a failing check or add an unstated exception.
- **`spec.md` FR-003 and FR-015**: table header, field labels, tab labels and secondary button labels are `#465469`, but FR-015's list of what the heading role drives leaves them out. Fix: say which role they take, so a profile override behaves as expected.

## Assumed defaults for the approver

| Question | Default | Reviewer's view |
|---|---|---|
| Q6 Primary button in the dark set | Light navy-blue fill `#A9BCEB`, dark label `#101A33` | Sound. The owner's "white labels on navy" came from a light reference. Approving accepts that dark differs |

Also for the approver:

- **FR-015** keeps links and the focus ring on their own settings, with navy as the default. Feedback B5 put them under brand primary. The spec says so openly; the visible result is the same. Sound. The spec calls this a "Reviewer note", but it is the author's note.
- **FR-016** also updates `design-system.md` sections 3, 5, 6 and 10. Sound.
- **FR-007**: the "good" chip takes the same slate colours as the neutral chip, so only its word and icon tell them apart.
- **FR-007 and FR-009** values are proposals. Approving G2 accepts them.
- **OI-F052-01**: 12 px, `#596779` and the `#F2F6FC` canvas depart from FS §9.2.

## Checked and found sound

- `check_gate.py --gate G1` and `--baseline` passed. The gate under review was not checked.
- The four hashes in the G2 pack match the files. The pack's count of 3 "assumed - pending review" lines matches. The `design-system.md` hash in "Sources used" matches.
- The owner's text roles, sidebar, selected item and button values match `design-system.md` §0.2.
- The six coordinator decisions on the blocking findings and the "Worth fixing" decisions in `review/spec-feedback-1.md` are applied.
- The version 2 literal list in FR-007 (b) matches no value in the contrast set, so it does not clash with "contrast unchanged".
- Re-pointing the primary button and titles in the contrast set (FR-010) does not lower their contrast.
- Hand-checked ratios: the warm bar on `#E3ECF7` (3.0), the two pale backgrounds (1.09), `#667085` on the canvas (4.6) and control edges on the canvas (3.5).
- No integration, AI, data or access change. No client name or reference wording was seen in the spec.

## Not run

- The full contrast calculation for the proposed light and dark values. The spec's early check (A-04) was not repeated; the build's contrast report is the proof.
- Traceability script, tests and screenshots (spec stage).
- Only this file was written.
