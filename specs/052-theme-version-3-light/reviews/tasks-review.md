# Independent review: tasks gate

Pass: 2

Blocking findings: 1

Verdict (E05): Not ready. All pass 1 findings are fixed. One fix brought in a wrong line height for the risk grid; two lines in T016 and T017 correct it.

`check_gate.py --feature 052 --gate G3` passed (WVR-001 note). The hashes of `tasks.md`, `analysis.md`, `traceability.md` and CR-F052-01 match the G4 pack.

## Blocking

- **N1. `tasks.md` T016 ("Risk grid") and T017 (`home.css`): the risk count is given the wrong line box, so each cell gets about 20 px shorter** (FR-004, FR-011).
  - Both tasks, as revised for B1, set the count to `--line-box-number`. That is the KPI number's measure, expected 38.4 px (data model §3).
  - `.risk-cell` (`home.css` lines 93 to 100) sets 40 px text and no line height, so it inherits 1.47 from `body` (`base.css` line 14). Its base line box is about 58.8 px (calculated, not measured).
  - FR-004 says every line box keeps its base height. `theme-v3-ui.md` §2 names `--line-box-number` as the "usual measure", and says under the table that an element whose base height differs keeps its own.
  - No check would catch it. T016 would assert the shorter value, and `before.json` has no risk grid, so T029 cannot compare it. It would first show when F-023 fills the grid.
  - Fix: T017 adds a named measure in `layout.css` (for example `--line-box-risk-count`) holding the base value. T016 reads that value from the planted grid on unchanged styles and asserts it, in place of `--line-box-number`.

## Worth fixing

- None.

## Earlier findings (pass 1)

| Finding | State |
|---|---|
| B1: new band ink and track colours not drawn | Fixed (T011, T016, T017). See N1 for the line box |
| B2: FR-003 rows untested, colours not built | Fixed (T014, T016, T017) |
| Sidebar focus-ring assertion | Fixed (T015, T025, CR-F052-01 D) |
| V3 checks under the second brand | Fixed (T026) |
| Apply-step refusal for the five new colours | Fixed (T010) |
| Compact density in the layout comparison | Fixed (T003, T029). Research R-06 and data model §6 still say comfortable only; `review/impact.md` records this |
| Cast check over `target.html` | Fixed (T030) |
| Secondary button | Fixed (T016) |
| Other breakpoints in the design document | Fixed (T028) |

## For the approver

- **Analysis I1 (More panel, 3 pictures instead of 6).** The G3-approved plan already states this. Record it at G4 so SC-004 does not read as failed.
- **Analysis G1.** `test-strategy.md`, the two ADRs and the two CRs are not pinned by G3. Pin them at G4. CR-F052-01 D gained two test files after G3 (`design-accessibility.spec.ts`, `design-polish.spec.ts`). Both are look assertions.
- **Assumed defaults.**

| Question | Default | State |
|---|---|---|
| Q6: primary button in the dark set | Light navy-blue fill `#A9BCEB`, label `#101A33` | Accepted under DLG-001 (OI-F052-02). `spec.md` still says "assumed - pending review" |

## Checked and found sound

- Still 33 tasks in the same order, under the limit of 40 in the feedback.
- The sidebar focus-ring test is changed before the override is removed, and T015 comes after the token change, so it can fail first.
- The three compact-density screen ids exist in `design-screens.ts`, and `srih.density` is the app's own key.
- The names `target.html` shows in the places T030 reads are in the synthetic seeds (spot check of Madhav Ishikawa and Adele Garrick).
- The added `design-polish.spec.ts` line 83 does assert weight 700 today.
- No revised task skips or deletes a test, writes a human-owned file or runs a speed test.

## Not run

- Tests, build, lint, type check, the browser suites and the contrast report. No coverage report exists at this stage.
- The G4 gate check, as the review rules require.
- Only this file was written.
