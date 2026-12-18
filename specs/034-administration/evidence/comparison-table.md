# F-034 T039 picture comparison (P21, DEC-F034-19)

**Needs input.** 182 pictures written by `npm run test:e2e:shots-admin` on 12 Dec 2026 (simulated mode, the `start:local`
definition), in `screens/`: every state of `tests/e2e/admin-screen-states.ts` at 1440x900 and 390x844 in light, rows 1 to 6
also in dark and contrast, and the four shell menu pictures. The spec's last test, "one picture for every state, size and
set", passed (**Observed**). Each picture was opened and compared with `design/design-system.md` (section 0 theme v3 with
0.5 and 0.9, section 8 shared components, section 12.4 form pattern) and the F-051 target
(`specs/051-design-system-families-for/design/target.html`).

**Not pictured (T039 row 9):** "a masked field" and "a failed reference read showing the stored value" on the record page
are not in the state list, so they have no picture. Row 9 has one state (retired name with "(Retired)", which is also the
issue page with "Category"). T039 stays open until a person adds them or accepts the gap.

## What matches (every picture)

- Navy sidebar `#20365D` with white words and the pale selected item with the orange bar (0.9); white top bar with the
  SIMULATED DATA pill, Ask and the avatar; pale canvas; white cards with hairline borders (0.5).
- One primary action per view in the accent: orange with navy words in light, peach in dark, yellow in contrast (0.5).
- Tabs for the four admin sections; filter pills for the reference lists, the selected pill pale blue (section 8).
- List rows with an icon tile, name, secondary line, status pill with icon and words, and outlined actions (section 8).
- Status pills carry an icon as well as words (Met, Not met, Not measured yet, Active, Retired): no colour-only status.
- Read errors sit in a card with the words and "Try again" (section 8 ErrorState); empty states use the dashed EmptyNote.
- Form fields: label above, white bordered field, error under the field in the danger colour with an icon (12.4).
- Dark and contrast sets keep every word readable; the contrast set gives yellow focus colours and plain status words.
- Without the role (row 6): the page title and one card with what to do next and "Go to Home"; no admin data shown.
- Shell menu (row 7): "Admin" and "Access report" in the sidebar at 1440 and in the More panel at 390.

## Differences

| Picture | Difference | Fixed or kept | Reason |
|---|---|---|---|
| `admin-reference-status-scale.*` | The first run pictured the list while it was still loading ("Loading the list"): the state only checked that "Add value" was absent, which is also true while loading | **Fixed** | The state now waits for the rows first (`admin-screen-states.ts`); the 6 pictures were taken again and show the four values, "This scale has exactly four values." and no "Add value" |
| `admin-measures-result-refusal.*` | The refusal said "Check the marked field" but no field was marked | **Fixed** | Real defect (NFR-UX-10). `ManualResultForm.tsx` now marks the field a refusal names, as the reference value form does; unit test written first (commit d7135648f); the 6 pictures were taken again and show "Who checked" marked |
| `register-filter-retired-role.*` | The picture shows the stakeholder list with the role filter closed, so the "(no longer in use)" option is not visible | Kept | A native select cannot be pictured open; the state checks the option is there before the picture. The option words are covered by `admin-register-filter.test.tsx` |
| `register-filter-retired-role.*` | The state failed twice on a 5 s wait for the role options under load | **Fixed** (test only) | The picture now waits up to 30 s for the state (`PICTURE_WAIT_MILLISECONDS`); speed is not judged here (WVR-PERF-01) |
| `admin-*-loading.*` (rows 1 to 4) | Loading shows a line of words ("Loading the list", "Loading the usage figures") instead of the section 8 `Skeleton`; Usage and Success measures show it outside a card | Kept, for the coordinator's browser review | Changing the loading pattern changes four sections and every loading picture; left for the browser review before G5 (design-system section 13 item 4) to decide in one change. The words are announced and pass the axe and theme checks (T-AUX-01) |
| `admin-settings-*`, `admin-measures-*` | Cards in a stack touch each other: no gap between one card and the next | Kept, for the coordinator's browser review | A spacing change in `admin.css`; it retakes the pictures of rows 2 and 4. Raised for the same browser review |
| `admin-usage-activity.*`, `admin-usage-empty-week.*` | No space between the week buttons and the figure strip; at 390 the four-figure strip is tight ("Confirmations" touches the hairline) | Kept, for the coordinator's browser review | Same spacing change as above; the strip is the shared `KpiStrip`, which is not restyled inside a feature (section 8) |
| `admin-settings-all-cards.*`, `admin-settings-cannot-be-read.*` | A stored setting with no definition is titled by its key (`documents.types`) | Kept | By design: a row with no definition has no name; the key is the one thing support can look up (FR-004, `setting_unreadable`) |
| `admin-reference-field-refusal.*`, `admin-measures-result-refusal.*` | The refusal words show twice: under the field and in the form-level alert | Kept | The alert is the one announced message; the field line marks where (12.4). Both forms now behave the same |
| `access-report-rows.*` | Requester, approver and role ids wrap onto three lines; the later columns are off to the right | Kept | The table has the 14 columns F-008 names; it scrolls inside a keyboard-reachable region (fixed in T039 earlier). Column widths are for the browser review |
| `admin-measures-result-refusal.*` | "Met" and "Not met" radio buttons sit close together | Kept, for the coordinator's browser review | Spacing only; same change as the card gaps |
| Every full-page picture taller than the window | The sidebar, the dialog backdrop and the 390 bottom bar stop at, or are drawn at, the first screen height | Kept | Picture artefact: those parts are fixed to the window and Playwright draws them once in a full-page capture. In the browser they follow the window |

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `design/design-system.md` | branch sdd/F-034, 12 Dec 2026 | `1dc9985ed4ab` |
| `specs/051-design-system-families-for/design/target.html` | version 2 | `cc6ae39ba3ba` |
| `specs/034-administration/tasks.md` | T039 | `b9e367b3b91f` |
