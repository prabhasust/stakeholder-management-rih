# Independent review: pr gate

Blocking findings: 6

Pass: 1. Verdict: **Not ready.**

**Gate state first.** G2 and G3 pass. G4 is **STALE** for `tasks.md`: the converge run appended Phase 3 (T041 to T045, all unticked, uncommitted). You re-approve it at this gate. The G5 pack was written before that and still says all tasks are ticked and G4 passes.

Reviewed: `2efaa94..HEAD` plus the working tree, against `chore/sdd-factory-setup`.

## Blocking

1. **The branch is behind its base, and a screen that FR-056 names is not themed.**
   - Where: `implementation-notes.md` row T028; `evidence/after/side-by-side.md` "Not on the base".
   - What is wrong: F-028 (Ask pane) merged into `chore/sdd-factory-setup` on 7 Dec at 06:30 (`187b121`). The builder checked `main` and recorded that no screen had reached the base. FR-056 and A-11 require the Ask pane to be themed here, and T028 is ticked.
   - Also affected: the base adds `features/ask/**`, including its own `ask-pane.css`. It changes `Header.tsx` and `Shell.tsx`, which this branch rewrote, so conflicts are likely (inferred; I did not run a merge). F-028 puts its Ask button straight into the old header places, not through the new `registerHeaderControl`. The base is also on pack 2.10.0, and this branch's generated files say 2.9.0.
   - Fix: merge the base. Wire the Ask button into the new header. Theme the pane test first, add its screen-list entries and pictures, regenerate the pack outputs, then run every check again.

2. **The new kind pills can put the stakeholder list into a refused request.**
   - Where: `apps/web/src/features/register/StakeholderListPage.tsx:91-99` and the filter set at about line 200.
   - What is wrong: "Filter by role seen" stays offered when the "Organisations" pill is chosen, and a role filter survives a switch to that pill. The list then sends `roleSeen` with `kind=organisation`. The door refuses this with 400 (`services/bff/src/api/register-doors.ts:200`, and the F-014 contract says so). The user gets an error that trying again cannot clear.
   - Related: the person "status" filter is also offered under "Organisations", where it is applied to the organisation's status reference value. The file's own comment says that is why `/organisations` hides it.
   - FR-060 requires filters that use only what the door accepts. No test covers a pill together with a filter. This is from reading the code, not from a browser run.
   - Fix: when the kind is organisation, drop `roleSeen` and `status` from the view and do not offer them. Add a failing test first.

3. **A Home row item shows its kind by icon only (T041).**
   - Where: `features/shell/components/pages/HomeRowCards.tsx`, `RowItem`.
   - What is wrong: there is no chip with the kind's word. FR-064, FR-051 and Story 0 scenario 6 require one. Nothing shows today, but the first feature to register a card would break the rule.
   - Fix: build T041.

4. **Home's KPI strip is not in a card (T042).**
   - Where: `shared/theme-components/KpiStrip.tsx` and its CSS; visible in `evidence/after/shell-home-light.png` and `-dark.png`.
   - What is wrong: the two figures sit on the page background. design-system §8 requires one card with hairline dividers, and `side-by-side.md` records Home as matching.
   - Fix: build T042 and retake the pictures.

5. **Home has no "Recent interactions" card (T043).**
   - Where: `HomeBoard.tsx`.
   - What is wrong: FR-064 and design-system §10 require it, with a designed empty state until F-016.
   - Fix: build T043 and retake the pictures.

6. **Several answer-key cases are never used by a behaviour test (T044).**
   - Where: `tests/e2e/design-home.spec.ts`, `HomePage.test.tsx`, `tests/unit/shell/components/shell-theme.test.tsx`.
   - What is wrong:
     - `FAM-HOME-TILES-ALL`, `FAM-HOME-ROWS-*`, `FAM-HDRCTL-1` and the three greeting entries are only checked for existence or shape.
     - The browser greeting test types its own clocks on 7 Dec, not the key's reference date of 1 Dec. It does not compare the name.
     - Tiles are checked for 2 of the 6 profiles.
   - FR-030 and SC-014 ("100% of seeded users") are therefore not shown.
   - Fix: build T044.

Items 3 to 6 need G4 re-approved first. If you would rather drop any of them, amend the spec; do not leave the requirement standing. Phase 3 also takes the list to 45 tasks, over the cap of 40.

## Worth fixing

**Evidence to complete before approving** (run it after the merge in item 1):
- There is no single all-green `npm test` run.
- The whole browser suite was not run again after its failure was fixed.
- `gitleaks detect` was not run.
- `npm run probe` is incomplete: the record doors, including `register-counts`, were not tested.
- `check_traceability.py` fails (I ran it): FR-059 to FR-062 and FR-065 have no task, and T039, T040 and T045 have no trace id.

**Product and spec**
- `design-system.md` §12.1: the information control beside "Roles across linked records" is missing (T045).
- FR-064 puts "Reports" and "Settings" at the sidebar foot, and they are not there. The owner accepted that sidebar, so amend FR-064 or ask for the change.
- `StakeholderCards.tsx`: the column "Title" became "Position". FR-043 says page text does not change; design-system §9 says "position". Record which wins.
- FR-061 says the panel reads only the fields it shows. `StakeholderPanel.tsx` `personSummary` calls the full record door plus the card view, so each selected row is a full record read and is logged as one. Either say so in the spec or use a narrower read.
- `HomeRiskCard`: the grid's `trust` is never drawn or checked, while row items without trust are dropped. Settle this before F-023 registers a grid.

**Evidence and records**
- The dark and contrast pictures are taken in the Teams frame (`design-screens.ts`, `?host=teams`). They show no brand block, breadcrumb or search. `side-by-side.md` does not say so.
- `framework-record-light.png`: the timeline and AI columns sit on the page background and the record title is not serif. `side-by-side.md` marks the screen as matching (FR-049; this page exists in simulated mode only).
- Waiver WVR-F051-01 is named in `G4.yaml` but has no file.
- `test-results/` has a rewritten tracked file and a new untracked one. Do not commit them by accident.
- Refresh the G5 pack after the fixes. It also measures the change against `main`, not the real base.

## Assumed defaults for the approver

| Default | Where |
|---|---|
| Greeting hours and first name (Q6); hero button only with its tile (Q7) | spec Clarifications |
| The count line reads "More than 25 stakeholders", not a total, although FR-060 asks for a result count | notes, "Decisions taken by default" |
| No column sorting, although design-system §9 asks for it | same |
| Search box says "Search people, records and topics", but the palette finds only pages and records on screen | same |
| No period control on Home; bar rows replace donuts, with no hidden table | same |
| Pack version not raised (item 1 changes this) | same |
| Second-brand check skips the style-guide preview | same |
| Every-screen speed run deferred by the owner; 29 screens measured | T033 |
| D14, REG-004 and glossary items (OI-F051-04, -05, -07) | open items |

## Checked and found sound

- **Count door** (`organisation-type-counts.ts`): it reads as the signed-in user through the list's own read, refuses any query parameter, gives no partial count over the cap, and returns no record id or name. Its tests compare with the answer key and cover 401, 403, 429, the cap, access-log failure and the five store faults. I read these tests and did not run them. Access rules are proved only against mocks.
- **Home card registry:** a refused read draws nothing, links that leave the hub are dropped, and each row holds at most 5 items.
- **Pictures counted:** 59 in `evidence/after/`, which matches 51 light entries (the number in the notes) plus 4 screens in dark and contrast. 32 in `evidence/phase1/`. I looked at a sample, not all of them.
- **Pack outputs:** the theme sample holds 5 cards, one for each of the four kinds. The answer key and sample rebuild byte for byte.
- **Tests I ran:** `families-pack`, `HomePage`, `StakeholderListPage` and `home-card-registry`: 4 files, 60 passed. Build, lint, type check, the full suite and the browser suite: not run by me.
- **Residency:** passes, with 12 processing locations unrecorded.
- **Protected files:** the only changes under `governance/` are this feature's approvals, packs and stop notes. No new dependency.
- **"How to read this change"** is present and follows the diff.
