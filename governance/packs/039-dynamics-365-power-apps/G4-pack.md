Ready for review

# G4 pack — 039-dynamics-365-power-apps — prepared by agent for human review

For the tech lead, who approves G4 (under WVR-001, the product owner). The approver is a named person, not an agent. Prepared 2026-12-18.

## 0. Analysis result (run 1)

Critical Issues Count: 0

Open findings: 1 HIGH, 6 MEDIUM, 6 LOW. Full report: `specs/039-dynamics-365-power-apps/analysis.md`. Summary: `analysis-report.md`.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/039-dynamics-365-power-apps/tasks.md` | `88d166723b45270c6f1b9aa96c7d003ab678185de56fc931bcc6ee0295dd7562` |
| `specs/039-dynamics-365-power-apps/analysis.md` | `adf1c865ecb6997961867a122997365344762c8aa2053544e2f37ccee53780ba` |

If `tasks.md` is edited after these hashes were taken (for example to fix H1), refresh them before writing the approval record.

The plan-stage files the tasks build from (**Observed**):
- `spec.md` `8e0acd978bf1`, `plan.md` `7ca24e8b5083`, `test-strategy.md` `ed325d7f0d8b`, `data-model.md` `b917a637e934`
- `CON-19.md` `55b018d2d206`, `CON-20.md` `939608edb49c`, `CON-21.md` `437a7605bd5c`
- `dynamics-365-mock.md` `ed7246b7d0af`, `portal-site-mock.md` `e79cb614ccec`, `app-client-mock.md` `4b2078d9fa7e`
- `docs/architecture/architecture.md` `9589fad83a4b`

`check_gate.py --feature 039 --gate G3`: **Observed** PASSED.

## 2. Summary in five lines

1. There are 64 tasks in 9 phases. Shared modules and identity come first, then seeds and answer key, then the three mocks (each before its connector), then CON-19, CON-21, and the caller rule with CON-20, then the probe. Raising the pack version is the last build task (T061), followed by a stop for the seed review records.
2. Everything is built fail-closed while OI-01 is open (DEC-F039-F042-FAIL-CLOSED). T-IT69, T-IT116 and T-IT117 assert the refusals now. The `[view]` tests prove the data-flowing logic under a test-only catalogue view.
3. Every route, job and mock is reached through `startSystem()`. The new doors join the ring-fence probe (T049).
4. No task writes a human-owned file, adds a package, sets a connector to live or runs sandbox mode.
5. One HIGH finding (H1) would stop the implement run at T001 as written.

## 3. Trace coverage

- FR-001 to FR-035 and SC-001 to SC-008 each have tasks. Coverage is 100%.
- `check_traceability.py --feature 039 --stage tasks`: **Observed** `TRACEABILITY PASSED`.
- The table by requirement is in `analysis.md`.

## 4. Review results

- This analysis was run by the agent and is not independent.
- An independent tasks review has not been run.
- Reviews E06, E09 and E12 are still listed as **not run** in the plan.
- Contract lint has not been run (DEC-F039-17, owner tech lead, due at G5).

## 5. Please check

1. **H1 (HIGH): decide before you approve.** T001 says to stop if `npm test` fails on the base. The served-contracts guard already fails on the unlisted F-039 contract files, and T003 expects that. This is **Inferred** from the code: the test was not run because dependencies are not installed here. Options:
   - (a) Edit T001 and T003 to record the known failure instead of stopping. **Recommended.**
   - (b) Approve as written and accept that the implementer stops at T001 under G01.
2. **M1:** the spec's A-09 still says OI-01 must close before G3. DEC-F039-F042-FAIL-CLOSED lifted that. The spec is to be amended at its next revision; no task change.
3. **M2 to M4:** three fail-closed edge cases have no test:
   - a mock item with no sensitivity;
   - a token that expires mid-read;
   - a user with no Dynamics access.

   Add the cases through tasks feedback, or accept the gaps.
4. **M5:** a web-app test client stands in for the web app's log in T-RID-01, because F-039 adds no screen. Approving accepts this unless you say otherwise.
5. **M6:** T-FLT-11 expects `400 bad_request` where the spec says `bad data`. Approving accepts that `bad_request` is the HTTP form of `bad_data`, to be stated in CON-20's specification at T052.
6. **Approved documents:** T004, T052, T056 and T058 may update plan documents. G3 will then show those documents stale until the code gate. F-004's identity contract (1.1.0 → 1.2.0) also goes stale at T013 and is re-approved at F-039's code gate.

## 6. Open items

| Item | Owner | Due |
|---|---|---|
| OI-01: data classes for SYS-015, SYS-024 and SYS-019; locations for SYS-015 and SYS-019 | Architect, compliance owner, catalogue owner | Before any sandbox use |
| H1: wording of T001 and T003 | Tech lead | G4 |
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

Fix H1 with option (a), then approve G4. M2 to M4 can be added in the same feedback round. M5 and M6 are accepted by approving unless you say otherwise.
