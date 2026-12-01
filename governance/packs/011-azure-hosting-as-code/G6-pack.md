# G6 pack — 011-azure-hosting-as-code (F-011) — prepared by agent for human review

**Needs input.** The code a machine can check is converged: profile check, describe step, fixtures, proposed profile and documents satisfy the spec, and `npm run test` passes. The 14 Bicep modules and two entry templates exist, but **no template has been compiled and the 68 structural tests have not run** (no Bicep CLI here). Two small tasks were appended (T080, T081). Addressed to the product owner and tech lead (the same person under WVR-001).

## 1. Convergence outcome

`tasks_appended`: Phase 8 (T080, T081) added to `tasks.md`; nothing else changed. G4 check: passed. Whether the G5 PR was merged by a human could not be checked from this worktree: **a person confirms it**.

## 2. Evidence seen in this session

| Check | Result |
|---|---|
| `npm run test` | **Observed** 439 passed, 68 skipped, 0 failed (`tests/infra/` skipped without the CLI) |
| `npm run type-check`, `npm run lint` | **Observed** both exited without error or output (the implement run recorded `not run`; T080 records it) |
| `npm run test:infra`, `bicep lint` | not run: no Bicep CLI |
| gitleaks | not run: tool absent |
| `check_residency.py`, `check_graph_scopes.py` | Observed by the implement run (passed); not re-run here |
| Build | Observed by the implement run; not re-run here |

All of the above ran against **simulated** inputs (synthetic fixtures); no sandbox evidence exists.

## 3. Requirements: met, partial, missing, extra

| ID | Status | Evidence |
|---|---|---|
| FR-003, FR-005 to FR-010, FR-025, FR-027, SC-001, SC-004, SC-006, SC-008 | Met | Unit suites `profile-check-*` pass (Observed, simulated) |
| FR-001, FR-002, FR-017 (CLI part), FR-020, FR-022, FR-023, SC-002, SC-003 | Met | `hosting-*`, `profile-check-proposed`, `local-start-independence` pass (Observed, simulated) |
| FR-004 | **Partial** | Schemas published and byte-identical; TS-18 cannot assert "every property has a description" because the approved schemas leave nested properties bare (deviation 1). Needs a decision |
| FR-011 to FR-016, FR-018, FR-019, FR-021, FR-026, SC-005 | **Partial (written, not run)** | Modules exist (identity, tags, NSGs, diagnostics, probes, cron, people access, hub grant). Structural tests skipped; unproven until `npm run test:infra` runs. Access-rule evidence counts only from a sandbox (NFR-INT-11) |
| FR-015 "in AUD" | **Partial** | A budget has no currency property; AUD confirmed only at S-07 (deviation 4) |
| FR-024 | Met at G3 | Counting check `cost-model-counts.test.ts` passes |
| SC-007 | Partly evidenced | No `az`, no sign-in (tested). T075's literal criterion unmet because the branch carries earlier commits (T075 left unticked) |
| Extra | `infra/main.bicep` | F-001 placeholder, one comment line, not from this feature; LOW, leave or retire at review |

Plan decisions ADR-001 to ADR-006 copied to `docs/adr/` (Observed present). Constitution: no MUST violation found in the code read; a hosting rule that depends on compiled output is unverified, not violated.

## 4. Tasks still open

- Appended: T080 (record lint and type-check), T081 (parse `infra.yml`).
- Already open, need a person: T032, T035 to T061 (Bicep CLI), T071 (gitleaks), T075 (evidence criterion needs your wording), T068 (after T081).

## 5. What a person must run in sandbox

S-01 to S-10 as listed in `implementation-notes.md` (T067) and in `uat.md` UAT-09 to UAT-11. A mock proves none of them.

## 6. Decisions for you

1. TS-18 / FR-004: add descriptions by a G3 change request, or relax TS-18.
2. T075: define the base commit for "this feature's change set", or accept the recorded `git status` evidence.
3. Tag exemption list (3 extra types) and the six role ids: confirm at S-01.
4. Install `pipeline/proposed/infra.yml` under `.github/workflows/`.

## 7. Alignment review

- **Built**: a safe, region-locked profile check and a one-code-many-environments describe step; templates for all 18 plan resource types.
- **Next**: install Bicep, run `npm run test:infra`, fix templates until green; then S-01 to S-10.
- **Drift**: none from intent found. The one tension is that "all rules tested" currently means written, not run.
- **Idea**: have the describe step print the resource-type list so S-01 compares against it automatically.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1 | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/plan.md` | G3 plan | `8aff682d212a` |
| `specs/011-azure-hosting-as-code/tasks.md` | G4 + Phase 8 | Not hashed here |
| `specs/011-azure-hosting-as-code/implementation-notes.md` | Implement run | Not hashed here |
