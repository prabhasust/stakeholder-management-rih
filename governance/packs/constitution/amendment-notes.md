# Constitution Amendment Notes: F-035 Replanning (Activity feed and light social features)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**).

**For a person to look at first:** follow-up 1 below. Many F-035 tests were written after their
code. Each one was reported as a P10 gap, but none was ever seen to fail.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- In full: `reviews/pr-review.md` (pass 1), `tasks.md` Phase 11 and Phase 12 (Convergence),
  the G5 record's notes.
- In part: `implementation-notes.md` (the GAP, ASSUMPTION and OPEN entries, run 10 and the
  close-out run).
- Not read: `spec.md`, `plan.md`, `analysis.md` (hashed only).
- **Convergence:** one task, T085. FS-DQ-05 (the weekly digest is out of scope) had a task but
  no test that named it. This is a traceability gap on an out-of-scope requirement. It is a
  single case, and `check_traceability.py` found it, so the control worked.

Checks run in this stage: `check_gate.py --gate G0` (passed). No test was run. Test results below
come from the files (**Inferred**).

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Many tests were written after their code and never seen to fail (T006, T007, T027 to T029, T034, T042, T044 to T053, T058, T063, T067, T078 and others) | Notes, "GAP (P10)" entries | P10 (1.1.1) already says a test never seen to fail "does not meet this principle: report it as a P10 gap for the code gate to decide". Each one was reported. The principle worked as written, but the work was done in the wrong order. Adding text would not change that; a control would. See follow-up 1 |
| An owner decision (DEC-F035-COORD-04, post cards) was made mid-build with no spec, CR or task | PR review blocking 2; G5 notes | One instance. It was settled through the existing route: owner option A, test first (`FeedInteractionCard.test.tsx` failed first), pictures under P21, and the rest went to CR-F035-07. Article 8 and Part C already cover changes to approved artifacts |
| Pack growth broke other features' tests that pin the whole pack (`framework-pack-items`, `accountability-pack`, `interaction-pack-items`, `messaging-seed` and others) | PR review "worth fixing"; notes, run 10 | This keeps happening: F-033's follow-up 5 lists six features and asks the next replanning to weigh a rule. Weighed here: P10's answer-key rule (1.6.0) already forbids expected results typed into a test. These are older tests, written before 1.6.0, and merged features are not re-opened. F-035 retyped their values instead of moving them to the answer key. That is a backlog item for the pack owner, not a missing rule. See follow-up 2 |
| `relationship-budgets` (F-025) failed: 70 store calls against a budget of 62 | PR review blocking 1; G5 | The G5 notes say it fails the same way on the base. It goes to the end-to-end pass under WVR-PERF-01. P12 worked: the failure was blocked and then waived by a person, not hidden |
| Pack version, mock rule ids, section number and record codes clashed at the base merge (renumbered to 2.27.0, RS-36, RS-37, section 30) | Notes, run 10 | Keeps happening when features are built side by side. F-033's replanning already found it covered by P3 and WVR-SEED-01 |
| Plan documents left with plan-time numbers | G5 notes; T084 | Housekeeping. A mapping is in `how-to-read-this-change.md`. The architecture rollback was fixed (`80c230f9f`), so P17 was applied |
| The started system refused the seed without review records | Notes, run 10 | A tooling issue, covered by WVR-SEED-01 |
| The word "post" is banned in web names (TS-25), so the post card is named `FeedInteractionCard` | Notes, run 10 | A feature-level naming choice. No principle is involved |

## Decisions every later feature must follow

None needs constitution text. The shared feed card (`apps/web/src/shared/feed/`), the header
action and tab registries (`record-header-actions.ts`, `registeredTabsOf`) and RS-36 and RS-37
are F-035's design. Later features reuse them under P3.

## Outcome

- No version bump, no amendment log row and no change to `constitution.draft.md`.
  `G1-pack.md` is left as it is, as in earlier no-change replannings. It still describes
  F-041's amendment (1.6.0).
- Follow-ups for a person, not for this file:
  1. **PROPOSAL, tech lead (tasks template owner):** make the order of test-first work
     checkable. Each build task would name the failing run of its test task (command and
     failure), and the implementer would not tick a build task until that run is recorded.
     F-035 reported over 20 P10 gaps, and the code gate accepted them. If a later feature shows
     the same pattern after such a control exists, the next replanning should weigh whether P10
     needs a stronger rule.
  2. **PROPOSAL, pack owner:** move pinned whole-pack expectations in older tests to the answer
     key (P10, SYN-KEY-06). Each test then checks only its own feature's items. This is now
     seven features in a row (F-018, F-020, F-024, F-026, F-033, F-040, F-035).
  3. **Product owner:** CR-F035-07 (participants with role chips, one card per interaction)
     has no carrier yet.
  4. **Performance owner:** FU-PERF-DRAFT-OWNER. `relationship-budgets` and F-035's T076 or
     SC-008 go to the end-to-end pass before F-036 (WVR-PERF-01).
  5. **Housekeeping:** the base web type check fails on `ProposalPanel.tsx` (F-033's
     `onenote-page` wording). F-035's plan documents still use plan-time numbers.
- Still open from earlier rounds: F-033's follow-ups 1 to 6 (git `662f4dc46`), and those of
  F-020, F-040, F-037, F-027 and F-024 as listed there. Part C rule 6 still says the roadmap "is
  not present in this checkout" (a patch-level fix).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/035-activity-feed-and-light/tasks.md` | As merged (`70abf9fd2`) | `1a216de2ac8d` |
| `specs/035-activity-feed-and-light/implementation-notes.md` | As merged | `51a29ca42c89` |
| `specs/035-activity-feed-and-light/analysis.md` | As merged (not read) | `689e081cfb51` |
| `specs/035-activity-feed-and-light/reviews/pr-review.md` | Pass 1, as merged | `56cb979b932e` |
| `governance/approvals/035-activity-feed-and-light/G5.yaml` | 2026-12-12 | `28d22f1c96ff` |
| F-033 replanning notes (`amendment-notes.md` at `662f4dc46`) | As committed | see git `662f4dc46` |
