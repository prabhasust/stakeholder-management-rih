# Independent review: plan gate

Pass: 1

Blocking findings: 5

Verdict: E02 (architecture) not ready, 5 blocking. E03 (security) ready for human decision, no security finding.

`spec.md` has not changed since G2: `check_gate.py --gate G2` passed.

## Blocking

- **B1. `plan.md` "Phase plan", tasks 1, 13 and 14; research R-06: many screens would have no "before" measurement.**
  - Task 1 captures `before.json` from the route list. The list is only completed in tasks 13 and 14, after tokens and CSS have changed.
  - `tests/e2e/design-screens.ts` lines 107 to 235 lacks many FR-013 states: the list with its detail panel open; list loading, empty, no match and error; the interactions engager view; log form error and refused; edit form; remove confirmation; source panel; interaction not found; person and organisation history states.
  - SC-002 and FR-011 could not be proved for them. This includes a phase-1 screen.
  - Fix: complete the route list (tasks 13 and 14) before task 1, then capture.

- **B2. research R-04, R-05; `data-model.md` §3; contract §1 rules 2 and 3: the design misses sizes that follow the text size.** Pairing each `font-size` with a line box does not cover these:
  - `theme-components.css` line 171: a fixed column `11ch`. It narrows when the text shrinks, against FR-011 "fixed column widths".
  - Browser default margins are in `em`, and `shared/theme/` has no reset. For example, the privacy notice paragraphs (`PrivacyNotice.tsx` line 32) go from 15 to 12 px of margin. The bottom margin of its `h2` also shrinks (`shell.css` line 748 sets only the top).
  - A heading that no rule sizes takes the browser's `em` size, which is none of the five roles (check, for example, `SourcePanel.tsx` line 38).
  - Fix: add a plan rule and task that pins these to their base pixel values (margins, the `11ch` column) and gives every `h2` to `h4` a role. Do not leave it to be found at task 25.

- **B3. `data-model.md` §4 "Removed pairs"; research R-07: secondary text is still drawn on a tint.**
  - A selected card in card view has the `#E3ECF7` fill (`register.css` line 75). It holds muted lines (`PeopleGrid.tsx` lines 53 and 61; `primitives.css` lines 228 and 229).
  - `#667085` on `#E3ECF7` is about 4.2:1, which breaks FR-008 and NFR-UX-03.
  - The plan removes that pair from the report as "not drawn". No task changes this CSS, and no listed test opens a selected card.
  - Fix: list every place muted text can sit on a tint (selected, hover, header, pill). Re-colour each to `color.text` in a named task, and add a test for the selected card. Remove the pairs only after that.

- **B4. `data-model.md` §4; contract §3 and §8; CR-F052-01 D: the sidebar focus ring and the second brand do not work as planned.**
  - `shell.css` lines 48 to 51 override the sidebar focus ring with the sidebar text colour. FR-007 says the focus ring token applies "in the sidebar too", and FR-015 says it follows the brand. No task removes the override. The report would prove `color.focus.ring` on the sidebar while the screen draws another colour (threat T-52-03).
  - The planned second-brand completion (sidebar text, muted, current text, bar "where needed") cannot pass the new pairs. Its light focus ring and product mark `#7A2E00` on its sidebar `#5A2200` are about 1.3:1. Its derived bar `#7FC9E0` on `#F6E7DD` is about 1.5:1.
  - Fix: remove the override in task 9 and test the ring colour there. Decide how the second-brand profile changes, for example a light sidebar, or other focus ring and bar values.

- **B5. `design/target.html`: the acceptance picture does not match FR-003 and FR-016.**
  - `.panel-name` (line 106) is 13 px. FR-003 and contract §2 make the detail panel name a row title at 12 px.
  - Panel 4 (390 wide) has no detail panel. FR-016 and Story 4 sc. 5 ask for the list with its detail panel at 1440 and 390. Below 1280 px the app shows it as a dialog over the list.
  - Approving G3 accepts this picture, and the build is compared against it.
  - Fix: set the name to 12 px, add the 390 panel, and update the pack hash.

## Worth fixing

- **Page title on phones (FR-001, "at every width").**
  - `base.css` line 38 sets the `h1` to `var(--space-4)`, 32 px. `register.css` line 165 sets the phone record name to 20 px.
  - `shell.css` line 515 sets text to 8 px.
  - None reads a font-size token, so R-01's rule does not find them.
  - V3-A names no width, and today's check spec runs at 1280 only (`design-theme-checks.spec.ts` line 9).
  - Fix: name the three lines, and run V3-A at 390 too.
- **`component.type.label.size` re-point (`data-model.md` §2).** Several users of this token are metadata that must be 11 px: the Simulated data pill, `.kpi dt`, `.home-caption`, `.panel-facts dt`. They become 12 px unless each is moved to `component.type.meta.size`. Say so in task 11. The pill's colour also needs to move from brand primary to `color.text`.
- **Phone inputs (SC-011, "100% of form fields").** TS-09 checks one form. `.command-palette input { font: inherit }` (`shell.css` line 685) outranks an element rule in `base.css`. Fix: check every field on every route at 390.
- **Contrast pairs (FR-018).** Error text is 12 px in `color.status.risk` but is listed only as a 3:1 part. Add it as a text pair on surface, canvas and `surface.alt`.
- **research R-10.** "Rewrite `design-theme-checks.spec.ts`" with V3-A to V3-E could drop F-051's capitals, untokened-value and card checks. Say they are kept.
- **research R-04.** Only one `bold` literal is named. There are more (`shell.css` 70 and 705, `register.css` 12 and 17, `primitives.css` 209 and 242). TS-13 should find them, but the task should expect them.
- **Story 2 sc. 5 (words and order unchanged).** No test compares them. The layout capture could record each element's text.
- **research R-15, DEC-F052-01.** It says a profile that sets `color.text.heading` changes chip and tile ink "together". Those read their own tint and tile tokens, so they do not change. Correct the sentence.

## Assumed defaults for the approver

| Question | Default | Reviewer's view |
|---|---|---|
| Q6 / OI-F052-02: primary button in the dark set | Light navy-blue fill `#A9BCEB`, label `#101A33` | Sound. It adds no scope and weakens no control |

## Checked and found sound

- `check_gate.py --gate G2` and `--baseline` passed. The G3 check was not run.
- The G3 pack hashes for `plan.md`, `research.md` (including its uncommitted edit), `data-model.md`, the UI contract, the test strategy, the threat model, quickstart, `target.html` and `architecture.md` match the files.
- Every FR, NFR and SC maps to a plan section and a test set. The Constitution Check lists P1 to P21 with controls or reasons.
- The five new colour roles agree across the data model, ADR-F052-01 and CR-F052-01. The three points carried from G2 are settled.
- A separate bar token with one resolver is a simple answer to the contrast-set problem and fits ADR-F050-01.
- Refusing `font.size.body` by schema and by the apply step is consistent with FR-027.
- No new technology, dependency, door, connector, identity, data flow or processing location. Cost (zero, with reasons) and rollback are stated.
- Architecture §16 has context, containers and two sequences with failure paths.
- Security: profile colours stay hex-only, and each threat has a control and a test. There is no AI or access change.
- The version 3 target uses cast names and shows no wording from the owner's reference that this review could detect. The reference is not in the repository, so it was not compared.

## Not run

- Tests, build, the contrast script, schema compiles and a browser render of the target. The ratios above are hand calculations.
- Findings about layout and CSS come from reading the code, not from a running screen.
- Only this file was written.
