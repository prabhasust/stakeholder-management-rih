# G6 pack — 011-azure-hosting-as-code (F-011) — prepared by agent for human review

**Ready for review.** The code a machine can check is converged. This pass found no new gap and appended no task. The unit suite (507 tests) and the structural Bicep suites (71 tests, pinned CLI) pass in simulated mode. Four earlier tasks stay open because they need a person (T068, T071, T075, T081). Addressed to the product owner and tech lead (the same person under WVR-001).

## 1. Convergence outcome

No new finding. `tasks.md` was not changed in this pass; Phase 8 (T080, T081) is from the earlier pass. Every gap seen is already carried by an unticked task, so adding another would duplicate it. G4 check: passed. Whether the G5 PR was merged by a human could not be checked from this worktree (branch `sdd/F-011`, last commit a WIP): **a person confirms it**. `check-prerequisites.sh` needed approval, so paths were derived by hand (`specs/011-azure-hosting-as-code/`).

## 2. Evidence seen in this session

| Check | Result |
|---|---|
| `npm run test` | **Observed** 72 files, 507 passed, 0 failed |
| `npm run test:infra` | **Observed** `bicep lint` clean on both entry templates; 10 files, 71 passed |
| `npm run lint`, `npm run type-check` | **Observed** both exit 0 |
| gitleaks | not run: needs approval (re-tried this pass) |
| YAML parse of `infra.yml` | not run: no permitted tool |
| `check_residency.py`, `check_graph_scopes.py`, build | Observed by the implement run (passed); not re-run here |

All of the above ran against **simulated** inputs (synthetic fixtures, structural checks on compiled templates); no sandbox evidence exists. The `tests/infra/` suites were never seen failing first (implementation-notes, "Test-first evidence"), so their strength is not proven by a red run.

## 3. Requirements: met, partial, missing, extra

| ID | Status | Evidence |
|---|---|---|
| FR-003, FR-005 to FR-010, FR-025, FR-027, SC-001, SC-004, SC-006, SC-008 | Met | Unit suites `profile-check-*` pass (Observed, simulated) |
| FR-001, FR-002, FR-017 (CLI part), FR-020, FR-022, FR-023, SC-002, SC-003 | Met | `hosting-*`, `profile-check-proposed`, `local-start-independence` pass (Observed, simulated) |
| FR-011 to FR-016, FR-018, FR-019, FR-021, FR-026, SC-005 | Met structurally | `tests/infra/` pass on compiled templates (Observed, simulated). Access-rule, TLS and network evidence counts only from a sandbox (NFR-INT-11): S-01 to S-10 |
| FR-004 | **Partial** | Schemas published and byte-identical; TS-18 cannot assert "every property has a description" because the approved schemas leave nested properties bare (deviation 1). Needs a decision |
| FR-015 "in AUD" | **Partial** | A budget has no currency property; AUD confirmed only at S-07 (deviation 4) |
| FR-024 | Met at G3 | Counting check `cost-model-counts.test.ts` passes |
| SC-007 | Partly evidenced | No `az`, no sign-in (tested). T075's literal criterion is unmet: the branch carries earlier commits and its own gate records under `governance/` (T075 unticked) |
| Extra | `infra/main.bicep` | F-001 placeholder the plan says to leave unchanged (plan.md); not extra |

Plan decisions ADR-001 to ADR-006 copied to `docs/adr/` (Observed present). Constitution: no MUST violation found in the code read.

## 4. Tasks still open

- T068 and T081: the `infra` job is written; its YAML parse needs a person (T081, then tick T068).
- T071: gitleaks needs a person; the threat table is recorded.
- T075: needs your wording of the criterion, or acceptance of the recorded evidence.

## 5. What a person must run in sandbox

S-01 to S-10 as listed in `implementation-notes.md` (T067) and in `uat.md` UAT-09 to UAT-11. A mock proves none of them.

## 6. Decisions for you

1. TS-18 / FR-004: add descriptions by a G3 change request, or relax TS-18.
2. T075: define the base commit for "this feature's change set", or accept the recorded `git status` evidence.
3. Tag exemption list (3 extra types) and the six role ids: confirm at S-01.
4. Install `pipeline/proposed/infra.yml` under `.github/workflows/`.

## 7. Alignment review

- **Built**: a safe, region-locked profile check and a one-code-many-environments describe step; templates for all 18 plan resource types, lint-clean and structurally tested.
- **Next**: run gitleaks and the YAML parse, then S-01 to S-10 in the sandbox.
- **Drift**: none from intent found. One tension: the `tests/infra/` suites passed on their first run and were never seen red, so their strength is unproven (mutate a template to check).
- **Idea**: have the describe step print the resource-type list so S-01 compares against it automatically.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1 | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/plan.md` | G3 plan | `8aff682d212a` |
| `specs/011-azure-hosting-as-code/tasks.md` | G4 + Phase 8 | Not hashed here |
| `specs/011-azure-hosting-as-code/implementation-notes.md` | Implement run | Not hashed here |
