Blocked

# G6 pack — F-008 Audit, Labels, Security Monitoring and Privileged Access — prepared by agent for human review

Stage: converge. **Outcome: not converged. No task appended** (the reason is in section 3). `tasks.md` was not changed by this run.

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/008-audit-labels-security-monitoring/tasks.md` (ticks only since G4) | `c69ca8c18698` |
| `specs/008-audit-labels-security-monitoring/uat.md` (new, D09 draft) | not hashed |

Plan documents changed by approved tasks, so G3 reads STALE; carried on per AGENTS.md "Stale approvals": `data-model.md` (T123), `cost-model.md` (T116). G4 STALE for `tasks.md` is ticks only. A person re-approves all three at this gate. **Observed:** `check_gate.py --feature 008 --gate G4` reported only those two G3 files.

G5: the code is not merged. This is a convergence read of the worktree, run on the driver's instruction.

## 2. Summary in five lines

1. 124 tasks. **102 ticked, 22 unticked** (T086 to T096, T098, T099, T101, T102, T104 to T107, T110, T112, T124). **Observed.**
2. US1 (elevation) and US2 (security monitoring) are built and tested in simulation for CON-13 and CON-14. US3 (CON-12, audit and labels) is not built. US4 is partly done: two of three mocks exist and mount in the test server.
3. Every gap I found is already owned by one of the 22 unticked tasks. They are held by OD-2 and OD-3 (Graph register entries and ADR-003 confirmation) and OD-1 (F-005 not merged), per `governance/stops/2026-12-02-F-008-held-by-gates.md`.
4. Constitution: no MUST violation found by static reading. The boundary test (`tests/security/f008-boundary.test.ts`) and the evidence in `nfr-evidence.md` support this.
5. I could not re-run the suite this session (see section 7).

## 3. Convergence findings

| ID | Gap type | Severity | Source | Evidence (file or area) | Remaining work |
|---|---|---|---|---|---|
| C1 | missing | HIGH | FR-016 to FR-021, SC-005, US3/AC1 to AC8 | no `connectors/audit-labels/`, no `mocks/sys-010-audit-labels/`, no label mapping, no forward job | T086 to T096 (held OD-2, OD-3) |
| C2 | missing | HIGH | FR-029, SC-006, US4/AC1 | `scripts/start-local.ts` and `mocks/index.ts` do not mount the F-008 mocks; no `local-start-f008.test.ts` | T098, T099, T112 |
| C3 | partial | MEDIUM | FR-025 | `SPEC.md` exists for CON-13, CON-14 and their mocks; not for CON-12 and `sys-010`; all-three docs check absent | T095, T101 |
| C4 | partial | MEDIUM | FR-022 to FR-024, FR-027 | shared-behaviour tests (T038 to T040) pass for two connectors; the three-way run is open | T102, T110 |
| C5 | partial | HIGH | NFR-DAT-01, NFR-DAT-02, FR-008, FR-012 | audit, outbox and cursor stores are in-memory only; no Dataverse adapters | T104 to T107, T124 (held OD-1) |
| C6 | unrequested | LOW | none | `mocks/shared/contract-checks.ts` and `route-helpers.ts` are shared helpers beyond the named files; used by the new mocks | none: no task needed. Noted in the file list for the PR |

**Why no tasks were appended.** Every finding C1 to C5 is the same work as an existing unticked task. Appending copies would give each piece of work two numbers and two tick boxes, and `/speckit-implement` would meet the same hold. I found no gap that no existing task owns. If a person prefers a Convergence phase that restates them, that is a person's call.

**Metrics.** Checked: 37 FRs, 8 SCs, 4 user stories (about 55 acceptance scenarios), the NFR rows in `nfr-verification-plan.md`, and the plan's decisions (ADR-003, ADR-005 import rule, OD-1 to OD-3). By gap type: missing 2, partial 3, contradicts 0, unrequested 1. By severity: critical 0, high 3, medium 2, low 1. Constitution principles: read through `nfr-evidence.md` and `threat-model-results.md`, not re-derived principle by principle.

## 4. Met, partial, missing (by requirement group)

| Group | Status | Mode of the evidence |
|---|---|---|
| FR-001 to FR-008 (elevation) | **met** in simulation; FR-008 durable storage **partial** (C5) | simulated (mocks, in-memory stores); early warning only |
| FR-009 to FR-015 (monitoring) | **met** in simulation | simulated |
| FR-016 to FR-021 (audit, labels) | **missing** (C1) | none |
| FR-022 to FR-027 | **met** for CON-13 and CON-14; **missing** for CON-12 | simulated |
| FR-028 to FR-032 | **partial**: two of three mocks; start command not wired (C2) | simulated |
| FR-033 to FR-037 (pack) | **met** for monitoring and privileged access; sys-010 seed items are T024's and are ticked | simulated |
| Extra | C6 | n/a |

All "met" rows are early warning. Evidence for access rules, AI behaviour, report security and Microsoft limits counts only from real services in sandbox mode (NFR-INT-11).

## 5. What a person must still run in sandbox

- CON-12 contract tests against the UST tenant (`sandbox-handoff.md`), after OD-2, OD-3 and T093.
- The real privileged access tool: approver-group enforcement, no standing access, and the hub's own check (NFR-RF-03; F-009).
- Real Dataverse roles: append-only audit tables, outbox and cursor columns (NFR-DAT-02; F-005, T104 to T107).
- Real monitoring-tool alerting (NFR-SEC-L03; the client's).
- `uat.md` UAT-001 to UAT-014. All are `not run`.

## 6. Assumptions and open questions

- **ASSUMPTION:** duplicate tasks add no value (section 3). Owner: tech lead.
- **Open (from the stop note):** OD-2 and OD-3 (security lead, connector engineer); OD-1 (tech lead); or accept F-008 without US3 as a change request (tech lead).
- **Open:** `npm test` does not run as written in this worktree (section 7). Owner: driver maintainer.
- **Open:** dependency-cruiser finds a cycle in F-002 code (`mocks/shared/run-manager.ts` and `status.ts`). Not F-008's (`handoff.md`).

## 7. Agent self-check

- Gate: G4 check, expected-stale case, carried on. G5 merge not present; noted above.
- **Checks run this session:** `check_gate.py` (Observed: two expected G3 stale files). `npm test` ran and **failed to start** (vitest loads `tests/helpers/global-setup.ts`, which is not in this worktree, and finds no test files). `npm run type-check` printed no error, but I did not read its exit code beyond that output, so I do not claim a pass. The scratch vitest config (`.sdd-verify/vitest.config.mjs`) needed an approval I did not have, so it was **not run**.
- Last observed full-suite result is from the earlier implement run: 79 files, 527 passed, 2 skipped (`nfr-evidence.md`). That is carried forward as earlier evidence, not a result of this run.
- Build, lint, scan, residency and graph-scopes: **not run** this session.
- No code, spec, plan or tasks file was changed. New files: `uat.md`, this pack.
- INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Do not approve G6 as converged. Take option 1 of the stop note: approve OD-2 and OD-3, then re-run implement for T086 to T102, T110 and T112. Then decide F-005 (option 2) or take the adapters as a change request (option 3). Re-approve `data-model.md`, `cost-model.md` and `tasks.md` at the same time. Then re-run converge.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/spec.md` | G2 approved | `a94371522242` |
| `specs/008-audit-labels-security-monitoring/plan.md` | G3/G4 | `10c7df73c984` |
| `specs/008-audit-labels-security-monitoring/tasks.md` | G4, ticks only | `c69ca8c18698` |
| `specs/008-audit-labels-security-monitoring/nfr-evidence.md` | T117 | `be1f38bcbd59` |
| `specs/008-audit-labels-security-monitoring/threat-model-results.md` | T118 | `bc29b496b3f4` |
| `specs/008-audit-labels-security-monitoring/handoff.md` | T115 | `813494ca60a4` |
| `governance/stops/2026-12-02-F-008-held-by-gates.md` | stop note | not hashed |
