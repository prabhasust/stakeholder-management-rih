Ready for review

# G6 pack — F-008 Audit, Labels, Security Monitoring and Privileged Access — prepared by agent for human review

Stage: converge, after convergence feedback 4 (2026-12-03). **Outcome: done for the tasks; the traceability check still reports 9 requirements with no citing test (section 4, item 3). 124 of 124 tasks ticked.** Prepared by the agent; it approves nothing.

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/008-audit-labels-security-monitoring/tasks.md` (ticks only; T104 to T107 and T124 ticked this round) | `bb7b4e407162` |
| `specs/008-audit-labels-security-monitoring/spec.md` (FR-018, FR-019, FR-036, SC-007, D-PLT, D-OD3-1 to 7; `support_admin`) | `11d96dce33bf` |
| `specs/008-audit-labels-security-monitoring/data-model.md` (`support_admin`; T123) | `4e9bc9ca9187` |
| `specs/008-audit-labels-security-monitoring/change-requests.md` (CR-F008-03 decision line) | `51370cf320d7` |
| `specs/008-audit-labels-security-monitoring/cost-model.md` | `b9d17fc5d749` |
| `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` | `9805910b42b6` |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (F-005's file; four tables added under CR-F008-03; its G3 is not reopened) | `761e070c5af2` |
| `specs/008-audit-labels-security-monitoring/implementation-notes.md` | `a2dc48d99fca` |

G3 and G4 read STALE for plan documents and `tasks.md` that the feedback told the agent to change, and for the F-005 contract file; a person re-approves them with this gate (AGENTS.md "Stale approvals"; `prompts/apply-feedback.md`; feedback 4 point 1). See `review/impact.md`.

## 2. Summary of this round (feedback 4)

1. **CR-F008-03 applied.** The four tables (`srih_elevationrequest`, `srih_elevationstep`, `srih_securityeventoutbox`, `srih_readcursor`) are in the CON-08 contract (four entity sets), the canonical model (`SECURITY_TABLE_NAMES`; `TABLE_NAMES` stays 25), the connector mapping and the records mock. Mock rule **RS-14** (`mocks/record-store/table-privileges.ts`): the audit tables take create and read only, the outbox changes its four delivery columns, the cursor table `cursor` and `updatedAt`, no delete anywhere; 403 otherwise. The rows are hub-wide and restricted. **Observed** in `tests/integration/dataverse-adapters.test.ts`.
2. **T104 to T107 and T124 built, test first.** T104 was written and run red first ("Cannot find module ... dataverse-elevation-store", import level). The three adapters (`services/background/src/adapters/dataverse-*.ts`) made its 12 tests pass. The held rows in `nfr-evidence.md` and `threat-model-results.md` are filled; they say the mock's RS-14 is a copy of the role, not proof (NFR-INT-11).
3. **Role identifiers.** `ust_support_admin` is now `support_admin` everywhere (routes, staff accounts, pack, SIEM rule, tests, documents); the generated pack was rebuilt (`npm run generate`, pack 2.3.0). `compliance_reviewer` already matched F-006.
4. **Traceability.** SYN-CHK-18 is now cited by `f008-pack.test.ts` (TS-PACK-05), which covers it for F-008's three backends. The other nine are evidenced in `implementation-notes.md`, "Convergence feedback 4", point 4; no citation was added to a test that does not cover the ID.
5. **No commit** (apply-feedback prompt). The coordinator commits the working tree.

## 3. Checks (all run in this session, **Observed**)

| Check | Result |
|---|---|
| build (`npm run build`) | pass ("foundation: all placeholders build-accepted") |
| type check (`npm run type-check`) | pass |
| lint (`npm run lint`) | pass |
| test (`npm test`) | pass: 359 files, 2821 passed, 2 skipped (the sandbox checks, run by a person), 0 failed |
| scan | not run as a separate command; the foundation scan runs inside `npm test` and passes. No secret scanner is installed here |
| residency (`check_residency.py`) | pass: 0 region problems, 12 unrecorded locations (existing) |
| graph scopes (`check_graph_scopes.py`) | pass: 0 problems |
| `check_traceability.py --feature 008 --stage implement` | **FAILED**: no requirement without a task, no task without a trace ID, none unknown. 9 requirements have no citing test: FS-ACC-07, FS-ACC-08, FS-DOC-04, NFR-DAT-04, NFR-INT-01, NFR-INT-02, NFR-RF-05, NFR-SEC-L04, NFR-SEC-S08 |
| contract lint (Spectral) | **not run: Spectral is not installed** (`which spectral`: not found; T003 person action) |

Mode: simulated. Nothing is live, nothing is deployed.

## 4. Needs a person

1. **Re-approve at the code gate:** the plan documents and `tasks.md` ticks above, and F-005's contract file changed under CR-F008-03. Reviewer note: its version is still 1.0.0 (additive change; F-005's tests fix that number); say if you want 1.1.0.
2. **Commits.** The working tree holds all changes of feedback 4 (and earlier rounds). Commit one task at a time as `T### [FR-###] short summary`, or tell the agent to.
3. **Traceability:** decide whether the check should pass with 9 uncited requirements. Eight are out of scope with a named carrier (`handoff.md` (b): F-007, F-024, F-006, the records-retention feature, client environment, client platform, open item OI-4). NFR-INT-02 is an approval record held at release (G7), not behaviour a test can observe.
4. **Role name `hub_admin`:** F-006 names it `hub_administrator`; this feature still uses `hub_admin` (the `AdminRole` value, the staff persona). The feedback named only two identifiers. Decide whether it follows.
5. **Adapter wiring and keys (`handoff.md`):** CON-08 acts as a signed-in identity, so how production supplies the adapters' `callContext` is open; the real tables need an alternate key on `requestId`, `stepId`, `eventKey` and `feed` because the adapters look before they write; apply `infra/dataverse/proposed/srih-security-tables.md`; run UAT-014 against the real role.
6. **Test-first (P10) record:** T104 red evidence is import level only (the mock and contract changes came first). CON-12 and the forward job have the same kind (`implementation-notes.md`).
7. **Sandbox set-up for CON-12** (`sandbox-handoff.md`): approve the register entries, link the Azure subscription, protected-API validation, fill the label settings, set the cap. Install Spectral.
8. **Leftover:** none; the scratch helper I made was deleted.

## 5. Differences from the plan

- No `graph-client.ts`; the calls are in `connectors/audit-labels/index.ts`.
- Built with 16 audit events, 9 labels and 1 plant (task text says 31 and 20) and no `Sites.Selected`; the full list is in `implementation-notes.md`.
- A mock-only `x-mock-token-kind` header separates application from delegated tokens.
- The metered call count is in memory and resets on restart.
- Two build files (`audit-labels` connector and forward job) were written before T089 was first run; `review/convergence-build-log.md` says so.
- Adapters sit in `services/background/src/adapters/` (task T105 PROPOSAL); lists are held as JSON text; the store's own row id is separate from the hub's keys.

## 6. Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/review/convergence-feedback-4.md` | feedback 4 | not hashed |
| `specs/008-audit-labels-security-monitoring/review/convergence-build-log.md` | earlier run | not hashed |
| `specs/008-audit-labels-security-monitoring/data-model.md` section 2 | G3, with the `support_admin` edit | see section 1 |
| `governance/approvals/004-sign-in-with-entra/directory-review-GEN-004.yaml` | GEN-004 | not hashed |
| `governance/standards/graph-permission-register.yaml` | with the four OD-2 entries | not hashed |
