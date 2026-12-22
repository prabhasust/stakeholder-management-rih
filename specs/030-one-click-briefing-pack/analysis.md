Ready for review

# Specification Analysis Report — F-030 One-click Briefing Pack

Stage: analyze (role B07). Prepared 2026-12-15 by the analyze agent. Read-only for `spec.md`, `plan.md` and `tasks.md`. Nothing in them was changed.

**Inputs checked (Observed)**:
- `check_gate.py --feature 030 --gate G3` printed `GATE CHECK PASSED` (waiver WVR-001 in force).
- `plan.md` (`e858b97346d1`) and `data-model.md` (`5f0b30704d16`) match the hashes in the G3 record. `spec.md` (`9d5442aed7e6`) matches the G2 hash the plan cites.
- `check_traceability.py --feature 030 --stage tasks` printed `TRACEABILITY PASSED`, with "Requirements without tasks: none", "Tasks without trace IDs: none" and "IDs in tasks not in spec: none".
- `.specify/extensions.yml` has no `before_analyze` or `after_analyze` hook.

Severity follows `prompts/analyze-report.md`. **CRITICAL** means one of three things: the work violates the constitution, a requirement has no task, or the tasks contradict the plan.

## Findings

| ID | Severity | Location | Summary | Recommendation |
|----|----------|----------|---------|----------------|
| C1 | HIGH | spec.md FR-012 (L286); plan.md DEC-F030-03 (L448), Constitution Check P6 (L129); tasks.md preamble item 1, T018–T020 | **Who writes the AI Suggestion log is unresolved (G02-A / OI-F030-DEC03).** FR-012 says the entry is written "as the signed-in user under their create right". The plan says that cannot be followed: it cites constitution P6 and F-020's control, which refuses a user-token write. The G3 ruling therefore blocks the whole AI path. While the block holds, these are **not met**: FR-010, FR-012, the AI part of FR-016 and FR-024, the assistant-down and log-rule causes of FR-037, Story 3 scenarios 2–6, Story 4 scenarios 5, 7 and 12, and the AI parts of SC-002, SC-003, SC-006 and SC-007. Why this is not CRITICAL: every requirement has a task, no task builds either reading, and A4 rule 4 forbids this agent from choosing between the two sources. | The owner decides OI-F030-DEC03 before T018–T020 start. If the owner finds that FR-012 does conflict with P6, the spec must change through a G2 change request. That conflict would then be CRITICAL for the spec, not for these tasks. |
| I1 | HIGH | plan.md Summary item 3 (L26–29), DEC-F030-03 (L448), ADR-F030-04; tasks.md preamble item 1, T013 interim gate | **The tasks depart from the plan's text.** The plan says the AI path is "built on the interim" (F-020's writer, create only). The tasks block it and add an interim gate (`aiLinesAllowed()` false; T-GATE-01) that the plan does not describe. This follows the G3 record's `notes` (coordinator ruling under DLG-001), so the tasks match the plan *as approved*. Why this is not CRITICAL: the approval record itself orders this difference. | At G4, confirm that the G3 notes take precedence over plan.md L26–29. At G5, record the difference in "Plan documents updated", or add an addendum to the plan when DEC-F030-03 is decided. |
| I2 | HIGH | spec.md Edge Cases "A very long pack" (L238), FR-006 ("exactly what the table gives", L262); plan.md L37, DEC-F030-17(c), DEC-F030-19 (L464); tasks.md preamble item 2, T007, T008, T009 (`BRF-LONG-01`), T013, T021 | **Pack caps conflict with the approved spec.** The spec says "every line is shown and exported". The plan and tasks cut the pack at 160 lines, 10 citations a line and 350 records, with per-section caps, and say so in words. The spec ranks above the plan (A4 rule 1). The G3 ruling keeps the caps as an interim, and DEC-F030-19 is **Open**. | Before G5, the owner either accepts the caps and amends the edge case at the next spec change, or chooses another design. If the design changes, a person rewrites T007, T008, T009, T012 and T013 (preamble item 2). |
| P1 | HIGH | tasks.md "Tests" paragraph (L15), T034 | **Constitution P10 (test first).** T-SPEED-01 and T-OFF-01 are planned to be written *after* their code and recorded as "regression guard". They could fail first: before T013, the generate route does not exist, so timing it or running it offline fails. P10 says a test written after its code "does not meet this principle: report it as a P10 gap for the code gate to decide, never as a pass". The task discloses the exception and P10 itself sends such cases to the code gate, so this is not rated CRITICAL. The bundle test is an existing F-010 test and is fine. | Move T-SPEED-01 and T-OFF-01 into T012 as failing tests, or have T034 record them in `implementation-notes.md` as **"P10 gap"**, not "regression guard", for G5 to decide. |
| U1 | MEDIUM | tasks.md preamble item 1 (Proposal), T012 (T-GATE-01), T013; contracts/briefing-page-ui.md L76 (`MSG-AI-UNAVAILABLE`) | **The interim gate shows a misleading message.** While AI lines are blocked, every user with the create right gets notice `ai-unavailable` and the text "AI summaries are not available right now … Try again later." Retrying will never help, because the block is a governance decision, not a fault. FR-032 and NFR-UX-10 require every message to "say what happened and what to do next". The proposal is marked as such and reuses an existing notice to avoid inventing one. | At G4, the owner either accepts this wording as the interim or names a wording through DEC-F030-16. Record the choice in `implementation-notes.md`. |
| U2 | MEDIUM | spec.md Story 3 sc. 9, Story 5 sc. 7, FR-033; tasks.md T021 (T-REV-01 Satoshi only), T030 (T-UI-07 "Satoshi and an Approver"); data-model.md §13 | **No Approver test user.** The five briefing test users include no Approver. P10 requires users to come from the seeded data, but T030 names "an Approver" without saying who. No direct-call refusal test covers an Approver (Story 5 sc. 7). | In T001, name a seeded Approver from `seeded-hub-users.json` and add the user to T021 and T030. Otherwise record that Approver is covered through the shared role rule, with evidence. |
| U3 | MEDIUM | spec.md FR-030 bullet 6, FR-033, Story 5 sc. 6(b); plan.md DEC-F030-04 (L449); data-model.md §13 L286–287; tasks.md T009, T021 | **Engager export: known gap, and the test data only meets it in name.** DEC-F030-04 is decided as a known gap: Story 5 sc. 6(b) is not met. T009 checks "a subject Fiona may export", but Fiona also holds `relationship_owner` (data-model §13), so she exports through that role, not through the Engager own-record rule. Asha, the only pure Engager, is always refused. So FR-030's minimum ("an Engager test user may export (every record theirs)") passes in name while FR-033's Engager rule is never exercised. | In T009 and T035, record that the FR-030 Engager minimum is met through Fiona's relationship-owner right, and tie it to the DEC-F030-04 known gap so G5 does not read it as Engager coverage. |
| A1 | LOW | tasks.md T012, T021 | T012 bundles about 20 test IDs across 4 files, and T021 about 18 across 5 files. Each is one commit, so each is hard to review against the readability standard (P2). | Optional: split by file at implement and note the split in `implementation-notes.md`. Each split stays one task per commit. Keep within the 40-task cap. |
| T1 | LOW | spec.md "seven sections and Points to note"; plan.md "eight `SectionId`s"; tasks.md T012, T021 "8 sections" | The count is the same (7 + Points to note = 8), but the phrasing drifts between documents. | Use "seven sections and Points to note" in user-facing text and notes. Keep "8 SectionIds" for code. |
| T2 | LOW | tasks.md T005, T007, T009, T012, T021, T035 | ID formatting drifts: the tasks write `BRU-003`, `BRU-004`, `BRU-006`, `BI-016`, `BI-018` where the spec writes `BRU-03`, `BI-16`. T012 also cites `BRU-013`, which the spec does not cite. The traceability script passed, so it normalises these IDs. | At implement, write commit tags in the spec's format. Confirm that `BRU-013` is intended, or drop it. |
| U4 | LOW | spec.md SC-002; tasks.md T030 (T-UI-01), T031 | SC-002 says "100% of sources whose page exists open it". This is checked in a component test (the link is present), but no browser test follows **Open source** to the record page. | Add the navigation check to T031 (T-UI-06). |
| D1 | LOW | spec.md L7 | The spec header still says "Status: Draft" although G2 approved it. AGENTS.md says the manifest and the gate record decide what is approved, so this is not a blocker. | Update the header at the next spec change. |

Critical Issues Count: 0

## Coverage summary

**Observed**: `check_traceability.py` reports that every requirement has at least one task. In the table below, **Blocked** means the only tasks that meet that part of the requirement are T018–T020 (DEC-F030-03).

| Requirement | Has task? | Task IDs (build; test) | Notes |
|---|---|---|---|
| FR-001 | Yes | T013, T033; T012, T031 | Issue page is F-022's; chooser until then |
| FR-002 | Yes | T027, T033; T026, T031 | Behind F-018's switch, which ships off (DEC-F030-06) |
| FR-003 | Yes | T027; T026 | |
| FR-004 | Yes | T013, T033; T012, T031 | |
| FR-005 | Yes | T013, T033; T012, T030 | |
| FR-006 | Yes | T013, T027; T012, T026 | Caps conflict (I2) |
| FR-007 | Yes | T013; T012 | |
| FR-008 | Yes | T013, T014; T012 | |
| FR-009 | Yes | T013, T032, T033; T012, T030 | U4 |
| FR-010 | Yes (part blocked) | T006, T016, T017, T020; T005, T015, T018 | AI-line checks **Blocked** (C1) |
| FR-011 | Yes | T023, T033; T021, T030 | |
| FR-012 | Yes (blocked) | T019, T020; T005, T018 | **Blocked**; not met (C1) |
| FR-013 | Yes | T033; T030 | AI count part follows T020 |
| FR-014 | Yes | T013; T012, T028 | |
| FR-015 | Yes | T013; T012 | |
| FR-016 | Yes (part blocked) | T016, T017, T020; T015, T018 | AI part **Blocked** |
| FR-017 | Yes | T029; T028 | |
| FR-018 | Yes | T008, T023, T033; T002, T007, T021, T031 | |
| FR-019 | Yes | T008, T023; T007, T012, T021, T030 | |
| FR-020 | Yes | T022, T023; T021 | Caps (I2) |
| FR-021 | Yes | T023; T021 | |
| FR-022 | Yes | T023; T021, T018 | |
| FR-023 | Yes | T006, T025; T005, T024 | |
| FR-024 | Yes (part blocked) | T017, T020; T015, T018 | T-FLT-01 **Blocked** |
| FR-025 | Yes | T023; T021 | |
| FR-026 | Yes | T013; T012, T026, T031 | |
| FR-027 | Yes | T010; T009 | |
| FR-028 | Yes | T011; T009, T015 | |
| FR-029 | Yes | T011; T009 | |
| FR-030 | Yes | T010, T011; T009 | U3 |
| FR-031 | Yes | T032, T033; T030, T031 | |
| FR-032 | Yes | T032, T033; T030, T031 | U1 (message wording) |
| FR-033 | Yes | T023, T033; T021, T030 | Story 5 sc. 6(b) known gap (U3); Approver (U2) |
| FR-034 | Yes | T013, T023; T012, T021 | |
| FR-035 | Yes | T006, T013, T022; T005, T012, T021 | |
| FR-036 | Yes | T013, T032; T012, T030 | |
| FR-037 | Yes (part blocked) | T014, T020, T025; T012, T018, T024 | assistant-down and log-rule causes **Blocked** |
| NFR-001 | Yes | T013, T034; T012 (T-SPEED-01) | P1 resolved: fails first in T012 |
| NFR-002 | Yes | T033; T031 | |
| NFR-003 | Yes | T017; F-019 T-MODE-03 via `npm test` (T040), T036 | |
| NFR-004 | Yes | T013, T034; T012 (T-OFF-01) | P1 resolved: fails first in T012 |
| SC-001 | Yes | T012 | |
| SC-002 | Yes (part blocked) | T030, T018 | U4 |
| SC-003 | Yes (part blocked) | T021, T018 | |
| SC-004 | Yes | T012 | |
| SC-005 | Yes | T012, T021 | |
| SC-006 | Yes (part blocked) | T021, T018 | |
| SC-007 | Yes (part blocked) | T024, T018 | |
| SC-008 | Yes | T021 | |
| SC-009 | Yes | T026 | |
| SC-010 | Yes | T012, T034 | |
| SC-011 | Yes | T009 | |
| SC-012 | Yes | T031 | |
| SC-013 | Yes | T031, T035 | Person compares pictures (P21) |
| SC-014 | Yes | T021 | |
| SC-015 | Yes | T012, T021 | |

**Requirements without tasks**: none.
**Unmapped tasks**: none. T001, T002 and T035–T040 are setup and closing tasks, and each carries trace IDs.

## Constitution alignment

- **P6 / P8** (C1): the question is unresolved and escalated. No task builds either reading.
- **P10** (P1): two tests are planned after their code, and the task does not call them a P10 gap.
- **P5**: the contract parse and lint was not run at plan (DEC-F030-14). T002 runs the parse first, and Spectral only if it is installed. GTE-ARCH-03 is not yet passed. This is an open item, not a finding.
- **P7, P9, P12, P14, P18**: conditions carried from G3 (simulated evidence only; SYS-009 location; [Proposed] timing; spend cap). No new breach.
- All other principles: no conflict found.

## Metrics

- Total requirements: 56 (FR 37, NFR 4, SC 15)
- Total tasks: 40 (3 blocked: T018, T019, T020)
- Coverage (requirements with ≥ 1 task): 100% (56/56). With some part met only by blocked tasks: 10 (FR-010, FR-012, FR-016, FR-024, FR-037, SC-002, SC-003, SC-006, SC-007, and FR-013's AI count)
- Ambiguity count: 1 (U2)
- Duplication count: 0
- Findings: CRITICAL 0, HIGH 3, MEDIUM 0, LOW 3 (after tasks feedback 1; P1, U1, U2, U3, A1 and U4 resolved)

Critical Issues Count: 0

## Next actions

- No CRITICAL finding, so G4 is not blocked by this report. Still open for a person: C1 (decide OI-F030-DEC03, or accept that T018–T020 stay blocked), I1 (confirm the G3 notes override plan.md L26–29) and I2 (decide DEC-F030-19 before G5).

## Resolved by tasks feedback 1 (coordinator rulings under DLG-001)

`tasks.md` was edited in place; the critical count is still 0.

| Finding | Resolution in `tasks.md` |
|---|---|
| P1 | T-SPEED-01 and T-OFF-01 are failing tests in T012; T034 re-runs them and keeps only the bundle test as a regression guard (a P10 gap is recorded if T012 cannot hold either). |
| U1 | DEC-F030-16 wording: the code stays `ai-unavailable`; while AI lines are off the text says AI suggestions are not available in briefing packs for now, with no "try again later" (preamble item 1, T012, T030, T032, T020). |
| U2 | T001 names a seeded Approver (`personaKey` `approver`); T021 and T030 use that user. |
| U3 | T009 and T035 say the FR-030 Engager export minimum is met through Fiona's `relationship_owner` right (DEC-F030-04 known gap). |
| A1 | T012 (four sub-commits) and T021 (five) are split by file; the split is noted in `implementation-notes.md`. |
| U4 | T031 has an Open source navigation check for SC-002. |

Unchanged by ruling: T018 to T020 stay blocked, the DEC-F030-19 interim caps are kept, and the Engager export gap is kept. The Metrics line gives the counts after these changes.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/030-one-click-briefing-pack/spec.md` | G2-approved 2026-12-15 | `9d5442aed7e6` |
| `specs/030-one-click-briefing-pack/plan.md` | G3-approved 2026-12-15 | `e858b97346d1` |
| `specs/030-one-click-briefing-pack/tasks.md` | tasks stage (untracked) | `43b6b5659ed7` |
| `specs/030-one-click-briefing-pack/data-model.md` | G3-approved | `5f0b30704d16` |
| `specs/030-one-click-briefing-pack/test-strategy.md` | plan stage | `dba878cbef20` |
| `specs/030-one-click-briefing-pack/contracts/briefing-page-ui.md` | G3-approved | `3d00425f1e8c` |
| `governance/approvals/030-one-click-briefing-pack/G3.yaml` | 2026-12-15 | `5094db590f59` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `prompts/analyze-report.md` | Unversioned | read only |
