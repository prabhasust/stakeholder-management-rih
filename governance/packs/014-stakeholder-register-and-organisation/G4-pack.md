Ready for review

# G4 pack — F-014 Stakeholder register and organisation structure — prepared by agent for human review

Approver: tech lead (held by the product owner under WVR-001). Revision 2, after tasks feedback 1 (5 Dec 2026).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/014-stakeholder-register-and-organisation/tasks.md` (working tree, **uncommitted**) | `08f2fa9d7fc4691baddd7adc35e689aaccc39926eac6152fecdefe7f53838777` |
| `specs/014-stakeholder-register-and-organisation/analysis.md` (also copied to `analysis-report.md` in this folder) | `1d83c2d4ec9b7665a4a52a03906ff40a7cbcdf46bdd5e3361839b43cf686ed77` |
| `specs/014-stakeholder-register-and-organisation/traceability.md` (regenerated, untracked) | `70ce67d7a7de30bfd17793a45c003b30bd909ddeeb43a08d997675f5772ccd84` |

Also to **re-approve** with G4, because tasks feedback 1 directed DEC-F014-15 into them (G2 and G3 now report STALE
for these, **Observed**):

| File | SHA-256 | Change |
|---|---|---|
| `specs/014-stakeholder-register-and-organisation/spec.md` | `1e71128b6969f9df1d2d996f1b3c3027efb3c5b9328ac3e7ac3010d994589845` | Clarifications session and FR-029 (SCH-24, SCH-25) |
| `specs/014-stakeholder-register-and-organisation/plan.md` | `8d33847d4d4fdc27c0bfe7502b33e8ce6a4334117e3a8d085ff846c43df8dfec` | DEC-F014-15 row in "Decisions and waivers" |
| `specs/014-stakeholder-register-and-organisation/data-model.md` | `9255715fe89996d643161d5e11204ce45f94a0d5e3e0c4670c3f31541f857848` | §2 seed-population note |
| `specs/014-stakeholder-register-and-organisation/test-strategy.md` | `495fc7706354482155a7a9acfc851fa8ecb8bd87a97b43f2aaa38295d5543fd5` | TS-37 and TS-40 rows |

The decision itself: `review/tasks-feedback-1.md` `65ee30932c983311252cb4767e0fead65d2834f61159c4ecd4f15488b247ed01`.

## 2. Summary in five lines

- 40 tasks in 13 phases, at the 40-task cap. Order: contract check (TS-01) → six CR test/build pairs → pack 2.6.0
  (US10) → read doors and screens (US1, MVP) → writes and duplicates (US2) → owners (US3) → US4 to US9 → closing.
- Every FR, NFR and SC has a build task and a failing-test task. Traceability PASSED (**Observed**).
- Analysis: **0 Critical**; open after tasks feedback 1: 0 High, 0 Medium, 3 Low (all process: P1 commit, P2 and P3
  expected re-approvals).
- U1 decided as DEC-F014-15: FR-029's cast is the government cast (40); client staff are internal people only from
  the directory sync, one per identity-seed account. T013, T014 and T031 assert it.
- Every other review item applied: wider TS-40 with a responsive pass and the G5 reading-level check RC-F014-RL;
  late read doors joining TS-03/TS-05; TS-02 "all 19" at T040; move refusal; no-owner responsible person;
  `getUserAccount` faults; request ids; F-013 inventory test confirmed, not edited; SC-010 pipeline step proposed.

## 3. Trace coverage

48 of 48 requirements (FR-001 to FR-033, NFR-001 to NFR-003, SC-001 to SC-012) have at least one task. Out-of-scope
IDs are carried only by T039 (release notes). Missing: none. Detail: `analysis.md` "Coverage summary".

## 4. Review results

| Check | Result |
|---|---|
| `check_gate.py --feature 014 --gate G3` | Before the feedback: PASSED. After it: FAILED, G2 STALE (`spec.md`), G3 STALE (`plan.md`, `data-model.md`) — expected, re-approve with G4 (**Observed**) |
| `check_traceability.py --feature 014 --stage tasks` | TRACEABILITY PASSED; no gaps (**Observed**, after the edits) |
| `/speckit-analyze` re-check | `analysis.md`: Critical 0; U1, O1, O2, C1 to C5, A1 resolved; P1, P2, P3 open (process) |
| Independent tasks review (`reviews/tasks-review.md`) | Pass 1: 2 blocking, 9 worth fixing; all decided in tasks feedback 1 and applied |
| build, test, lint, type check, scan | not run (tasks stage; no code changed) |

## 5. Assumptions and open questions

| ID | Question | Owner | When |
|---|---|---|---|
| ASSUMPTION | Responsive pass widths 1280, 1024 and 375 px: one width inside each FS 9.7 band (≥ 1200, 768–1199, < 768); the baseline names bands, not widths | tech lead | G4 |
| ASSUMPTION | RC-F014-RL: T038 records the check, the UI text list and an empty result line; the named reviewer fills the result at G5; the agent never marks it passed (most restrictive reading of feedback item 2) | tech lead, G5 reviewer | G4, G5 |
| ASSUMPTION | A1: the "next link pick" in FR-026 is observed through `listReferenceValues` (most restrictive reading; F-014 adds no link door) | product owner | G4 |
| P1 | `tasks.md` and `traceability.md` are uncommitted (this step may not commit) | person / sdd driver | before approving G4 |
| OI-F014-01 to -09 | Open items carried from G3, unchanged; none blocks tasks | as in `plan.md` | as in `plan.md` |

## 6. Changes since last approval

Revision 2. Tasks feedback 1 applied (`review/impact.md`, "Impact of tasks feedback 1"). `spec.md`, `plan.md`,
`data-model.md` and `test-strategy.md` changed as listed in §1 and need re-approval with G4. Commit `tasks.md` and
`traceability.md` before approving, so the approved hash is in history.

## 7. Agent self-check

- A1, A4, A6 followed. No human-owned file edited; the only governance files written are this pack and
  `analysis-report.md`.
- No task writes a human-owned file; the SC-010 CI step goes under `pipeline/proposed/` with a hand-off note (T038).
- No stop event. No injection suspect.

## 8. Recommendation (agent's, not a decision)

Approve G4 together with the re-approval of `spec.md`, `plan.md`, `data-model.md` and `test-strategy.md`, after
`tasks.md` and `traceability.md` are committed.
