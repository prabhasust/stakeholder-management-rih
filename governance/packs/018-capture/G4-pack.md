# G4 pack — 018-capture — prepared by agent for human review

**Ready for review.** The agent prepared this pack and does not approve anything.

## 1. What you are approving

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/tasks.md` | Draft for G4 (82 tasks) | `281466b5b389` |
| `specs/018-capture/traceability.md` | Tasks stage | `01058f7f6b41` |
| `specs/018-capture/analysis.md` (same text: `governance/packs/018-capture/analysis-report.md`) | 2026-12-08 | see file |

Built on, unchanged at this stage: `spec.md` `b7c507508356` (G2), `plan.md` `5b47c4b0a002` (G3), `data-model.md`
`446f61370f83` (G3).

## 2. Summary in five lines

1. 82 tasks in 13 phases: contract first (T001 to T003), shared parts, the pack (US9), then US1 to US8 and US10, then closing.
2. Every behaviour task has a failing test task before it; test ids TS-01 to TS-49 all exist in `test-strategy.md`.
3. The security lead's four open decisions are built only in their restrictive interims, as G3 required.
4. As shipped, only pasted notes and seeded items reach the capture inbox: no Outlook add-in, no hand-saved meeting, calendar matching off.
5. Analysis: **Critical Issues Count: 0**, 4 High, 5 Medium, 5 Low.

## 3. Trace coverage

`check_traceability.py --feature 018 --stage tasks` → TRACEABILITY PASSED (**Observed**). 61 of 61 requirement keys
(FR-001 to FR-045, NFR-001 to NFR-003, SC-001 to SC-013) have a task. FR-039 is covered by a test task only, because
it asserts the interim (no add-in). Missing: none.

## 4. Review results (`/speckit-analyze`)

| ID | Severity | Point | Decision asked |
|---|---|---|---|
| H1 | HIGH | No task builds the Outlook add-in (FR-039), so FR-001's Outlook route is not delivered. This is the G3 interim for DEC-F018-13. Counted HIGH, not CRITICAL, because the tasks follow the approved plan. A literal reading of "requirement has no task" would make it CRITICAL | Accept the interim as shipped scope, or not |
| H2 | HIGH | Hand-saved meetings (FR-038, Story 1 sc. 8 to 10) answer `meeting_save_not_available` as shipped (DEC-F018-05) | Accept, or not |
| H3 | HIGH | Calendar matching (Story 2, P1; SC-002, SC-004) is built but ships off (DEC-F018-27) | Accept, or not |
| H4 | HIGH | The constitution's P7 kept-reply rule is not tested on the capture write doors: no test checks that a repeat is refused after access is lost | Add one case to T012 or T039 (a person edits `tasks.md`) |
| M1 | MEDIUM | Opt-in rows: the data model labels them `hub-wide`/`general`, which departs from FR-041. T007 and T020 do not say which labels they build or seed | Choose the label to build while DEC-F018-27 is open |
| M2 | MEDIUM | T002 lets work continue without Spectral at 0 errors, which the G3 binding requires | Make a recorded 0-error Spectral run a G5 precondition |
| M3 | MEDIUM | "Add person" (FR-044) is tested in T047, but no build task names it | Read T049 as including it |
| M4 | MEDIUM | T081 release notes do not name every interim item: IT-06, "Add me" and "View source" for meetings | Extend T081's check |
| M5 | MEDIUM | A 4,000-character note limit holds 500 words only for average-length words | Add a long 500-word case to TS-27, or accept |
| L1 to L5 | LOW | Order note (T036 before US3), wording, hard-coded pack version, plan's add-in command rows, TS-49 numbers fixed by T003 | None required |

No E-review (independent reviewer) was run in this stage.

## 5. Assumptions and open questions (owners)

- DEC-F018-05, DEC-F018-13, DEC-F018-27, OI-02, OI-10: security lead. These are still open; each is built in its interim.
- DEC-F018-19 [Confirm] items: architect, with a person in the sandbox.
- OI-F018-01 and the spec scope rows for FS-CAP-01 and FS-CAP-02 (marked "Covered", but not met as shipped): product owner, at the next spec edit.
- ASSUMPTION (this analysis): FR-041's wording ("highest level cleared in every scope") and the tasks' wording ("lowest clearance") mean the same rule.

## 6. Changes since last approval

First G4 pack. Untracked at this stage: `tasks.md`, `traceability.md`, `governance/approvals/018-capture/G3.yaml`.

## 7. Agent self-check

- G3 checked first: GATE CHECK PASSED (**Observed**). Hashes of `spec.md`, `plan.md` and `data-model.md` match the G2/G3 records (**Observed**).
- `spec.md`, `plan.md` and `tasks.md` were not edited. Files written: `specs/018-capture/analysis.md`, `governance/packs/018-capture/analysis-report.md` and this pack.
- `.specify/scripts/bash/check-prerequisites.sh` was refused permission. The feature folder was taken from the user input and the branch instead (`specs/018-capture/`).
- `.specify/extensions.yml` has no `before_analyze` or `after_analyze` hooks.
- No stop event. No injection suspected.

## 8. Recommendation (the agent's, not a decision)

Approve G4, on two conditions:
- the approver records acceptance of the H1 to H3 interims as shipped scope;
- a kept-reply test case (H4) is added to T012 or T039 before implement starts.

Decide M1's label in the same record.
