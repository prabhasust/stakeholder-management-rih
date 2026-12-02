Needs input

# G6 pack — F-008 Audit, Labels, Security Monitoring and Privileged Access — prepared by agent for human review

Stage: converge, after convergence feedback 3 (2026-12-03). **Outcome: partial. 119 of 124 tasks ticked. The five open tasks (T104 to T107, T124) need a decision from a person first** (section 4, item 1). Prepared by the agent; it approves nothing.

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/008-audit-labels-security-monitoring/tasks.md` (ticks only) | `5e4350164b80` |
| `specs/008-audit-labels-security-monitoring/spec.md` (FR-018, FR-019, FR-036, SC-007, D-PLT, D-OD3-1 to 7) | `1fe8a40d1bc0` |
| `specs/008-audit-labels-security-monitoring/cost-model.md` | `b9d17fc5d749` |
| `specs/008-audit-labels-security-monitoring/mock-specifications.md` (rule R11, pack 2.3.0) | `be2523a88d27` |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-003-con12-graph-operations-and-permissions.md` | `81188c35c2a7` |
| `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` | `5cd262d8d2d2` |
| `specs/008-audit-labels-security-monitoring/contracts/audit-labels-seed.schema.json` | `6f9e68e0f170` |
| `specs/008-audit-labels-security-monitoring/implementation-notes.md` | `202d367829fd` |

G3 and G4 read STALE for plan documents and `tasks.md` that the feedback told the agent to change; a person re-approves them with this gate (AGENTS.md "Stale approvals"; `prompts/apply-feedback.md`). The spec is re-approved at the code gate. See `review/impact.md`.

## 2. Summary

1. **Generator (decision 7):** done. SYS-010 audit events and labels are pack items routed by rule **R11** (F-005 uses R10); the seed is the routed seed; counts (16 audit events, 9 labels, 1 access plant) and the version are read from the pack; **pack 2.3.0**. **Observed.**
2. **GEN-004:** the review record `directory-review-GEN-004.yaml` exists; `npm run generate` recorded it in `generation-log.json`; the start tests pass; T098, T099, T102 and T112 are ticked. T112: 31 lines in 0.1 s against the 300 s limit. **Observed.**
3. **One label source:** `packages/security-domain/src/settings.ts` is the only reader (sensitivity labels, retention labels, `monthlyLabelCallCap`; the mapping is derived). The simulated profile file keeps the same keys. **Observed.**
4. **OD-3 design (decisions 1 to 6):** ADR-003, CR-F008-02, cost-model line 7 and Q-3, the mock specification, FR-018 and FR-019 amended and recorded as D-OD3-1 to D-OD3-7. `analysis.md`, `nfr-evidence.md`, `threat-model-results.md`, `release-notes-draft.md`, `uat.md`, `handoff.md` and `change-requests.md` now agree with them.
5. **Built:** T086 to T096 (CON-12, the SYS-010 mock, label rules, forward job, SPEC.md files), T098 to T103, T110 to T123 as ticked.
6. **Not built: T104 to T107 and T124** (Dataverse adapters over CON-08, and the evidence that waits for them). See section 4, item 1: CON-08 on this branch does not contain the four tables.
7. Tasks ticked: 119 of 124 (**Observed**, `grep` of `tasks.md`).

## 3. Checks (all run in this session, **Observed**)

| Check | Result |
|---|---|
| build (`npm run build`) | pass |
| type check (`npm run type-check`) | pass |
| lint (`npm run lint`) | pass |
| test (`npm test`) | pass: 358 files, 2803 passed, 2 skipped, 0 failed. The direct-call proxy log test is a known load flake that passes alone; it did not fail this run and was not chased |
| scan | not run as a separate command; the foundation scan runs inside `npm test` and passes |
| residency (`check_residency.py`) | pass: 0 region problems, 12 unrecorded locations (existing) |
| graph scopes (`check_graph_scopes.py`) | pass: 0 problems |
| `check_traceability.py --feature 008 --stage implement` | **FAILED**: no requirement without a task, no task without a trace ID, none unknown. 10 requirements have no citing test file: FS-ACC-07, FS-ACC-08, FS-DOC-04, NFR-DAT-04, NFR-INT-01, NFR-RF-05, NFR-SEC-L04, NFR-SEC-S08 (out of scope, carriers in `handoff.md`), NFR-INT-02, SYN-CHK-18. No citation was added to a test that does not test the requirement |
| contract lint (Spectral) | not run: not installed (T003 person action) |

## 4. Needs a person

1. **Decide CR-F008-03 so T104 to T107 and T124 can be built.** The feedback says CON-08 and the records mock are on the branch; they are, but only with F-005's 25 canonical tables. `srih_elevationrequest`, `srih_elevationstep`, `srih_securityeventoutbox` and `srih_readcursor` are not in `packages/canonical-model/types.ts`, in the F-005 OpenAPI contract the mock reads, or in the connector's `TableName`. Adding them changes F-005's approved contract, canonical model, access rules and mock (append-only tables; a four-column update rule; a two-column rule), a schema and public API change under AGENTS.md, and CR-F008-03's decision line is blank. Options: (a) approve CR-F008-03, then the agent writes T104 first and records it red, then T105 to T107, then T124; (b) move the adapters to a later feature and mark T104 to T107 and T124 out of this feature's scope. Recommended: (a). Until then every adapter row reads Held, never passed.
2. **Commits.** No commit was made in this run because `prompts/apply-feedback.md` says not to commit or push. The working tree holds the F-008 changes of feedback 2 and 3 (and the GEN-004 record). A person commits them as T### [FR-###] summary, or tells the agent to.
3. **Test-first (P10) gaps for the code gate:** T104 to T107 (not built). For CON-12 and the forward job, red evidence was recorded by moving the code aside (`implementation-notes.md`).
4. **Sandbox set-up for CON-12** (`sandbox-handoff.md`): approve the register entries, link the Azure subscription, protected-API validation, fill the label settings, set the cap.
5. **Traceability and Spectral:** decide whether the traceability check should pass with the 10 requirements above; install Spectral.

## 5. Differences from the plan

- No `graph-client.ts`; the calls are in `connectors/audit-labels/index.ts`.
- Built with 16 audit events, 9 labels and 1 plant (task text says 31 and 20) and no `Sites.Selected`; the full list is in `implementation-notes.md`.
- A mock-only `x-mock-token-kind` header separates application from delegated tokens.
- The metered call count is in memory and resets on restart.
- Two build files (`audit-labels` connector and forward job) were written before T089 was first run; `review/convergence-build-log.md` says so.

## 6. Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/review/convergence-feedback-3.md` | feedback 3 | not hashed |
| `specs/008-audit-labels-security-monitoring/review/convergence-build-log.md` | earlier run | not hashed |
| `governance/approvals/004-sign-in-with-entra/directory-review-GEN-004.yaml` | GEN-004 | not hashed |
| `governance/standards/graph-permission-register.yaml` | with the four OD-2 entries | not hashed |
