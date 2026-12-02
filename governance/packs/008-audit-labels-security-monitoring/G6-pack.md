Needs input

# G6 pack — F-008 Audit, Labels, Security Monitoring and Privileged Access — prepared by agent for human review

Stage: converge, after convergence feedback 1 (2026-12-03). **Outcome: converged except one step that only a person can take** (the review of identity seed GEN-003). Prepared by the agent; it approves nothing.

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/008-audit-labels-security-monitoring/tasks.md` (ticks only) | `aa092ae96a6d` |
| `specs/008-audit-labels-security-monitoring/spec.md` (FR-018, FR-019, FR-036, SC-007, D-PLT, D-OD3-1 to 7) | `4ea7ab8cfc31` |
| `specs/008-audit-labels-security-monitoring/cost-model.md` | `b9d17fc5d749` |
| `specs/008-audit-labels-security-monitoring/mock-specifications.md` | `9a7b7b637af0` |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-003-con12-graph-operations-and-permissions.md` | `81188c35c2a7` |
| `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` | `5cd262d8d2d2` |

G3 and G4 read STALE for plan documents and `tasks.md` that this feedback told the agent to change; a person re-approves them with this gate (AGENTS.md "Stale approvals"; `prompts/apply-feedback.md`). The spec is re-approved at the code gate. See `review/impact.md`.

## 2. Summary

1. **Generator (decision 7):** done. SYS-010 audit events and labels are pack items routed by rule R10; the seed is the routed seed; the access plants are the pack's CON-12 plants (1); counts and version are read from the pack; pack 2.2.0. **Observed.**
2. **OD-3 design (decisions 1 to 6):** ADR-003, CR-F008-02, cost-model line 7 and Q-3, the mock specification, FR-018 and FR-019 amended and recorded as D-OD3-1 to D-OD3-7.
3. **Built:** T086 to T096, T101, T110 ticked. CON-12 (`connectors/audit-labels/`), the SYS-010 mock, label rules, forward job, both SPEC.md files.
4. **Not ticked:** T098, T099, T102, T112 (the whole start fails at `mock-SYS-001`, see section 4). T104 to T107 and T124 stay held for F-005 (OD-1).
5. Tasks ticked: 115 of 124 (**Observed**, `grep` of `tasks.md`).

## 3. Checks (all run this session, **Observed**)

| Check | Result |
|---|---|
| build (`npm run build`) | pass |
| type check | pass |
| lint | pass |
| test | 2266 passed, 4 failed, 9 skipped. 3 failures are the start tests that need the GEN-003 review (`local-start-simulation.test.ts` x2, `local-start-f008.test.ts` x1). The 4th, the direct-call proxy log test, failed once under full-suite load and passes alone (**Inferred** load flake). |
| scan | not run as a separate command; the foundation scan runs inside `npm test` and passes |
| residency | pass: 0 region problems, 12 unrecorded locations (existing) |
| graph scopes | pass: 0 problems |
| `check_traceability.py`, contract lint (Spectral) | not run |

## 4. Needs a person

1. **Review GEN-003** and write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-003.yaml` (human-owned). Raising the pack version to 2.2.0 regenerated the F-004 identity seed. **Observed:** it equals the reviewed GEN-002 apart from `packVersion` and `generationId`. Until the record exists the whole start refuses it, so T098, T099, T102 and T112 cannot be ticked. After the record exists, re-run `npm test -- tests/integration/local-start-f008.test.ts tests/integration/local-start-simulation.test.ts`.
2. Choose one label source: `SecuritySettings.sensitivityLabelMapping` and `retentionLabels`, or `infra/profiles/proposed/label-settings.simulation.json`.
3. Re-word T086 to T093 and T102 in `tasks.md` (they still say 31 events, `Sites.Selected`, 20 plants).
4. Sandbox set-up for CON-12 (`sandbox-handoff.md`): link the Azure subscription, protected-API validation, fill the label settings, set the cap.
5. Refresh `analysis.md`, `nfr-evidence.md`, `threat-model-results.md`, `release-notes-draft.md`, `uat.md` (they still describe CON-12 as held). Not done in this run.

## 5. Differences from the plan

- No `graph-client.ts`; the calls are in `connectors/audit-labels/index.ts`.
- A mock-only `x-mock-token-kind` header separates application from delegated tokens.
- The metered call count is in memory and resets on restart.
- Two builds files (`audit-labels` connector and forward job) were written before T089 was first run; `review/convergence-build-log.md` says so.

## 6. Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/review/convergence-feedback-1.md` | feedback 1 | not hashed |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-003-od3-confirmation-draft.md` | 2026-12-03 | not hashed |
| `specs/008-audit-labels-security-monitoring/review/convergence-build-log.md` | this run | not hashed |
| `governance/standards/graph-permission-register.yaml` | with the four OD-2 entries | not hashed |
