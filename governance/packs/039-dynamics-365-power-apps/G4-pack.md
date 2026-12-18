Ready for review

# G4 pack — 039-dynamics-365-power-apps — prepared by agent for human review

For the tech lead, who approves G4 (under WVR-001, the product owner). The approver is a named person, not an agent. Prepared 2026-12-18.

## 0. Analysis result (run 1)

Critical Issues Count: 0

Round 2, after tasks feedback 1 (coordinator, DLG-001). Findings H1, M2 to M6, L1, L2 and L5 are resolved in `tasks.md`; open: M1 and L4 (spec text, next spec revision), L3 and L6 (accepted). Full report: `specs/039-dynamics-365-power-apps/analysis.md`. Summary: `analysis-report.md`.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/039-dynamics-365-power-apps/tasks.md` | `6fcf385b00699512f5d72658696c5eb1024db63063bba4fde3d76f7e90603f45` |
| `specs/039-dynamics-365-power-apps/analysis.md` | `b5845b80b0d1847dd0d35ee3270868a8131c8d176247e28e346fb54f905a8424` |

Hashes taken with `sha256sum` after the round-2 edits (**Observed**).

The plan-stage files the tasks build from (**Observed**):
- `spec.md` `8e0acd978bf1`, `plan.md` `7ca24e8b5083`, `test-strategy.md` `ed325d7f0d8b`, `data-model.md` `b917a637e934`
- `CON-19.md` `55b018d2d206`, `CON-20.md` `939608edb49c`, `CON-21.md` `437a7605bd5c`
- `dynamics-365-mock.md` `ed7246b7d0af`, `portal-site-mock.md` `e79cb614ccec`, `app-client-mock.md` `4b2078d9fa7e`
- `docs/architecture/architecture.md` `9589fad83a4b`

`check_gate.py --feature 039 --gate G3`: **Observed** PASSED.

## 2. Summary in five lines

1. There are **64 tasks** (T001 to T064; none added or removed in round 2) in 9 phases. The size, against the usual 40, is a product owner decision held by the coordinator, as for F-033 and F-035; no build starts until it is made. `tasks.md` lists each story's tasks under "Size and story task lists" so a split could be named quickly. Shared modules and identity come first, then seeds and answer key, then the three mocks (each before its connector), then CON-19, CON-21, and the caller rule with CON-20, then the probe. Raising the pack version is the last build task (T061), followed by a stop for the seed review records.
2. Everything is built fail-closed while OI-01 is open (DEC-F039-F042-FAIL-CLOSED). T-IT69, T-IT116 and T-IT117 assert the refusals now. The `[view]` tests prove the data-flowing logic under a test-only catalogue view.
3. Every route, job and mock is reached through `startSystem()`. The new doors join the ring-fence probe (T049).
4. No task writes a human-owned file, adds a package, sets a connector to live or runs sandbox mode.
5. H1 is resolved (option B): T001 lists the F-039 contracts in the served-contract guard first, so `npm test` is green from T001 and stays green.

## 3. Trace coverage

- FR-001 to FR-035 and SC-001 to SC-008 each have tasks. Coverage is 100%.
- `check_traceability.py --feature 039 --stage tasks`: **Observed** `TRACEABILITY PASSED`.
- The table by requirement is in `analysis.md`.

## 4. Review results

- This analysis was run by the agent and is not independent.
- An independent tasks review (pass 1, `reviews/tasks-review.md`) found 1 blocking finding (H1) and the "worth fixing" items; all are addressed in this round. Pass 2 has not been run.
- Reviews E06, E09 and E12 are still listed as **not run** in the plan.
- Contract lint has not been run (DEC-F039-17, owner tech lead, due at G5).

## 5. Please check

1. **H1: resolved.** T001 now lists the three F-039 contract files (BFF contract served, two vendor slices excluded) and adds 501 stubs with a not-built list, so the guard and the door checks pass and `npm test` is green from T001. One new point for you: once built, the Dynamics doors answer 503 while OI-01 is open, which the door inventory reports as a finding unless allowed; T001 adds a named allowance citing DEC-F039-F042-FAIL-CLOSED (a PROPOSAL, recorded under "Hand-offs"). Not run here: `node_modules` is absent, so this is **Inferred** from reading the guard and the inventory.
2. **M1:** the spec's A-09 still says OI-01 must close before G3. DEC-F039-F042-FAIL-CLOSED lifted that. The spec is to be amended at its next revision; no task change.
3. **M2 to M4: resolved.** T021/T023 (no sensitivity is most restrictive), T032 (token expires on page 2), T018/T035 (zero-visibility user).
4. **M5:** a web-app test client stands in for the web app's log in T-RID-01, because F-039 adds no screen. Recorded in T035 as a PROPOSAL; approving accepts it.
5. **M6: resolved.** T044 and T047 state and test that `400 bad_request` is the HTTP form of category `bad_data`.
5a. **L1, L2, L5: resolved.** T049 states the token per door; T060 and T064 hand the SIM §13 lists to the SIM owner; each regression guard names one mutation (T049, T051, T054) and is listed for G5 (T064).
6. **Approved documents:** T004, T052, T056 and T058 may update plan documents. G3 will then show those documents stale until the code gate. F-004's identity contract (1.1.0 → 1.2.0) also goes stale at T013 and is re-approved at F-039's code gate.

## 6. Open items

| Item | Owner | Due |
|---|---|---|
| OI-01: data classes for SYS-015, SYS-024 and SYS-019; locations for SYS-015 and SYS-019 | Architect, compliance owner, catalogue owner | Before any sandbox use |
| Product owner decision on the 64-task size (no split, no dropped story) | Product owner, via the coordinator | Before any build |
| M1, L4: spec text refresh | Product owner | Next spec revision |
| F-004 G3 re-approval (CR-F039-02) | Architect, security lead | G5 |
| Contract lint (DEC-F039-17) | Tech lead | G5 |
| Seed review records after T061 (DEC-F039-08) | Product owner | After T061 |
| OI-F017-03, DEC-F039-12, DEC-F039-14, D19, PA-01 to PA-04 | As listed in `plan.md` | Before sandbox, or as listed |
| SIM §13 additions (L2) | SIM owner | Before G6 |

## 7. Checks

- **Observed**:
  - G3 gate check passed.
  - The prerequisites script passed.
  - Tasks traceability passed.
  - Hashes were taken with `sha256sum`.
- **Not run**: build, test, lint, type check, scan, residency and graph scopes. This is a planning stage, and `node_modules` is not installed here.

## 8. Recommendation (the agent's, not a decision)

All findings the feedback named are fixed in `tasks.md`. Approve G4 once the product owner has decided the task count; M5 is accepted by approving unless you say otherwise.
