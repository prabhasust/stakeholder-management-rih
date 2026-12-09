# Independent review: pr gate

Pass: 1

Blocking findings: 3

**Not ready.** Reviewed `sdd/F-052` at `2d335a14` plus the seven uncommitted files, against `chore/sdd-factory-setup`.
No G3 or G4 approval is stale.

## Blocking

- **Secondary lines are 12 px, not 11 px** (FR-001, FR-003, Story 1 scenarios 4 and 9; `contracts/theme-v3-ui.md` §2).
  These rules set the muted colour but no size, so they inherit 12 px body text. That mixes two of the owner's roles.
  - `register.css:145` `.record-page-line`, `.record-page-owner` (position and owner lines on every person and organisation page)
  - `primitives.css:234-235` `.people-grid-line`, `.people-grid-facts` (the lines under each name in card view)
  - `primitives.css:116, 161, 182-183, 216` (card metadata, profile card line, message preview and time, hover card line)
  - `records.css:152` `.header-band-line`; `timeline.css:107` `.timeline-type`
  - `TrustStrip.css:9`

  `design/target.html` lines 367, 368, 399 and 400 draw the position and owner lines at 11 px. The pictures
  `register-person-page-light-1440.png`, `person-history-light-1440.png` and `register-stakeholder-card-selected-dark-1440.png`
  show them at 12 px, yet `side-by-side.md` records them as met. `theme-v3-text-roles.spec.ts` has no row for any of them.
  Fix: give each rule `--component-type-meta-size` and its line box. Check the other muted-colour rules that set no size
  (counts, pager, status bar, empty notes) against the FR-003 table. Add failing rows to the text-roles spec first, then
  retake the pictures.

- **`apps/web/src/features/risks/risks.css:21`: a text area stays 12 px on a phone** (FR-026, SC-011).
  `.risk-field textarea { font: inherit }` is more specific than the 16 px `textarea` rule in `base.css`. The note box in
  the "clear escalation" dialog (`ClearEscalationDialog.tsx:39`) therefore takes the body size, and an iPhone zooms on
  focus. This is read from the CSS cascade, not run in a browser. No check opens this dialog.
  Fix: remove `font: inherit` from that rule (`base.css` already sets it for text areas), and add the dialog to the screen list.

- **Not every F-023 screen is checked or pictured, and other pictures predate the merge** (FR-013, FR-019, FR-020, FR-021;
  SC-004, SC-007; spec edge case "A screen reaches the base after this spec").
  - `tests/e2e/design-screens.ts:303-308` lists four risk entries. Missing: the register's matrix view, the edit form, the
    escalated-risks list, and the risk dialogs (escalate, clear escalation, the other risk actions, add person, link record).
  - These get no V3 checks, no accessibility run and none of the six pictures. The matrix view has only a partial type
    check in `theme-v3-text-roles.spec.ts`. The finding above slipped through this gap.
  - Home and some register screens changed in the merge and were not pictured again (`side-by-side.md`, "Taken before the
    merge"). You would be judging screens that are not the ones being merged.
  - Convergence feedback 2 named only the four entries. That narrows the build round, but does not change FR-013.

  Fix: add the missing entries, run the theme and accessibility specs over them, retake all pictures on the merged code and
  delete the six `shell-not-ready-risks-*` ones. The alternative is a written owner or delegate decision that accepts the
  narrower coverage.

## Worth fixing

- **Secret scan.** Commits after 23:27 on 8 Dec are not scanned (G5 pack §4). My `gitleaks` run needed approval, so it did
  not run. Run it after the last commit and before merge.
- **Uncommitted work.** `docs/runbook-f052.md`, the G5 pack, the notes, `impact.md`, `tasks.md` and both contrast reports
  are not committed. The branch is `wip` snapshots, not one commit per task (AGENTS.md); the pack says so.
- **320 px claim.** `implementation-notes.md` marks NFR-UX-05 and NFR-UX-06 "Pass ... 320 px", but the command palette runs
  off a phone's right edge (`side-by-side.md`, C), and the palette is in FR-013's list. It is older than this feature and
  was deferred by the coordinator. State it in the pack as an exception to FR-019, not as a pass.
- **Layout differences.** SC-002 asks for 0 px, and 230 differences were accepted under DLG-001. Look at two groups:
  organisation cards where the name now wraps onto **more** lines (FR-011 allows only fewer), and the "words or order"
  entries, at least one explained by inference only (`triage.md`). The phase 1 review asked for them to be shown.
- **Shared test script.** `scripts/run-e2e-with-profile.ts` changed, and the four `test:e2e:mode-*` scripts that use it were
  not run. Run at least `mode-live`.
- **Browser evidence.** The full run had 94 failures. The 16 files passed on their own, which WVR-E2E-01 allows. The cause
  is inferred.
- **Spec text.** FR-007 and FR-018 still describe counts on meaning bands, whose component tokens and contrast pairs were
  removed. It is recorded in `review/impact.md`; accept it knowingly.
- ADVISORY, readability: `interactions.css:14` selects on the words of an `aria-label` (`^="Confirm:"`), so a wording change
  would silently drop the width rule. A class on the row would be clearer.
- Typos: `design-tokens.schema.json` title reads "2.2.0(FS"; `primitives.css:249` has `;outline` with no space.

## Assumed defaults for the approver

| Default | Where |
|---|---|
| Q6: dark set primary button has a dark label on light navy-blue (assumed - pending review) | spec FR-010 |
| Product name takes the sidebar text colour when a profile sets its own sidebar (accepted in the phase 1 review) | `apply-tokens.ts` |
| Bottom bar's current item takes the current-item text colour, not the heading colour the contract names | notes, T026 |
| Band ink roles stay in the contracts though nothing draws them | notes; pack §5.4 |
| Risk matrix band words are 11 px regular, not chip weight 500 | notes |

## Checked and found sound

- `check_gate.py --gate G4 --feature 052` and `--baseline`: passed (observed).
- Observed in this review: `npm run build`, `type-check`, `lint` (token-use 0 findings), `evidence:names` (83 screens,
  0 problems), and 22 targeted test files (418 tests passed). I did not re-run the full `npm test` or any browser suite.
- Pictures counted: 503 PNGs. That is 82 screens × 6, the More panel × 3, 2 attention-pill pictures and 6 out-of-date
  risk "not ready" pictures. Every listed screen has its full set.
- Token values in `base.ts` match the FR-007 light and dark columns that I compared. No existing contrast-set value changed.
- Both contrast reports (token set 2.2.0) have no failing row, and list what is not checked with reasons.
- The only behaviour change is `BottomBar.tsx` marking Home as current. `apply-tokens.ts` and the contrast report now share
  `resolveColour`, which still refuses an unsafe profile value.
- The font-size override is removed from the schema, the validator and the apply step together.
- `version-2-values.test.ts` and the V3 checks include planted faults, so they would fail if the behaviour were missing.
- `design-theme.spec.ts` writes the owner's title, button and sidebar colours out literally.
- No new dependency, door, data change or human-owned standard in the diff. The base branch has no commit this branch lacks.
- The risk-page names ("Synth ContactNETG") come from the synthetic seeds, not from hand-written test data.
- "How to read this change" is present and matches the diff. The pack hashes I checked (tasks, notes, side-by-side,
  coordinator decision) match.
