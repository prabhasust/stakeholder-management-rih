# G4 pack — 009-joiners-movers-and-leavers — task list, prepared by agent for human review

**Ready for review.** This pack is not an approval. It is the second G4 pack: `tasks.md` was revised for tasks
feedback 1 (`specs/009-joiners-movers-and-leavers/review/tasks-feedback-1.md`, `a33de75376df`). Every point of that
feedback is applied; no task was added (60 tasks). The analysis report's re-check section
(`governance/packs/009-joiners-movers-and-leavers/analysis-report.md`, same text as
`specs/009-joiners-movers-and-leavers/analysis.md`) gives **Critical Issues Count: 0**, no HIGH, and 3 findings
still open (X1, I4, I5). Implement cannot start until DEC-F009-06 is met (X1, section 5).

## 1. What you are approving

Hash computed in this session with `shasum -a 256`. Re-run `python3 governance/scripts/check_gate.py --hash`
before approving.

| File | SHA-256 |
|---|---|
| `specs/009-joiners-movers-and-leavers/tasks.md` | `481c47686643801c2b441745c695a3470b927548395d4838c5ff438e399bfc8e` |

G3 is valid (Observed this session: `check_gate.py --feature 009 --gate G3` → GATE CHECK PASSED, WVR-001 note).
`spec.md` is unchanged (`78b6708d75b2`). T002, T003 and T056 will change G3-approved plan documents
(`data-model.md`, `contracts/directory-access-port.md`, `contracts/bff-job-control-relay.openapi.yaml`,
`docs/architecture/architecture.md`) because G3's notes ask for it. T056 also copies the CON-01 and identity-mock
delta rows into F-004's `connector-specification-con-01.md` and `mock-specification-identity.md`, as the delta
files say. AGENTS.md "Stale approvals" covers this, and a person re-approves them at G5.

## 2. Summary in five lines

1. 60 tasks in 9 phases (Observed: `grep -c` of task lines), within G3's "about 60".
2. Every behaviour task comes after a "Write failing test" task; each first failing run is recorded in
   `implementation-notes.md` as Observed evidence (P10).
3. Blocking points of the review are closed: T016 runs the five fault modes for both new CON-01 reads (throttled
   split into within and beyond `retryLimit`; `getUserAccount` 404 → `not_found`); T046 runs every elevation file
   and asserts 100% actual = expected in each run report, and T052 ELV-01 uses the never-approved scenario (T052
   not `[P]`); T025 and T029 assert one F-004 FR-011 log entry per refusal, with the 503 path tested directly.
4. No task writes a human-owned file. `environments/` profiles, the GEN-009 record, register update P-04 and the
   Graph `$select` confirmation stay a person's work (T060).
5. The proposed split, if wanted, is still Story 6 (T050 to T055 and the item 10 part of T048).

## 3. Trace coverage

- **Observed**: `check_traceability.py --feature 009 --stage tasks` → TRACEABILITY PASSED; `traceability.md`
  regenerated (`a735fd9a9b10`).
- FR-001 to FR-029, NFR-001 to NFR-003 and every baseline id the spec cites have tasks. SC-009 is now covered in
  full (T046 elevation run reports). FR-011 and NFR-SEC-L01 now include T025 and T029.
- Out of scope and carried, recorded by T004: FS-DQ-03 (F-031), NFR-SEC-A08 (F-036), FS-R2-18 (Release 2),
  NFR-SEC-A13 (licence flag) and FS-ACC-05 (F-006).

## 4. Review results

- Independent review `specs/009-joiners-movers-and-leavers/reviews/tasks-review.md` pass 1: 3 blocking, 11 worth
  fixing. All addressed per the feedback's decisions (map below).
- Analysis: 0 CRITICAL, 0 HIGH; open after re-check: X1 (precondition), I4 and I5 (LOW).

| Feedback item | Task(s) changed |
|---|---|
| 1 `getUserAccount` faults, throttled split | T016, T018 |
| 2 elevation run reports, never-approved source, `[P]` | T046, T048, T052, T053, Dependencies, Parallel examples |
| 3 refusal logging incl. 503 | T025, T029, T031 |
| 4 request identifier | T015, T018 |
| 5 delta rows into F-004 files | T056 |
| 6 `seededBackends` | T007 |
| 7 first failing run recorded | Task-format note |
| 8 ROLE-01 source | T028 |
| 9 preconditions | T001 |
| 10 FR-019 coverage, `baseUrl` pattern | Coverage table, T005 |
| SC-007 / FR-025 "exactly one" | `checklists/spec-changes.md` SC-1 (no task change) |

## 5. Assumptions and open questions

| ID | Point | Owner | Status |
|---|---|---|---|
| X1 | DEC-F009-06: F-006 and F-007 not merged into `sdd/F-009`. Observed this session: `packages/access-model/`, `services/bff/src/access/access-controlled-records.ts`, `services/bff/src/documents/`, `services/background/src/adapters/access-decision-source.ts` and `tests/security/access-ring-fencing-pack.test.ts` are absent. T001 will stop | Coordinator / tech lead | Open |
| I1 | "Exactly one" = one per replica when hosted | Product owner | Decided (tasks feedback 1); spec wording at next revision |
| I4 | T010 edits `data/synthetic/hub-records.ts` (plan says configuration only) | Tech lead | Accept, or note at implement |
| DEC-F009-07, 08 | `environments/` profiles before G5; Graph `$select` copies confirmed before sandbox | Tech lead | Open conditions (from G3) |
| P-04 | Graph register: add F-009 to `Directory.Read.All` `used_by` | Register owner | Open |

## 6. Changes since last approval

No G4 approval yet. Changes since the first G4 pack (`tasks.md` `3d9825a568be` → `481c47686643`): the tasks in
section 4's map, the Coverage rows FR-011, FR-019 and NFR-SEC-L01, the Required task types notes, and the
Dependencies and Parallel examples for T046 and T052. Also changed: `analysis.md` (re-check section),
`traceability.md` (regenerated), `checklists/spec-changes.md` (SC-1, SC-2), `review/impact.md`.

## 7. Agent self-check

- Files written in this pass: `tasks.md`, `analysis.md`, `traceability.md`, `checklists/spec-changes.md`,
  `review/impact.md` (all under `specs/009-joiners-movers-and-leavers/`), this pack and `analysis-report.md`.
  `spec.md` and `plan.md` not changed.
- Checks run (Observed): G3 gate check, traceability check, hashes, absence of the F-006/F-007 paths. Not run:
  build, tests, lint (no code changes at this stage).
- No stop event. INJECTION-SUSPECT: none.

## 8. Recommendation (agent's, not a decision)

Approve G4. Implement starts only after the coordinator closes X1 (DEC-F009-06).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `specs/009-joiners-movers-and-leavers/plan.md` | G3 approved | `46a531946b71` |
| `specs/009-joiners-movers-and-leavers/tasks.md` | This pack | `481c47686643` |
| `specs/009-joiners-movers-and-leavers/analysis.md` | Re-checked after tasks feedback 1 | `fdad6fe3df72` |
| `specs/009-joiners-movers-and-leavers/review/tasks-feedback-1.md` | Tasks feedback 1 | `a33de75376df` |
| `specs/009-joiners-movers-and-leavers/reviews/tasks-review.md` | Pass 1 | not hashed |
| `governance/approvals/009-joiners-movers-and-leavers/G3.yaml` | 2026-12-04 | `73c6ee832a63` |
| `.specify/memory/constitution.md` | 1.2.0 | `37cd950b5362` |
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | not hashed |
