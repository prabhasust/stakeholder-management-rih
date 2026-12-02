# G4 pack — 005-record-store-connector-and — prepared by agent for human review

**Ready for review.** Regenerated after tasks gate feedback #1. The analysis found **0 critical findings**. The two conditions the G3 approval placed on G4 are now decided by the product owner (DEC-F005-05 and DEC-F005-15), so this pack asks for no decision on them. This pack does not approve anything.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/005-record-store-connector-and/tasks.md` | `1b7dc64818c1a2ae2b842b74ac5b7103d041a470537b2555648c518baff20794` |
| `specs/005-record-store-connector-and/analysis.md` (also `governance/packs/005-record-store-connector-and/analysis-report.md`) | `fa35f00f5a0c71b4c2c06677b9a74ccdb8f093d2c2e3a7cbeb58aa5892205561` |

**Re-approvals that go with this gate** (stale because the feedback corrected them, AGENTS.md "stale approvals"): `spec.md` (G2.yaml has `00f0192541f6`, now `14451bb4a028`; one change, `checklists/spec-changes.md` row 16) and the plan documents `plan.md` (`256ceaa829fa`), `research.md`, `quickstart.md`, `threat-model.md` and the contract file (a header comment). Other files edited to agree are listed in `review/impact.md`.

## 2. Summary in five lines

1. There are 98 tasks in 9 phases, the same list as before. T055 now comes before T054, and T054 depends on it.
2. Every build task has a test task with a lower number, T028 included (its failing test is a new assertion in T016).
3. All 47 requirements (FR-001 to FR-043, NFR-001 to NFR-004) and SC-001 to SC-012 have a task and a test task.
4. T001 confirms the base commits (`bdacbb6`, `d08acd0`); T003 now only confirms the three packages and runs `npm ci` and `npm run build`.
5. Expected open results: P-RATE-01 is F-036's (not run here), and T-PAR-01 is run by a person in sandbox mode.

## 3. Trace coverage

- `check_traceability.py --feature 005 --stage tasks`: **Observed** `TRACEABILITY PASSED`.
- `check_gate.py --baseline`: **Observed** PASSED. `check_gate.py --gate G3`: **Observed** STALE for the files named in section 1, as expected.
- Coverage is 100%.

## 4. What changed for the feedback (tasks gate feedback #1)

| Feedback | Where |
|---|---|
| DEC-F005-05: request limit moves to F-036; T086 builds only the limiter and unit tests; no "if no value by G4" wording | `tasks.md` T002, T081, T086, "Expected open results"; `spec.md`; `plan.md`; `test-strategy.md`; `nfr-verification-plan.md`; `connector-specification.md`; `clarifications-pending.md`; `research.md`; `threat-model.md`; `quickstart.md`; `checklists/*` |
| DEC-F005-15: seven vendor facts confirmed before the first sandbox run; T085 lists them | `tasks.md` T002, T085; `plan.md`; `connector-specification.md` §11a; `research.md`; `threat-model.md`; `ring-fencing-residency.md`; contract header comment |
| T003 does not install | `tasks.md` T003, Phase 1 purpose and checkpoint |
| Fix 1: T016 per-table count equality both ways, writing-audit entry for each new text item | `tasks.md` T016, T028; `test-strategy.md` T-SEED-09 |
| Fix 2: T055 before T054; T-OPS-10 part of T043 passes after T066 | `tasks.md` T043, T054, T055, same-file note, "Expected open results" |
| Fix 3: T057 reads a `hub-wide` row as all six users; note for F-006 and F-034 | `tasks.md` T057, T095 |
| Fix 4: T078 TLS 1.1-only server | `tasks.md` T078 |
| Fix 5: T077 "500 ms doubling with jitter" | `tasks.md` T077 |
| Fix 6: stale text (spec hash in plan.md, catalogue change and import rule) | `plan.md`; `spec.md` OI-01; `connector-specification.md`; `clarifications-pending.md`; `quickstart.md`; `checklists/open-items.md` |
| Worth fixing: T-TLS-01 and T-FLT-02 timing stays early warning | `tasks.md` T085 |
| Worth fixing: hash of `prompts/author-self-check.md` | Left as noted; the file is human-owned (`tasks.md` Sources used) |

## 5. Decisions and one question for you

| # | Item | Options |
|---|---|---|
| 1 | **L1 (new, MEDIUM)**: T086 said F-002 has no rate limiter. **Observed**: `connectors/shared/types.ts` has `TargetRateLimiter` and `createTargetRateLimiter`, and `validateTargetLimits` refuses a connector with no rate limit. T086 now reuses them per user at 50% and carries a **PROPOSAL**: a simulation-only limit value in simulated mode, and a refusal to start in sandbox mode until F-036 supplies one | (a) Accept the proposal. (b) Say how the connector should get its limit with no catalogue value; T086 and `research.md` change. |

Still owed and not due at this gate: DEC-F005-02 (the Dataverse solution feature), DEC-F005-12 (NFR-PRV-05 carrier), NFR-DAT-10 for F-028 (next replanning); glossary `interaction_status` (before G5); lock file review (G5); confirming the seven vendor facts (before the first sandbox run).

## 6. Process note

**Observed**: the feature folder, the approvals and the packs are not committed, and `docs/architecture/architecture.md` has uncommitted changes (W1). Commit them on `sdd/F-005` before implement so the G4 hashes match committed files. I did not commit.

## 7. Agent self-check

- Files edited: `tasks.md` and the upstream files listed in `review/impact.md`; `analysis.md`, `analysis-report.md` and this pack regenerated.
- `tasks.md` was edited for feedback, not only by ticking boxes: this is the tasks gate, so it is allowed here.
- **Not run**: `.specify/scripts/bash/check-prerequisites.sh` (needed an approval). Stop events: none. INJECTION-SUSPECT: none.

Waiting for human decision on G4.
