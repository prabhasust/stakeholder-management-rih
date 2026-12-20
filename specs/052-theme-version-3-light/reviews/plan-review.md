# Independent review: plan gate

Pass: 2

Blocking findings: 0

Verdict: E02 (architecture) ready for human decision. E03 (security) ready for human decision, no security finding.

`spec.md` has not changed since G2: `check_gate.py --gate G2` and `--baseline` passed.

## Blocking

None.

## Earlier findings

| Pass 1 finding | Result | What was checked |
|---|---|---|
| B1 no "before" measurement for many screens | Fixed | Tasks 1 and 2 complete the screen list and task 3 captures it. The "Screens" table names the FR-013 states that pass 1 found missing |
| B2 sizes that follow the text size | Fixed | R-16, tasks 4 and 5, TS-18. The one `ch` length on the base is covered. The `fieldset` and `dialog` elements already set their own padding |
| B3 secondary text on a tint | Fixed | R-17, tasks 6 and 7 before task 13, TS-19, V3-F. The selected card's two muted lines are both listed |
| B4 sidebar focus ring and second brand | Fixed | Tasks 14 and 15, TS-07, data model §4. The binding light ratios of the second brand pass by hand calculation |
| B5 design target | Fixed | Panel name is 12 px. Panel 4b is added with the app's words. The pack hash matches |
| Phone page title, record name, 8 px text | Fixed | R-04, V3-A at 1440 and 390 |
| Label-size users and pill colour | Fixed | The five users named in data model §2 match the code |
| Phone inputs on every route | Fixed | V3-G, command palette included |
| Error text as a text pair | Fixed in part | Surface and canvas are pairs. `surface.alt` is not: see below |
| F-051 checks kept | Fixed | Contract §6, TS-08 |
| Other `bold` literals | Fixed | All seven named in R-04 match the code |
| Words and order tested | Fixed | The layout capture records text and document order |
| R-15 sentence about profiles | Fixed | R-15 corrected |

## Worth fixing

- **`checklists/open-items.md` OI-F052-04 (the approver decides).** Plan feedback 1 asked for error text on `surface.alt` as a checked pair. The plan lists it as "not drawn" instead.
  - The reason holds: on the base, `surface.alt` is used for hover and current menu fills, and no error text sits on them. By hand, the ratio is about 4.41:1, and option (b) would give about 4.53:1.
  - Option (a) is acceptable, because V3-F fails if error text ever lands on that tint. Record the choice in the G3 approval.
- **research R-17, selected timeline entry (plan task 7).**
  - Only the date and type line are re-coloured. The entry itself still sets `color: var(--component-toggle-selected-text)` (`timeline.css` line 63).
  - So its summary and people names stay brand navy, while FR-003 makes them body text (`#596779`). Contrast is not affected.
  - Fix: in task 7, set the selected entry's own colour to `color.text`, and have TS-19 check the summary.

## Assumed defaults for the approver

| Question | Default | State |
|---|---|---|
| Q6 / OI-F052-02: primary button in the dark set | Light navy-blue fill `#A9BCEB`, label `#101A33` | Accepted in plan feedback 1. `spec.md` still says "assumed - pending review", as `review/impact.md` records |

## Checked and found sound

- All 20 file hashes in section 1 of the G3 pack match the files on disk. `plan.md`, `open-items.md` and the pack have uncommitted edits.
- The renumbered 33 tasks keep the order the fixes need: screen list, `before.json`, size pins, re-colouring, then tokens and the contrast report.
- The two pairs moved to "not checked" (focus ring on the current fill; bar on the sidebar in the contrast set) are not drawn that way. CR-F052-01 C carries the optional `set` field for the second.
- The second brand's deeper sidebar is a change to a test fixture only. The plan states it as its own choice (DEC-F052-09).
- The changed brand-switch assertion (TS-12) leaves out only values that a role the profile does not override also holds. It is listed in CR-F052-01 D.
- Security: the fixes add no data flow, permission, dependency or profile value type. T-52-03 now covers the sidebar focus ring.
- Since the pass 1 commit, no human-owned file changed. The only change under `governance/` is the agent's G3 pack.

## Not run

- Tests, build, the contrast script, schema compiles and a browser render of the target.
- A ratio script of this review's own was refused permission. Ratios quoted here are hand calculations on selected pairs, not the whole pair list. The build's contrast report is the proof (FR-018).
- The G3 gate check, as the review rules require.
- Only this file was written.
