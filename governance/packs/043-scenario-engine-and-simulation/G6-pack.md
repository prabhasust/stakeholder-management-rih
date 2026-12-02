# Needs input

# G6 pack — F-043 Scenario Engine and Simulation Support — prepared by agent for human review

**Decision asked for:** approve, approve with conditions, or reject G6 (convergence). Approvers: product owner and tech lead (both held by the user).

## 1. What you are approving

| File | Hash (12) |
|---|---|
| `specs/043-scenario-engine-and-simulation/tasks.md` (Phase 9: Convergence, T132 to T136 appended; nothing else touched) | `f9718a12109a` |
| `specs/043-scenario-engine-and-simulation/uat.md` (draft, 10 scenarios, none run) | `bdd1f954f48d` |

## 2. Summary in five lines

1. Outcome: **tasks appended** (5 tasks, Phase 9). Not converged.
2. All 131 tasks are ticked; `npm test` passes (97 files, 468 tests, **Observed** this session).
3. One approved-source conflict (R-1: probe result against the run-result rule) is a HIGH finding; it needs a person's decision, not a code choice.
4. Four smaller gaps: settings path (D-1), package script behaviour (R-3), checks recorded as not run, missing fail-first evidence.
5. No constitution MUST violation found; no real data, no non-loopback address, no live or sandbox connector.

## 3. Trace coverage

Classification of every FR and NFR (evidence mode: all **simulated**; no real service involved, so none of it counts as evidence for access rules or report security, NFR-INT-11).

| Status | IDs |
|---|---|
| Met (tests pass, `check_traceability.py` passed at G5; **Inferred** by reading notes, tests and spot-checks, not re-run per ID) | FR-001 to FR-012, FR-014 to FR-023, FR-025 to FR-035, NFR-001 to NFR-007 |
| Partial | FR-013 and FR-024 (R-1: run result departs from the data-model rule); FR-017 and FR-029 (D-1: settings path); FR-018, FR-033 and NFR-001 (R-3: scripts add a simulated today); NFR-006 and FR-029 evidence (depcruise, gitleaks, Spectral not run) |
| Missing | none |
| Extra | none found. `mocks/shared/engine-event.ts` and `schema-validator.ts` are support modules for FR-011 and FR-016; plan names one of them, so the tech lead may want to confirm |

Success criteria: SC-001 to SC-007 have passing tests in simulated mode; SC-002 was **Observed** at 30.0 minutes (target 27 to 33) in the G5 notes (not repeated now). **SC-008 not run: needs a person** (UAT-043-01).

## 4. Review results

No independent E-series review was run in this step. Findings (full table below). No CRITICAL.

| ID | Gap | Severity | Source | Evidence | Task |
|---|---|---|---|---|---|
| F1 | contradicts | HIGH | FR-013, FR-024, data-model "Result rule" | `mocks/scenario-engine/run-report.ts` lines 24 to 32 drop the probe result when a passing `probe_result` expectation exists; data-model line 195 has no such exemption | T132 |
| F2 | partial | MEDIUM | T028, plan layout | `mocks/environments/` absent; file is at `mocks/simulation-settings/sim-local.json` | T133 |
| F3 | partial | MEDIUM | T006, plan "Developer and run commands" | notes R-3: scripts set a simulated today | T134 |
| F4 | partial | MEDIUM | T002, T003, T127, NV-06 | depcruise, gitleaks, Spectral, `npm ci` recorded `not run` | T135 |
| F5 | partial | LOW | P10, AGENTS.md "Tests first" | US2, US4, US5 and T119 tests first run after code (notes, **Inferred**) | T136 |

Counts checked: 35 FR, 7 NFR, 8 SC, 5 user stories, plan decisions PD-01 to PD-16 by sampling, constitution P1, P2, P9, P10, P12, P13, P17 by reference in tasks. Findings: contradicts 1, partial 4, missing 0, unrequested 0.

## 5. Assumptions and open questions

| # | Item | Owner |
|---|---|---|
| R-1 | Which text wins: the data-model result rule or "every sample passes" (T051, T089)? Raise as CR-F043-03 | Product owner |
| D-1 | Move the settings file (needs the `environments/` permission rule lifted) or amend the plan | Tech lead |
| R-3 | Keep or revert the simulated-today behaviour of the two package scripts | Test lead |
| — | Run SC-008 and the other UAT scenarios; sign `uat.md` | Business owner, test lead |
| — | Glossary terms (CHK011), `features.yml` briefs, S1, O3 (carried from G5) | As in G5 pack |
| — | **ASSUMPTION:** step 2 of this skill ("confirm all G5 PRs are merged by humans") could not be verified here: this run sits on branch `sdd/F-043` with the G5 pack untracked, and no merge or PR state is readable from the worktree. The G4 gate check passed. Please confirm G5 before relying on this pack | Tech lead |

## 6. Changes since last approval

`tasks.md`: Phase 9 appended. `uat.md` and this pack are new. No other file changed by this step. The working tree still holds the earlier uncommitted edits (`implementation-notes.md` and ticked boxes in `tasks.md`).

## 7. Agent self-check

- Appended only; no spec, plan, code, or existing task changed. No human-owned file edited.
- Checks run: `check_gate.py --feature 043 --gate G4` passed (waiver WVR-001 noted); `npm test` passed. **Not run:** `check-prerequisites.sh` (permission denied; paths taken from `.specify/feature.json`), build, lint, type-check, residency and graph-scopes scripts, depcruise, gitleaks, Spectral. Their G5 results are carried from the G5 pack and are labelled as such.
- Sandbox: **a person must still run** (not in this feature's remit but listed for later gates): access rules, probe behaviour, report security and platform limits against real services (NFR-INT-11); sandbox play has no owner (O3).
- Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Approve with conditions: decide R-1 first (T132), then run `/speckit-implement` for T133 to T136, then a second converge. Do not sign UAT until the people have run it.

## Alignment review (standing practice)

- **Built:** the whole of tasks.md, 14 samples passing against the test-only target.
- **Next:** decide R-1; intake features (F-004, F-008, F-012, F-017, F-032, F-037) then turn `incomplete` samples green.
- **Drift:** R-1 is the one real drift from intent: a probe `fail` could be hidden by a scenario author's own expectation, which weakens the ring-fence early warning.
- **Idea:** have the report always print the raw probe result next to the run result, so a security fail is never silent whatever the decision on R-1.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043 | `cd55dda472ea` (as listed in tasks.md; not recomputed) |
| `specs/043-scenario-engine-and-simulation/plan.md` | G3 with PD-16 | `e6a384496534` (as listed in tasks.md; not recomputed) |
| `specs/043-scenario-engine-and-simulation/data-model.md` | F-043 | `9681deeabcc6` (as listed in tasks.md; not recomputed) |
| `specs/043-scenario-engine-and-simulation/tasks.md` | with Phase 9 | `f9718a12109a` |
| `implementation-notes.md`, `governance/packs/043-scenario-engine-and-simulation/G5-pack.md` | G5 | not recomputed |
