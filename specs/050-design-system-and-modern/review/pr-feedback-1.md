# pr gate feedback #1

Code gate decision 1 for F-050 (coordinator agent under DLG-001, 7 Dec 2026). **The functional evidence is green. The gate stays closed for one bounded visual-polish round**, because the after-screenshots show defects that the tests did not catch. The product owner asked for a modern, best-in-class look; this round is about meeting the approved requirements visibly, not about new scope.

Observed by the coordinator on sdd/F-050 (02:20 to 02:39), each run on its own with port 3000 free:
- `npm run test:e2e`: 514 passed, 0 failed, 58 skipped. The skips are the mode-specific screenshot and brand-switch specs, run by their own scripts.
- `npm test`: 733 of 733 files, 6,227 tests passed.
- `npm run test:e2e:second-brand`: 17 passed.
- build, type-check, lint (token-use in fail mode), check_residency, check_graph_scopes: exit 0.
Record these in implementation-notes (T045) as Observed by the coordinator, and tick T042 and T045 if your re-run after this round confirms them.

Seen by the coordinator in `evidence/after/` (light, at 1280 px). Fix each one test-first, where a test can catch it:
1. **Horizontal overflow** on `register-stakeholder-list`: the "Filter by organisation" select runs past the content area, and the page scrolls sideways (the screenshot is 1,596 px wide). Fix the filter bar layout so it wraps inside the content area. Add an e2e check for every themed screen at 1280, 768 and 320 px: `document.documentElement.scrollWidth <= clientWidth`. This is FR-046 / NFR-UX-01 (no loss at 320 px).
2. **The sensitivity is shown twice** on `register-person-page`: in the trust strip and again in the chip row under the header. T023 put the trust strip *in place of* the header sensitivity badge (FR-017). Show it once. Add a test that a record page shows exactly one sensitivity element.
3. **A heavy outline box on the page heading** after navigation (the "Person" and "Stakeholders" headings). Keep moving focus to the heading for screen readers, but show the focus ring only on keyboard focus (`:focus-visible`), not on programmatic focus. Keep the visible ring for keyboard users (FR-009).
4. **Navigation** looks like default underlined links. Within T021 (theme the F-010 shell): navigation items become full-width rows with component tokens for hover and current state, with no underline in the navigation only. Keep the current item marked by more than colour (the bar plus bold), and keep the focus ring. The collapsible groups and the slim header stay with F-051.
5. **The register table** (people directory family, FR-022 to FR-028): put the list on the card surface, with row dividers and a styled header row from tokens. Put status chips on one line where they fit. Set column widths so short values ("None yet", "No primary owner") do not wrap at 1280 px. Change no data, order or columns.
6. **Two titles on a record page** ("Person" page heading, then "Megan Tilbrook Person"). Only if the F-010 and F-013 page rules allow it: make the record title row (FR-053) the page's main heading, with the record type as a small label. If they require the page heading as is, style it as the smaller label above the title row, and record which rule applied.

Not in this round: button letter case (P-01, the product owner's open proposal, which stays one token), the typeface (P-02), and anything in F-051.

Then:
- Re-run `npm run test:e2e:shots-after` and `npm run test:e2e:shots-patterns`, so `evidence/after/` and `evidence/patterns/` show the fixed screens.
- Re-run the full e2e suite, `npm test`, build, lint, type-check, residency and graph scopes, and record them.
- Keep the bundle budget, the contrast report (0 failures) and the token-use check (0 findings).
- Tidy the duplicate G6 pack (`governance/packs/F-050/` and `governance/packs/050-design-system-and-modern/`): keep one, under `050-design-system-and-modern`.
- Raised rate-limit profile for `fs_acc_01`: confirm in the notes that only the test set-up can load it. No non-test path may read it.

Then stop at the pr gate.
