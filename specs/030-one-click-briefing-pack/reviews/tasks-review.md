# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Reviewed `tasks.md` and `analysis.md` as changed by tasks feedback 1 (`review/tasks-feedback-1.md`), against pass 1, E05 and `prompts/author-self-check.md`. **Observed**: I read the changed lines in `tasks.md` and the diff of `analysis.md`. I ran no tests (tasks gate) and did not run the G4 check. I relied on the pass 1 record that G3 passed.

## Earlier findings (pass 1)
| Pass 1 finding | Status | Where |
|---|---|---|
| T-SPEED-01 and T-OFF-01 written after their code (P10) | Fixed | T012 writes both as failing tests (`briefing-speed.test.ts`, `briefing-offline.test.ts`); T034 re-runs them (L238); the Coverage table L47, L296 and L299 agree; analysis P1 is marked resolved |
| No Approver test user (Story 5 sc. 7) | Fixed | T001 names a seeded Approver from `personaKey` `approver` and records the id in "Test users"; T012, T021 (403 on review and export, logged `access.denied`) and T030 (T-UI-07) use that user |
| FR-030 Engager export minimum met only by Fiona | Fixed | T009 (L87) and T035 (L244) say it is met through Fiona's `relationship_owner` right and is not Engager coverage; Story 5 scenario 6(b) stays listed as not met |
| `ai-unavailable` text says "try again later" | Fixed | Preamble item 1, T012, T030 and T032 give the plain text "AI suggestions are not available in briefing packs for now…", forbid "try again", and keep the code `ai-unavailable`. T020 gives a real assistant fault its own "try again later" text. The difference from `contracts/briefing-page-ui.md` §4 is recorded for G5 |
| T012 and T021 too large for one commit | Fixed, see the first item below | T012 has four sub-commits by file and T021 has five |
| No Open source navigation check for SC-002 | Fixed | T031 follows each citation that has a page and checks the record page against `linkOf` |
| Analysis counts | Consistent | analysis.md now reads CRITICAL 0, HIGH 3, MEDIUM 0, LOW 3 with P1, U1, U2, U3, A1 and U4 resolved; the task count is 40 (**Observed**: 40 task lines) |

Nothing the fixes changed breaks a requirement. No task writes a human-owned file, `spec.md` is untouched, and the blocked tasks T018 to T020 are still blocked.

## Blocking
None.

## Worth fixing
- tasks.md T012 and T021: the sub-commits are messaged `T012 […]` and `T021 […]`, which departs from "one task per commit" in AGENTS.md. The feedback asked for sub-commits and the file counts as a note, so this is allowed, but G5 should read it as intended. Fix: make sure the implementer records the split in `implementation-notes.md`, as the task says.

## Assumed or ruled defaults for the approver
| Item | Where | What approval at G4 confirms |
|---|---|---|
| AI lines blocked and an interim gate built (OI-F030-DEC03) | preamble 1, T013, T018 to T020 | FR-010, FR-012, AI parts of FR-016 and FR-024, Story 3 scenarios 2 to 6 and Story 4 scenarios 5, 7 and 12 are not met until the owner decides |
| Interim wording for `ai-unavailable` (DEC-F030-16) | preamble 1, T032 | The plain text above stands in place of the plan's `MSG-AI-UNAVAILABLE` until the block lifts |
| Pack caps are interim (DEC-F030-19, open) | preamble 2, T007, T008 | Every cut is said in words on the page and in the file |
| Engager export rule is G02-B's interim | T009, T021, T035 | Story 5 scenario 6(b) is not met |
| The G3 notes override plan.md L26 to 29 | analysis I1 | The tasks follow the approved record |

## Checked and found sound
- Every FR, NFR and SC id has a build task and a test task, and blocked parts are marked blocked and not shown as covered.
- Test-first order holds in every phase, including the new T012 speed and offline tests, which fail because the routes do not exist yet.
- Unhappy paths, access-rule grant and refusal tests (now including a seeded Approver), connector tests (E05 check 5), synthetic-only data and the sandbox hand-off list (T035) are all still in place.
- `tasks.md` is changed only by ticking boxes at implement; hand-offs go in `implementation-notes.md`.
