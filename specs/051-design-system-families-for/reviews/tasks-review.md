# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Checked the revised `tasks.md` and `analysis.md` against pass 1, tasks feedback 1 and the code they name. **Observed** means I ran or read it in this session; **Inferred** means I reasoned it. No tests were run, because no code exists yet.

## For the approver first

- **G3 is STALE** (**Observed**, `check_gate.py`) for `plan.md`, `data-model.md`, `research.md`, `cost-model.md`, `threat-model.md`, `contracts/families-ui.md` and `contracts/families-answer-key.schema.json`. Tasks feedback 1 needed these edits. The G4 pack lists the same seven. Re-approve them with G4.
- Some of the revision is not committed (`git status`: `tasks.md`, `plan.md`, `analysis.md`, `review/impact.md` and the pack folder). Commit before recording the approval. The `tasks.md` and `analysis.md` hashes match the G4 pack (**Observed**).

## Earlier findings

| Pass 1 finding | State |
|---|---|
| B1, second view toggle | Fixed. T006, T007 and `families-ui.md` §4.5 restyle the existing component and keep its names, test ids and words |
| B2, performance on five pages | Fixed. T033 measures every entry and fails if measured plus named does not equal the list |
| B3, counting method undecided | Fixed. Capped page walk in T012 and T013. `listAll` already reports an incomplete read and counts each id once (**Observed**) |
| B4, count read failures untested | Fixed. T012 and T036. The expected statuses match the store-failure mapping in `record-door-problems.ts` (**Observed**) |
| B5, screen list incomplete | Fixed. T016, in phase 1, with a completeness test |
| Worth fixing: count read and Home (five items) | Fixed |
| Worth fixing: order and phase 1 (four items) | Fixed |
| Worth fixing: test strength (four items) | Fixed. The T029 change causes the first item below |
| Worth fixing: hand-offs and records (three items) | Fixed |

## Blocking

None.

## Worth fixing

These come from the fixes. Each would show up as a failing test during the build, so the implementer can settle it and note it in `implementation-notes.md`.

- **`tasks.md` T029(b), "every screen has one page title" with no entry excluded.** Hub unavailable shows a message and a button, with no heading (`HubUnavailable.tsx`, **Observed**). Adding a title would change DOM text, which FR-043 forbids. My pass 1 wording caused this. Fix: require the page title only where a screen has one today (the shell pages and sign-in), and require at least one `Card` everywhere.
- **`tasks.md` T016 and T035, the more panel exists only at phone width.** T016 opens it at 375 wide. T035 asks for every entry at 1280 by 800. The F-050 specs that loop over the list set their own widths, for example 1280, 768 and 320 in `design-polish.spec.ts` (**Observed**). Fix: give a screen entry its own width, which those specs and T035 respect, and record that this one screenshot is at 375.
- **`tasks.md` T016, row 27 of the plan's "Screens" table.** It is "any other screen", so it can never have an entry, but the test fails on any row without one. Only rows 25 and 26 are excused. Fix: excuse row 27 too.
- **`data-model.md` §4 and `tasks.md` T012, a live person at an archived organisation.** The counts leave archived records out. Neither file says whether that person counts under the organisation's type or under "No type set". A walk that lists only live organisations would give "No type set" (**Inferred**). Fix: state the rule and add the case to T002.

## Assumed defaults for the approver (confirmed by approving)

| Item | Default | Note |
|---|---|---|
| Q6, A-07 | Greeting changes at 12:00 and 17:00 Canberra time; first word of the display name | Product owner |
| Q7, P-04 | Hero "Log an interaction" only where the tile shows | Product owner |
| A-11 | F-016 and F-028 screens are on the base before G5 | Coordinator, due now; T028 handles either outcome |
| Hidden organisation | A person whose organisation the user may not open counts as "No type set" | Tech lead, due now |
| Count cap | `503 count_limit_reached`; setting `register.countRecordCap`, default and maximum 5,000 rows per kind | Tech lead, due now |
| OI-F051-09 | Sign-in mark letter from `appName`, else "S" | Tech lead, due now |
| OI-F051-11 | Keep one Home help line | Coordinator, phase-1 review |
| OI-F051-04, -05 | D14 confirmed; REG-004 not engaged (interim) | Compliance owner, G5 |

## Checked and found sound
- 38 tasks, within the cap of 40. Phase 1 is T001 to T019 and ends with an explicit stop, in both `tasks.md` and `plan.md`.
- `check_traceability.py --feature 051 --stage tasks` passed: no requirement without a task (**Observed**).
- The count door has grant and refusal tests, the access-log and log-failure cases, all five store fault modes and a ring-fencing surface in the same phase.
- Test tasks still come before their build tasks.
- `analysis.md` gives one critical count, 0.
- No task writes a human-owned file, and CI work goes to `pipeline/proposed/`.
