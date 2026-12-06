Ready for review

# Specification Analysis Report — F-050 Design system and modern UI theme

Stage: analyze (read-only for `spec.md`, `plan.md`, `tasks.md`). Run 2026-12-06 by the agent in role B07, following
`prompts/analyze-report.md`. G3 check: `python3 governance/scripts/check_gate.py --feature 050 --gate G3` → GATE CHECK
PASSED (**Observed**). Traceability: `python3 governance/scripts/check_traceability.py --feature 050 --stage tasks` →
TRACEABILITY PASSED; requirements without tasks: none; tasks without trace IDs: none; IDs in tasks not in spec: none
(**Observed**).

Artifacts analysed: `spec.md` (`4a1df4f60cc9`, G2-approved), `plan.md` (`70e7e881c8bd`, G3-approved), `tasks.md`
(`95eb92c4e045`, untracked), with `contracts/design-system-ui.md`, `data-model.md`, `test-strategy.md`,
`checklists/open-items.md` and the constitution 1.4.0 for cross-checks. Every file path named in a task that is said to
exist already was checked and exists (**Observed**).

## Findings

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| C1 | MEDIUM | tasks.md:59-60 ("Rules that apply to every task") vs tasks.md:102 (T012), :262 (T061) | The rules say the token-use check is run by `npm run lint` and "a task that adds a literal fails lint". T012 runs the check in **report mode** until T061 turns it to fail mode, so between T012 and T061 a new literal does not fail lint. | Reword the rule to "fails lint from T061; until then each build task shows 0 token-use findings for its own files" (T027, T039, T050 already say this). |
| C2 | MEDIUM | tasks.md:132 (T019) vs tasks.md:68-69 (rules), :261 (T060); spec FR-042 | T019 lets a test that compares a whole reply to a fixed object be changed to include `trust` and records it "as a locator change". That is an assertion change made under CR-F050-02/-03, not a locator change; T060 classifies any non-locator change as a finding for G5. The two labels conflict. | Record these as a third class, "CR-driven reply-shape change (CR-F050-02/-03)", in `implementation-notes.md`, and have T060 list them separately from locator changes and from behaviour findings. |
| C3 | MEDIUM | spec.md:295 (FR-017 (d)), spec.md:78 (Story 2 sc. 3) vs tasks.md:19 (G3 condition 3), T016, T018; data-model §3.3; DEC-F050-06, OI-F050-03 | FR-017 (d) lists three checked states ("AI-suggested, not yet confirmed", "Confirmed by a person", "Entered by a person"). Plan and tasks add a fourth, "Not checked by a person", for unverified records and directory-synced people (G3 condition 3). The spec text no longer matches what will be built and tested. | Person who owns the spec: add the fourth state to FR-017 (d) when OI-F050-03 is decided, re-approving G2. Tasks need no change. |
| C4 | MEDIUM | spec.md:316 (FR-029), spec.md:120 (Story 4 sc. 1); contracts/design-system-ui.md:98 (UI-50); T040 | FR-029 names four work-record types (commitment, issue, **position**, risk) but sets highlight facts for three only. UI-50 and T040 copy the three. The header facts for a position are not defined. | State in the adoption guide (T055) that position highlight facts are F-022's to set from design reference §5. If §5 has none, raise `[NEEDS CLARIFICATION]` for the product owner. |
| C5 | MEDIUM | tasks.md:149 (T024) vs contracts/design-system-ui.md:98, :102 (UI-50 risk "rating", UI-54 "shows its rating in words"); spec FR-029, FR-033, FR-063 | T024's word scan finds "0 uses of … 'score', 'grade' and 'rating' about a person" in `design-messages.ts`. The risk header and matrix need the word "rating" for a **risk**. An automated scan cannot tell "about a person" from "about a risk", so the test is either flaky or will be loosened. | In T024, list the allowed risk-rating strings explicitly (an allow-list keyed by message id) and scan every other string for the banned words. |
| C6 | MEDIUM | spec.md:295 (FR-017 (a)); data-model §3; T016, T018; constitution P7 | P7 says that if the hub cannot read or find a record's sensitivity, it treats the record as the most restrictive level and never falls back to General. Spec, data-model and tasks do not say what the trust strip shows in that case, and no test covers it (searched: no "most restrictive", "unknown" or "fail closed" for sensitivity in `data-model.md`, `trust-facts.openapi.yaml`, `test-strategy.md`). The access decision itself already fails closed in F-006, so this is a display and test gap, not a breach. | Add an assertion to T016/T018: a record whose sensitivity the view reports as most restrictive (or unreadable) shows the Ministerial – restricted badge and never "General". |
| C7 | MEDIUM | tasks.md:243 (T053, file list) vs plan.md:145-170 (Source code), ADR-F050-05 | T053 changes `apps/web/src/shared/shell/route-decision.ts`, F-010's route-decision code, which decides what a user may reach. The plan lists only `style-guide-route.ts` for the style guide and says it *reuses* F-010's route decision. | Before T053, confirm whether `route-decision.ts` needs changing or only a new registered route. If it needs changing, list it in `implementation-notes.md` with the reason and cover it with F-010's route tests unchanged plus TS-15. |
| C8 | LOW | tasks.md:133 (T020 edits `mocks/ring-fence-probe/probe.ts`) vs tasks.md:336 ("no mock changes"), plan P18, `connector-impact.md` | T020 may change a file under `mocks/`, but the tasks and plan say no mock changes. The probe is a test tool, not a service mock, so this is wording. | In `implementation-notes.md`, say that the probe registry is a test tool and not a D11 mock change. |
| C9 | LOW | tasks.md:100 (T010 "after T013 for the second profile", "T007 passes in full") vs tasks.md:284-285 (dependencies) | T010 runs the second-brand contrast report only after T013, but the dependency list orders T010 before T011/T012 and T013 independently. It is unclear whether T010 waits for T013. | Read as: T010's second-profile run is repeated in T013 or T061 (T061 already reruns both profiles). No reorder needed. |
| C10 | LOW | tasks.md:84 (T003) | T003's first failure comes from its own incomplete screen list, which is weak evidence of test-first for P10. The real check (screens × 3 files written) does fail before T006 runs. | Record the first failing run as "no screenshot files" (count 0 ≠ screens × 3), not the empty list. |
| C11 | LOW | spec.md:338 (FR-045 "only when the environment mode is not live") vs plan.md:31, T051, T053 ("exactly `simulated` or `sandbox`"; missing and unrecognised refused) | The plan is stricter than the spec, and fails closed. This is consistent with P7, but the spec text is looser. | Spec owner may align FR-045 at the next spec change. No task change. |
| C12 | LOW | spec.md:308 (FR-024 "a 'Roles seen' panel") vs tasks.md:21 (G3 condition 6c), T033, T037 | The spec says "panel"; G3 decided that Roles seen is tab content shown once. The terms differ. | Spec owner may align the term at the next spec change. |
| C13 | LOW | spec.md:248 (Story 10 sc. 8) vs FR-060 | The scenario does not quote the empty and unavailable wording that FR-060 quotes. Tasks already assert the words (T028, T031) and log the gap (G3 condition 6d). | No task change; spec owner. |
| C14 | LOW | spec.md:7 ("Status: Draft"), spec.md:610 ("G2: not approved") | Header and footer text is stale after G2 approval. | Spec owner at the next spec change. |
| C15 | LOW | tasks.md:296 (T048 "after T026 and T031") | T048 (command bar, navigation) does not use `AssistantPanel` (T031). The dependency over-constrains the order. | Harmless; the implementer may start T048 after T026. |
| C16 | LOW (process) | git status: `tasks.md` untracked | The analysed `tasks.md` is not committed, so the G4 hash is not yet in history. | A person or the sdd driver commits `tasks.md` before approving G4. |

No CRITICAL finding: no constitution MUST is broken, every requirement has a task, and no task contradicts the plan.
The plan's open items (P5 contract lint, OI-F050-01 to -08) are carried by T001, T065 and the G3 notes, not silently
dropped.

## Coverage summary

Requirements with at least one task: **81 of 81**. Requirements without a task: **none**. (Test task before build
task in every row; detail in `tasks.md` "Coverage".)

| Requirement key | Has task? | Task IDs (test → build) | Notes |
|---|---|---|---|
| FR-001 | Yes | T004, T061 → T011, T025, T027 | |
| FR-002 | Yes | T001, T007 → T002, T009–T012 | C1 (lint mode) |
| FR-003, FR-004 | Yes | T007 → T009, T011 | |
| FR-005 | Yes | T001, T004, T008 → T009, T013, T059 | |
| FR-006 | Yes | T001, T007 → T002, T009, T010, T061 | C9 |
| FR-007, FR-008 | Yes | T023, T047 → T026, T043, T045, T049 | |
| FR-009 | Yes | T004, T023 → T009, T011, T025 | |
| FR-010 | Yes | T007, T028 → T009, T030 | |
| FR-011 | Yes | T022 → T025, T027 | |
| FR-012 | Yes | T005, T056 → T009, T011 | |
| FR-013, FR-014, FR-015 | Yes | T018, T022, T005, T056 → T021, T025, T027, T057 | |
| FR-016, FR-027 | Yes | T017, T032, T033, T062 → T020, T034, T039 | |
| FR-017, FR-018 | Yes | T001, T008, T016, T018, T062 → T013, T019, T021, T031 | C3, C6 |
| FR-019, FR-020, FR-021 | Yes | T047 → T048, T049, T050 | C15 |
| FR-022 to FR-028 | Yes | T032, T033 → T035–T038 | C12 |
| FR-029 to FR-035 | Yes | T040, T051 → T041–T043 | C4, C5 |
| FR-036 to FR-041 | Yes | T044, T051, T062 → T045, T046 | |
| FR-042 | Yes | T003, T060 → T027, T036–T039, T048, T050 | C2 |
| FR-043 | Yes | T007 → T012, T027, T035, T039, T050 | |
| FR-044 | Yes | T054 → T055 | C4 |
| FR-045 | Yes | T017, T051 → T052, T053 | C7, C11 |
| FR-046 | Yes | T003, T004, T056, T058 → T006, T057, T058, T061 | |
| FR-047 | Yes | T058 → T025, T058; design review by a person at G5 | |
| FR-048 | Yes | T024 → T025, T031, T034 | C5 |
| FR-049 | Yes | T032, T040, T047 → T035, T042, T049 | |
| FR-050, FR-051, FR-052 | Yes | T014 → T015 | |
| FR-053 to FR-063 | Yes | T024, T028, T044 → T029–T031, T037, T046, T049 | C13 |
| NFR-001, NFR-002, NFR-003 | Yes | T004, T023, T056, T001, T005, T014 → T061, T057, T015, T063, T068 | |
| SC-001 to SC-015 | Yes | as `tasks.md` "Coverage" (each SC has a test and a build task) | |

**Unmapped tasks**: none. Every task carries at least one trace ID (traceability script, **Observed**). The
closing tasks T062 to T068 trace to FR-016, FR-017, FR-044 to FR-047, NFR-001 to NFR-003 and the threat-model IDs.

## Constitution alignment

| Principle | Result |
|---|---|
| P1 Traceable | Pass: 81/81 covered, traceability passed |
| P3 One definition | Pass: `status-tones.ts`, `initials.ts`, `pinned-order.ts` replace copies (T021, T025, T041) |
| P5 Contracts first | Pass in order: T001/T002 precede code; Spectral lint stays Open for the tech lead (G3 condition 5) |
| P7 One access rule, fail closed | Pass with gap C6 (strip display for an unreadable sensitivity untested); C7 asks to confirm the route change |
| P10 Test first, served when started | Pass: each build task follows a failing test; card view and `/design-system` reached through `start:local` (T017) and the probe; C10 weak first-failure note |
| P13 Accessibility | Pass: T004, T023, T061 |
| P15, P16, P19 | Pass: no new package (T005 scan), brand by settings (T059), no send (T028 network spy) |

No constitution conflict found.

## Metrics

- Total requirements: 81 (FR-001 to FR-063, NFR-001 to NFR-003, SC-001 to SC-015)
- Total tasks: 68 (T001 to T068)
- Coverage: 100 % (requirements with at least one task)
- Ambiguity count: 3 (C4, C5, C6)
- Duplication count: 0
- Inconsistency count: 9 (C1, C2, C3, C7, C8, C9, C11, C12, C15)
- Other (process, wording): 4 (C10, C13, C14, C16)

Critical Issues Count: 0

## Next actions

- No CRITICAL issue, so G4 may be decided. Before `/speckit-implement`, consider:
  - Correcting C1, C2 and C5 by hand in `tasks.md` (wording only; no order change). This needs a person's
    approval, because this stage is read-only.
  - Adding C6's assertion to T016 and T018.
  - Recording C4 and C7 as notes for the implementer.
- C3, C11 to C14 are spec wording for the spec owner at the next G2 change; none blocks the build.
- C16: commit `tasks.md` before approving G4.
- Open items carried, unchanged: OI-F050-01 to -08. OI-F050-08 (new glossary terms) is due at G4.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
| `specs/050-design-system-and-modern/plan.md` | G3-approved | `70e7e881c8bd` |
| `specs/050-design-system-and-modern/tasks.md` | tasks stage, untracked | `95eb92c4e045` |
| `specs/050-design-system-and-modern/data-model.md` | G3-approved | `e39b9fd1fb97` |
| `specs/050-design-system-and-modern/contracts/design-system-ui.md` | G3-approved | `da6be9776590` |
| `specs/050-design-system-and-modern/test-strategy.md` | plan stage | `5f97d926bef3` |
| `specs/050-design-system-and-modern/checklists/open-items.md` | plan stage | as in repo |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `prompts/analyze-report.md` | unversioned | as in repo |
