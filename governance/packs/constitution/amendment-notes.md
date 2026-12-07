# Constitution Amendment Notes: F-051 Replanning (Design system families for work items and the feed)

**Ready for review.** **Decision: one MINOR amendment, 1.4.0 → 1.5.0.** A new principle, P21
("A screen is built when it is seen"), is added. No principle is modified or loosened.
`.specify/memory/constitution.md` is not edited (SHA-256 `973481983343…`, 1.4.0). The proposed
text is in `constitution.draft.md` (SHA-256 `78ee5719561f…`, **Observed**).

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

P21 meets (a) and (b).

## Evidence reviewed

- `tasks.md`: **one Convergence phase**, Phase 3 (T041 to T045; Observed by reading the file).
  - T041: a kind shown by icon alone on Home rows (partial).
  - T042: the KPI strip not drawn as the design's one card (partial).
  - T043: the "Recent interactions" card missing from Home (missing).
  - T044: Home and header tests used typed-in expected values in place of the answer key (partial).
  - T045: the "Roles across linked records" information control missing (partial).
- `review/coordinator-review-phase1.md`: the person page was "Blocked" and still showed the old
  layout, with seven differences from `design/design-system.md` §12.1, while its tests passed.
- `review/pr-feedback-1.md` (and `-2`, the same text plus a resume note):
  - item 5: the framework record page was not in cards and had no serif title;
  - item 6: the dark and contrast pictures were taken in the wrong frame;
  - items 1 to 4: filter, column and trust fixes.
- `review/pr-feedback-3.md`:
  - item 3: a page name was cut off at 1280 px;
  - the approver did **not accept** moving F-050's "status chips share one line" check from
    1280 px to 1440 px.
- `review/pr-feedback-4.md`: the full runs at pack 2.11.0, and the 1280 px long-pair check.
- `review/owner-acceptance.md`: the product owner accepted the first screen in the browser.
- `implementation-notes.md`, the sections:
  - "Tests written after the code" (three browser specs);
  - "Test changes for the code owners" (the 1440 px move, marked **Confirm**);
  - "Cases that do not fit at 1280 px".
- `analysis.md`: "Constitution alignment issues: none".
- The F-050 replanning notes (`3b34a47`), lesson "Visual defects … found from the
  after-screenshots". They called it the first instance and left it as review practice.

## The amendment: P21, a screen is built when it is seen

**Why it is earned.**

(a) **Recurring.** In F-050 and now F-051 the tests passed, but the screen differed from the design. The
differences were found only by looking at pictures:
- F-050: PR feedback 1;
- F-051: the phase-1 coordinator review, four of the five convergence tasks (T041, T042, T043,
  T045), PR feedback 1 item 5 and PR feedback 3 item 3.

Each cost a review round. No principle names design conformance:
- P13 covers WCAG only;
- P10's "served when started" covers routes, doors, jobs and mocks, not how a screen looks.

(b) **A rule for every later feature.** `design/design-system.md` version 2 says it is "the
design reference for every feature that changes a screen". Without a constitution rule, a later
plan's Constitution Check does not have to list the screens, viewports, themes and states it
will show. In F-051 that list existed only because Amendment A of `tasks.md` added it by hand.

**What it adds.**
- A screen that a feature adds or changes follows the accepted design reference and reuses its
  parts. This restates P3 for screens.
- It counts as built only when all three hold:
  - pictures of the started system exist, in the states the plan lists;
  - each picture was compared with the reference;
  - each difference was fixed or recorded.
- A passing test with a differing picture is a gap.
- A screen check is not moved to another size, theme or state to make it pass. This puts in
  writing, for screens, the approver's F-051 decision against the 1440 px move. It applies the
  existing P10 "do not weaken a test" rule; it does not loosen anything.

**Control.** Review-only: the plan review and E06/G5. The gate catalogue has no design-conformance
control. A person could add one later, for example a G5 rule that fails without a side-by-side
file per changed screen.

## Lessons looked at and not added

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Tests written after their code: three browser specs, and phase-2 checks that passed the first time | Notes "Tests written after the code" | P10 1.1.1 already makes this a reported gap, and it was reported. This recurs in every feature since F-004. Earlier replannings found that the missing piece is a **control**, not wording. **PROPOSAL (repeated):** an E06 reject rule or a commit-order check, and the tasks template stops calling tests "optional" |
| Tests used typed-in expected values in place of the answer key | T044; F-050 lesson F-1/F-2 | Second instance. F-051's own task rules already required the answer key, and the gap still happened, so more wording would not prevent it. **PROPOSAL (repeated from F-050)** for the synthetic-data owner and tech lead: a lint or review rule that flags record literals in tests that start the system |
| An icon was the only signal of a kind | T041 | P13 (WCAG 2.1 AA, 1.4.1) already requires another signal. P21 now adds picture review, which is how this gap was found |
| Duplicate SC-019 and SC-020 ids in `spec.md` | Notes "Seen and not changed"; PR feedback 1 | Caught by review and fixed (SC-021, SC-022). One instance. The traceability script could check for duplicate ids (**PROPOSAL** for its owner) |
| Pack-version collision (2.11.0, GEN-017, GEN-009-R7) | PR feedback 1 §2, 3 and 4 | **Sixth feature running.** It is a process cost, not a product principle. **PROPOSAL (repeated):** one coordinator step assigns the pack version at merge |
| Edits outside the feature's folder (F-010, F-013, F-014, F-006, F-050 contracts and tests) | Notes "Plan documents updated"; CR-F051-01 to -04 | Covered by P3 1.4.0 and Article 8 rule 2. Each edit has a CR and a G5 row. **PROPOSAL (repeated):** a CI or E06 check on changed files outside the feature's paths |
| 45 tasks over the cap of 40 | PR feedback 1 §4 | The cap is a process setting, not a principle. The coordinator logged the exception |
| A Home grid card with no trust facts was shown | PR feedback 1 item 5.4 | P7 (fail closed) already required it to be dropped, and the review caught it. The rule held |
| Speed runs deferred (WVR-PERF-01) | Notes "Speed (T033)" | An owner decision under P12 and a waiver. It is not a gap in the rule |

## Decisions every later feature must follow (besides P21)

F-051 adds these shared parts:
- the version 2 tokens;
- the components of `design/design-system.md` §8 (`KpiStrip`, `ListRow`, `IconTile`,
  `StatusBar`, `DetailPanel`, form parts and others);
- the Home card and header-control registries (ADR-F051-01);
- the capped count read (ADR-F051-03, DEC-F051-14).

P3 1.4.0 already makes later plans reuse these and name them. P21 now makes them follow the
design reference. The parts themselves are feature contracts, not constitution text.

## Outcome

- **Version:** 1.5.0, last amended 2026-12-08.
- **Changes in the draft:** P21 added, one amendment-log row, five source rows, and the sync
  impact report.
- **Needs input:** `design/design-system.md` still says "version 2, a draft for the product owner's
  acceptance". The owner accepted the first screen built from it (`review/owner-acceptance.md`, 7
  Dec 2026), and F-051 is merged. P21 names "the design reference the product owner has
  accepted". The owner should confirm that version 2 is that reference, and update its status
  line, which is not this stage's file.
- **Still open from earlier rounds:**
  - Part C rule 6 says the roadmap "is not present in this checkout", but it is there. This is a
    patch-level fix for a person.
  - The tasks template still says tests are "optional".

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.4.0 (current) | `973481983343` |
| `governance/packs/constitution/constitution.draft.md` | 1.5.0 (proposed) | `78ee5719561f` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `design/design-system.md` | Version 2 | `36081df7bf72` |
| `specs/051-design-system-families-for/spec.md` | As merged (`792650c`) | `bc2126e91d5f` |
| `specs/051-design-system-families-for/plan.md` | As merged | `e9fecf067cea` |
| `specs/051-design-system-families-for/tasks.md` | As merged | `436ae6b7ab1d` |
| `specs/051-design-system-families-for/analysis.md` | As merged | `d6c78e19d6de` |
| `specs/051-design-system-families-for/implementation-notes.md` | As merged | `220177d1f26f` |
| `specs/051-design-system-families-for/review/coordinator-review-phase1.md` | As merged | `313c57142af5` |
| `specs/051-design-system-families-for/review/pr-feedback-1.md` | As merged | `befaf7971f01` |
| `specs/051-design-system-families-for/review/pr-feedback-2.md` | As merged | `a27ce8224c22` |
| `specs/051-design-system-families-for/review/pr-feedback-3.md` | As merged | `96799ed80798` |
| `specs/051-design-system-families-for/review/pr-feedback-4.md` | As merged | `ff33551b0f57` |
| `specs/051-design-system-families-for/review/owner-acceptance.md` | As merged | `3fc832cbb785` |
| `governance/packs/constitution/amendment-notes.md` (F-050 replanning, `3b34a47`) | As committed | see git `3b34a47` |
