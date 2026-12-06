# Independent review: tasks gate

Pass: 1

Blocking findings: 5

Reviewed `tasks.md` and `analysis.md` against `prompts/independent-review.md`, E05 and the tasks section of `prompts/author-self-check.md`. **Observed** means I ran or read it in this session; **Inferred** means I reasoned it. No tests were run, because no code exists yet. `check_gate.py --feature 051 --gate G3` passed (**Observed**).

## Blocking

- **B1. `tasks.md` T006, T007, T016, T017, against FR-043 and the merged view toggle.** A `ViewToggle` already exists in `apps/web/src/shared/records/ViewToggle.tsx`. `RecordList` and `StakeholderListPage` use it (**Observed**).
  - Its buttons are named "Table" and "Cards", and it shows "Showing as a table" or "Showing as cards".
  - T007 builds a second `ViewToggle` in `theme-components/` with icon buttons. `contracts/families-ui.md` §4.5 names them "Card view" and "Table view".
  - `framework-list`, `register-list-and-pages`, `register-badges`, `register-accessibility`, `design-people-directory` and `design-polish` find the old names (**Observed**).
  - Built as written, behaviour tests and DOM text change, which FR-043 forbids. If only the new component is added, the framework lists keep the old control and FR-052 is missed.
  - Fix: T006 and T007 restyle the existing component as joined icon buttons, keeping its names, test ids and words (the words may be visually hidden). Do not add a second one. A person records that this overrides the names in §4.5.

- **B2. `tasks.md` T033, against FR-025, NFR-002 and SC-008 (analysis C1, still undecided).** The spec requires the page performance test for every screen of FR-056. T033 names five pages.
  - `tests/performance/themed-pages.perf.ts` already loops over every entry of `DESIGN_SCREENS` (**Observed**), so full coverage needs no new task.
  - Fix: T033 measures every screen in the list that can be loaded, names any state it cannot load, and raises the 30-minute timeout if needed. The alternative is a spec change approved by a person.

- **B3. `tasks.md` T012 and T013: DEC-F051-14 is due at this gate and is still open (analysis C2).**
  - T012 says both counting methods are tested, while T013 builds one. The test for the unbuilt method cannot pass.
  - I found no aggregate or group-by support in `packages/`, `services/` or `mocks/record-store/` (**Observed**, text search). "Aggregate" would therefore need a new connector operation, which `connector-impact.md` rules out.
  - Fix: record the choice in the G4 approval. I recommend the capped page walk. Then T012 tests that one method, including the cap, and T013 drops the mock "grouping read" if nothing calls it.

- **B4. `tasks.md` T012 and T036: the count read's failure controls have no test.**
  - Threat T-51-07 requires the same access logging as the list door, and `503 log_unavailable` with nothing counted if logging fails. No task mentions it. T036 lists only T-51-01, -02, -04 and -10.
  - The record store's fault modes include `bad_data` and `duplicate` (`mocks/record-store/faults.ts`, **Observed**). T012 and the "five fault-mode tests" row list "refused" and "unauthenticated" instead (E05 check 5).
  - In a page walk, a duplicated row inflates a count, and a malformed page can give a partial one.
  - Fix: add to T012 the access-log entry, the log-failure 503, `bad_data` (503, no partial count) and `duplicate` (counted once).

- **B5. `tasks.md` T027, T029, T032, T035: nothing makes the screen list complete.**
  - The theme checks, accessibility run and G5 screenshots all run "over the route list".
  - `tests/e2e/design-screens.ts` already exists with 12 entries (**Observed**). It has no dialogs, access refused, hub unavailable, privacy notice, more panel, user menu, palette, not-ready pages, sign-in message states, framework record page or style guide.
  - T027's test compares only the routing table with the plan. Dialogs and states are not routes, so they can be left out and every check still passes.
  - This breaks FR-044, FR-056, SC-007 and SC-017, and the owner's "every screen" decision.
  - Fix: T027 adds an entry for every row and named state of the plan's "Screens" table, with a test that fails when one is missing.

## Worth fixing

**Count read and Home**
- T012, "403 ... indistinguishable from a user who may open none": the contract (`families-ui.md` §6.2) gives 403 for no register role and 200 with zeros for no records. Only the screen looks the same. The answer-key schema's one empty profile is `no-register`, so `FAM-ORGTYPE-NONE` has no obvious user for the 200 case. Say which seeded user gets 200 with zeros.
- T014 is missing these cases:
  - count read 403 shows the empty state with no explanation (T-51-05);
  - count read 429 or 503 shows the general message in the two chart cards only;
  - Home card 429 (analysis I2);
  - a markup title shows as text (T-51-03);
  - exactly one count request per visit (T-51-06);
  - at most 5 items per row;
  - a risk grid with a missing cell shows the empty state.
- T014 "Other types beyond 8 groups" and T012 "at the cap": the pack has three active organisation types (`register-plan.json`, **Observed**) and nowhere near 5,000 records. The tasks forbid hand-written fixtures. Allow generated component input for the donut and a test-set cap for the door.
- T002 omits two things the counts need: a record with no type (`data-model.md` §4) and an archived record that must not be counted.
- T013 names `mocks/records/**`, which does not exist; the mock is `mocks/record-store/`. It also omits the mock specification line from `connector-impact.md`, regenerating `register-types.ts` (`npm run generate:api-types`) and the register door inventory test.

**Order and phase 1**
- T018 runs no browser suite apart from screenshots, no second-brand run and no security scan. `test-strategy.md` puts TS-22 in phase 1, and `quickstart.md` steps 5 to 7 run `test:e2e` before the stop. Add them, so the coordinator does not review a shell that has broken behaviour.
- T018 and T035 reuse `design-screenshots.spec.ts`. It is F-050's: it writes into `specs/050-.../evidence/`, skips unless `DESIGN_SHOTS` is set, and uses 1280 by 900 full page (**Observed**). Use a separate F-051 spec at 1280 by 800.
- Some tests cannot pass at their build task: T001 stays red until T013 (analysis I1). T004(e), icons, needs T007 or T009, although T005 names TS-04.
- T008 "every route of the Screens table" includes screens with no shell and screens not yet restyled (analysis I3).

**Test strength**
- T008 checks that header controls are absent until registered, but not that a registered Ask or capture control appears (`FAM-HDRCTL-1`).
- T029 can pass on an unthemed screen with no card title. Require one page title and at least one `Card` on every screen, and plant a bad example for each of the five checks, not only uppercase.
- T032, T033, T034 and T036 name no planted failing example, although the file's own rule asks for one.
- T-51-14 (check that `package.json` gains no dependency) is in no task.

**Hand-offs and records**
- T037's CI proposal omits the FR-057 browser checks and `test:e2e:second-brand`. `npm test` does not run them, so FR-057's "run in the normal suite" would not hold in CI.
- T038's moved-out list omits FR-010, FR-011 and FR-018, which are inside the spec's moved ranges.
- `analysis.md` reports 0 critical and says G4 may be approved. It does not mention B1, B4 or B5.

## Assumed defaults for the approver (confirmed by approving)

| Item | Default | Note |
|---|---|---|
| Q6, A-07 | Greeting changes at 12:00 and 17:00 Canberra time; first word of the display name | Product owner |
| Q7, P-04 | Hero "Log an interaction" only where the tile shows | Product owner |
| A-11 | F-016 and F-028 screens are on the base before G5 | Coordinator, due now; T028 handles either outcome |
| OI-F051-09 | Sign-in mark letter from `appName`, else "S" | Tech lead, due now |
| OI-F051-11 | Keep one Home help line | Coordinator, phase-1 review |
| OI-F051-04, -05 | D14 confirmed; REG-004 not engaged (interim) | Compliance owner, G5 |
| DEC-F051-14 | Not a default to accept silently | See B3 |

## Checked and found sound
- There are 38 tasks, within the cap of 40. Phase 1 is T001 to T018 and ends with an explicit stop.
- Behaviour work is ordered test task, then build task.
- The "Coverage" table gives each kept FR, NFR and SC at least one task. I did not rerun `check_traceability.py`.
- The three G3 colour decisions are carried in T004, T005, T014 and T015.
- The count door has grant and refusal tests (401, 403), a ring-fencing surface entry and `npm run probe` (T012, T036).
- The Home card tests cover 403, 404, 503, empty, trust facts from the reply and foreign links.
- No task writes a human-owned file, and CI work goes to `pipeline/proposed/`.
- Test data is synthetic and generated, and T037 names what a person runs in sandbox mode.
