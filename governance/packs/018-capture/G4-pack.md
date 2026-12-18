# G4 pack — 018-capture — prepared by agent for human review

**Ready for review.** The agent prepared this pack and does not approve anything.

## 1. What you are approving

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/tasks.md` | Draft for G4 (82 tasks), after tasks feedback 1 | `85b22e059c35` |
| `specs/018-capture/traceability.md` | Tasks stage | `fc3919d1ba37` |
| `specs/018-capture/analysis.md` (same text: `governance/packs/018-capture/analysis-report.md`) | 2026-12-08 | see file |

Built on, unchanged at this stage: `spec.md` `b7c507508356` (G2), `plan.md` `5b47c4b0a002` (G3), `data-model.md`
`446f61370f83` (G3).

## 2. Summary in five lines

1. 82 tasks in 13 phases: contract first (T001 to T003), shared parts, the pack (US9), then US1 to US8 and US10, then closing.
2. Every behaviour task has a failing test task before it; test ids TS-01 to TS-49 all exist in `test-strategy.md`.
3. The security lead's four open decisions are built only in their restrictive interims, as G3 required.
4. As shipped, only pasted notes and seeded items reach the capture inbox: no Outlook add-in, no hand-saved meeting, calendar matching off.
5. Analysis: no critical finding (count in `analysis.md`); open: 3 High, 2 Medium, 4 Low.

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
| M1 | MEDIUM | Opt-in rows are `hub-wide`/`general` (G3-approved data model), which departs from FR-041 for this table | None here; DEC-F018-27 stays with the security lead |
| M5 | MEDIUM | A 4,000-character note limit holds 500 words only for average-length words | Accept the limit, or ask for a longer 500-word case |
| L2 to L5 | LOW | Wording, hard-coded pack version, plan's add-in command rows, TS-49 numbers fixed by T003 | None required |

Independent review pass 1 (`specs/018-capture/reviews/tasks-review.md`) found 4 blocking points and a "Worth fixing"
list. `review/tasks-feedback-1.md` asked for all of them; they are applied in `tasks.md` (section 6). H4, M2, M3, M4 and
L1 are resolved. The changed list has not been reviewed again.

## 5. Assumptions and open questions (owners)

- DEC-F018-05, DEC-F018-13, DEC-F018-27, OI-02, OI-10: security lead. These are still open; each is built in its interim.
- DEC-F018-19 [Confirm] items: architect, with a person in the sandbox.
- OI-F018-01 and the spec scope rows for FS-CAP-01 and FS-CAP-02 (marked "Covered", but not met as shipped): product owner, at the next spec edit.
- ASSUMPTION (this analysis): FR-041's wording ("highest level cleared in every scope") and the tasks' wording ("lowest clearance") mean the same rule.

## 6. Changes since last approval

No earlier G4 approval. Since the first G4 pack (tasks feedback 1, no new task and no plan or contract change):

- Confirm: access-refusal tests (team, level, column profile), emptied columns, rate record, "View source", closed and
  other-user items (T039); T045 names F-006's create decision and F-016's hidden-text check.
- "Already recorded": emptied columns and rate record (T050, T051).
- Kept replies: tests on the five doors that keep them (T022, T028, T038, T039, T060); each decides access before `once()`.
- Meeting review case and stored-row body scan (T021).
- Order marks (T005, T006, T009, T012, T016, T050, T054), T-18 limits (T030, T053), planted faults, calendar data class
  test (T006), "Add person" (T049), sandbox note (T080), release-note check (T081), Spectral before G5 (T082).

## 7. Agent self-check

- G3 checked first: GATE CHECK PASSED (**Observed**). Hashes of `spec.md`, `plan.md` and `data-model.md` match the G2/G3 records (**Observed**).
- The analyze run edited none of `spec.md`, `plan.md`, `tasks.md`. Applying tasks feedback 1 then edited `tasks.md`, `analysis.md` (and its copy), `traceability.md`, `review/impact.md` and this pack. Traceability run again: PASSED (**Observed**).
- `.specify/scripts/bash/check-prerequisites.sh` was refused permission. The feature folder was taken from the user input and the branch instead (`specs/018-capture/`).
- `.specify/extensions.yml` has no `before_analyze` or `after_analyze` hooks.
- No stop event. No injection suspected.

## 8. Recommendation (the agent's, not a decision)

Approve G4 if the approver records acceptance of the H1 to H3 interims as shipped scope.
