<!-- id: F15 | version: 2.0.0 | owner: tech-lead | stage: analyze | status: draft -->
# G4 pack — 035-activity-feed-and-light — prepared by agent for human review

**Ready for review.** The analysis found 0 critical findings, so nothing blocks G4. Three high findings need your decision. They are listed in section 4.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/035-activity-feed-and-light/tasks.md` | `ecdf65198eae62711d735cd0c9650a556c4e54202121bc28b0036bcce4a8f836` |
| `specs/035-activity-feed-and-light/analysis.md` (copy: `governance/packs/035-activity-feed-and-light/analysis-report.md`) | `689e081cfb513a1cd7b89591efadf7f50c5706d5cf4e2fc3bd1dc294c7d3bede` |

Built from these files, which are unchanged:
- `plan.md` `8c4c8ceff595…` (matches the G3 record)
- `spec.md` `eb18ffd30520…`
- `test-strategy.md` `7e2a9c9f4a8d…`

## 2. Summary in five lines

1. 84 tasks in 11 phases: setup, foundations, the pack (US7), cross-door tests, then US1, US2, US6, US3, US4, US5, and closing.
2. Every behaviour task is preceded by a "Failing test" task taken from TS-01 to TS-32. TS-01 (parse the OpenAPI file) is the first task.
3. The six change requests on merged features are tasks: CR-F035-01 (T009), -02 (T008, T033), -03 (T037, T038), -04 (T047), -05 (T043, T056), -06 (T004).
4. Analysis: 45 of 45 requirements have a task and a test task. No duplicate, no placeholder, no constitution breach, and no task contradicts the plan.
5. Before you approve, decide or note three high findings: CR-F035-06 acceptance, where not-sent mention outcomes are recorded, and a missing kept-reply test.

## 3. Trace coverage

**Observed**:
- In the earlier tasks run, `check_traceability.py --feature 035 --stage tasks` passed.
- In this session the analysis cross-checked the coverage again. FR-001 to FR-032, NFR-001 to NFR-003 and SC-001 to SC-010 each have at least one task and at least one test task.

Not built here, each with a named carrier: NFR-PERF-01 and NFR-PRV-01 (F-036), NFR-PRV-05 (OI-F035-04), and mention delivery by Teams or mail (F-032).

## 4. Review results (`/speckit.analyze`, this session)

Critical Issues Count: 0

| ID | Severity | Finding | Decision needed |
|---|---|---|---|
| G1 | HIGH | CR-F035-06 (the feed card, system entry, noted toggle and picker patterns) must be accepted by the product owner before G4. No acceptance is recorded, and the G3 record has no condition for it. Without it, T004 stops, and T042, T061 and T065 cannot start. | Record the product owner's acceptance in the G4 record, or set it as a condition before implement starts T004 |
| I1 | HIGH | The spec (FR-023, Story 6 sc. 8, SC-007) says each colleague's not-sent mention outcome must be in the **change history**. The plan and data model keep it in the F-006 **access log** only, and the tasks follow the plan. Neither `spec-changes.md` nor `open-items.md` records this. | Accept the access log as meeting FR-023 and record it for OI-F035-08, or ask for a plan change (G3 change request) |
| C1 | HIGH | T033 builds the P7 kept-reply rule: a repeated key is decided again and, once access is lost, refused and logged like a first call. No failing-test task proves it. If built as written, this becomes a P10 gap at the code gate. | Have the tasks edited by hand to add this case to T044, T057 and T062 (or T025), then re-approve |
| G2 | MEDIUM | "Follow" and "Mention a colleague" on feed items are built (T049, T061) but no test covers them. Until F-022 exists, a feed item is the only way to follow an issue (Story 2 sc. 7). | Add the checks to T046 and T058 |
| C2 | MEDIUM | The writer of `activity` entries (DEC-F035-05) is built as option (a), written as the user. This is still open with the security lead. | The security lead decides before T009 |
| LOW ×6 | LOW | U1: issue change kinds are tested with pack rows only (F-022 takes the hand-over). G3: no case with an author who has left. G4: nothing checks that the notifications control stays absent. I2: the DEC-F035-05 row cites T036, which should be T034. I3: test file names differ between plan and tasks. W1: the 95% speed measure is waived. | Optional edits |

An independent review by the reviewer agent has not run.

## 5. Assumptions and open questions

| Item | Owner | Effect on the tasks |
|---|---|---|
| DEC-F035-04: the product owner accepts CR-F035-06 before G4 (finding G1) | product owner | T004 is conditional; T042, T061 and T065 wait for it. **Needs your decision at G4** |
| FR-023 not-sent outcomes: access log or change history (finding I1) | product owner, compliance owner | None if the access log is accepted; a plan change otherwise |
| DEC-F035-05: the `activity` table is written as the user (option a assumed) | product owner, security lead | If (b) or (c) is chosen, T009, T018, T034, T037 and T038 change |
| DEC-F035-01 to -03 and -06 to -09 stay assumed defaults (`(assumed - pending review)`) | as `checklists/open-items.md` | Built as recommended |
| OI-F035-01, -04, -06 (privacy, retention, D14) | compliance owner | Not built or confirmed here; listed in T080 and T083 |
| The OpenAPI contract has never been machine-parsed | architect | T001 may change `contracts/`. G3 will then show STALE for it, which AGENTS.md allows |
| Spec Kit scripts (`setup-tasks.sh`, `check-prerequisites.sh`) were not run because they needed an approval | — | Paths were taken from `.specify/feature.json`; nothing was lost |

## 6. Changes since last approval

- New: `tasks.md`, `analysis.md` and `analysis-report.md`.
- No G3 artifact changed (the `plan.md` hash matches the G3 record, **Observed**).

## 7. Agent self-check

Followed A1, A4 and A6.
- The G3 check passed at the start of the analyze run (**Observed**).
- The analysis was read-only: `spec.md`, `plan.md` and `tasks.md` were not edited.
- There are no `before_analyze` or `after_analyze` hooks.
- Build, test, lint, type check and scan: not run (planning stage).
- No stop events. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Approve G4 with conditions:
1. Record the product owner's acceptance of CR-F035-06 before implement starts T004.
2. Record a written decision on I1.
3. Either have the tasks edited by hand for C1 before implement (then re-approve), or accept C1 as a known gap for the code gate to check.

Waiting for human decision on G4.
