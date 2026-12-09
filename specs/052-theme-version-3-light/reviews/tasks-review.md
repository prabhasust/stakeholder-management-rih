# Independent review: tasks gate

Pass: 3

Blocking findings: 0

Verdict (E05): Ready for human decision. The one blocking finding of pass 2 is fixed, and the fix breaks nothing I found.

`check_gate.py --feature 052 --gate G3` passed (WVR-001 note). The hashes of `tasks.md`, `analysis.md` (and its pack copy) and `traceability.md` match the G4 pack.

## Blocking

- None.

## Worth fixing

- None.

## Earlier findings

| Finding | State |
|---|---|
| Pass 2, N1: the risk count was given the KPI number's line box | Fixed (T016, T017) |
| Pass 1, B1, B2 and the seven smaller points | Fixed (confirmed in pass 2; this revision does not touch their text, apart from the N1 lines) |

## For the approver

- **Two G3-approved texts now differ from the tasks.** `contracts/theme-v3-ui.md` §2 (risk grid row) names `--line-box-number`, and `data-model.md` §3 does not list `--line-box-risk-count`. The note under the §2 table allows an element to keep its own base height. `review/impact.md` records both.
- **Research R-06 and data model §6** still describe a comfortable-density capture only. T003 and T029 also capture compact (`review/impact.md`).
- **Analysis I1 (More panel, 3 pictures instead of 6).** The G3-approved plan already states this. Record it at G4 so SC-004 does not read as failed.
- **Analysis G1.** `test-strategy.md`, the two ADRs and the two CRs are not pinned by G3. Pin them at G4. CR-F052-01 D gained two test files after G3 (`design-accessibility.spec.ts`, `design-polish.spec.ts`). Both are look assertions.
- **G4 pack §4** says no third review pass has been made. This file is that pass.
- **Assumed defaults.**

| Question | Default | State |
|---|---|---|
| Q6: primary button in the dark set | Light navy-blue fill `#A9BCEB`, label `#101A33` | Accepted under DLG-001 (OI-F052-02). `spec.md` still says "assumed - pending review" |

## Checked and found sound

- The uncommitted change to `tasks.md` is two lines, in T016 and T017. Task count, order and trace ids are unchanged.
- The base values the reading depends on are right: at `0f299759`, `font.size.title.1` is 40px and `line.height.body` is 1.47 (`packages/design-tokens/tokens.ts` lines 88 and 92).
- `.risk-cell` takes its size from `--font-size-title-1` (`home.css`), so setting that property on the planted grid restores the base size after T011 has changed the token.
- No task before T016 changes the line height the risk cell inherits, so the reading is the base height.
- The new assertion can fail first: on unchanged `home.css` with the new tokens, the line height is smaller than the base reading.
- T017 puts the same reading into `--line-box-risk-count`, and the test holds it as a number, so a wrong measure in `layout.css` fails.

## Not run

- Tests, build, lint, type check, the browser suites, the contrast report and `check_traceability.py`. The 58.8 px figure is calculated, not measured. No coverage report exists at this stage.
- The G4 gate check, as the review rules require.
- Only this file was written.
