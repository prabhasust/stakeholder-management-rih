# Change requests drafted at plan (F14) — F-008

**Status:** Needs input. Drafted by the agent session for F-008 plan, 2026-12-01. Each change is to a human-owned file or the baseline; a person decides and makes the edit. Nothing here is applied.

## CR-F008-01 — SIM 10.2 settings that differ between simulation and client

- **Raised by:** agent session (F-008 plan), 2026-12-01; from spec proposal P-08.
- **What changes:** Integration Simulation Specification v1.5, section 10.2, which ends "Nothing else differs". Add seven rows: maximum elevation duration (A-02); support role list (D-Q6); approver group (D-Q7); elevation-record retention period (D-Q10, default 7 years); export alert threshold (NFR-SEC-D05, default 500); sensitivity label mapping (FR-018); retention labels (A-03). Simulation values are placeholders (research R-15).
- **Why:** FR-002, FR-003, FR-004, FR-008, FR-013, FR-018 make these settings; the baseline says no other setting differs.
- **Impact:** scope none; design none (settings already planned); tests none; cost none; schedule: needed before G7.
- **Gates to re-approve:** G0 for the baseline change; no feature gate if the wording matches.
- **Decision:** product owner — ______

## CR-F008-02 — Graph permission register entries for CON-12

- **Raised by:** agent session (F-008 plan), 2026-12-01.
- **What changes (corrected at convergence feedback 1, 2026-12-03, after OD-3):** `governance/standards/graph-permission-register.yaml`: four entries for CON-12, now **approved** (OD-2 done). Two **application** entries for the audit read: `AuditLogsQuery-SharePoint.Read.All` and `AuditLogsQuery-Entra.Read.All` (data class `security`). Two **delegated** entries for labels, used on behalf of the signed-in user through the backend-for-frontend: `Files.ReadWrite.All` (apply) and `Files.Read.All` (read) (data class `general`). No `AuditLogsQuery.Read.All`, no `RecordsManagement.Read.All`, no `InformationProtectionPolicy.Read.All`, no `Sites.Selected`, and no application file permission. Reasons and requirement IDs as in ADR-003 (accepted). *First draft, replaced: four `application` entries, `AuditLogsQuery.Read.All`, `RecordsManagement.Read.All`, `InformationProtectionPolicy.Read.All`, `Sites.Selected`. Three of those were wrong against Microsoft's documentation: the per-workload audit scopes are narrower; the retention label list has no application permission; the sensitivity label list is beta only; `Sites.Selected` is not documented for label operations.*
- **Why:** FR-017 to FR-019, FR-025; rule `application_permissions_need: "ADR + security lead + client approval"`; GTE-SEC-02 blocks any unregistered scope in code.
- **When (decided 2026-12-01, OD-2):** approved before any code that requests the permission, before T086 (changed at tasks feedback 1; no longer a condition of G4). Mock and contract work proceed before then. Each permission name and path in ADR-003 stays marked Confirm until a person confirms it against Microsoft's documentation (OD-3, a condition before T086).
- **Impact:** CON-12 code names only these four scopes (`check_graph_scopes.py` at G5). Cost: confirmed metered API, USD 0.00185 per apply call, cap as a setting (cost-model line 7, Q-3 answered). Catalogue SYS-010 already reads "service (audit read); user, on behalf of (labels)".
- **Gates to re-approve:** none for this plan; G5 checks `check_graph_scopes.py`. The spec (FR-018, FR-019) and ADR-003 changed with it and are re-approved at the code gate.
- **Decision:** approved by the product owner (security lead under WVR-001), 2026-12-03, as decisions 1 to 6 of `review/convergence-feedback-1.md`. Client approval before live is still open.

## CR-F008-03 — Dataverse schema: four `security` tables

- **Raised by:** agent session (F-008 plan), 2026-12-01.
- **What changes:** the Dataverse data model (F-005's area): tables `srih_elevationrequest`, `srih_elevationstep`, `srih_securityeventoutbox`, `srih_readcursor` as in `data-model.md` §2. `srih_readcursor` holds feed (key), cursor, updatedAt; the hub service may create, read and update `cursor` and `updatedAt` only; no delete. **Definitions:** `srih_elevationrequest` holds requestId, requesterId, role, scopesOpened, levelsOpened, reason, requestedMinutes, submittedAt, all written once, and no outcome column. `srih_elevationstep` holds stepId, requestId, step, at, actorId, detailCode, toolRequestId, toolDecidedAt; every later happening is a new row; the outcome is derived. `srih_securityeventoutbox` holds eventKey, event, status, attempts, nextAttemptAt, lastErrorCategory. **Security role:** the hub service has create and read on the two audit tables, and create, read and update of `status`, `attempts`, `nextAttemptAt`, `lastErrorCategory` only on the outbox; compliance reviewers read; no role has update or delete on an audit table, and no role deletes from the outbox.
- **Why:** ADR-001; AGENTS.md rule "schema changes need an ADR and a G3 change request".
- **Impact:** F-005 data model and its CON-08 mock gain four tables; LIC-003 capacity. OD-1 decided 2026-12-01: F-008 depends on F-005, and the Dataverse adapter tasks start after F-005 is merged.
- **Gates to re-approve:** F-005's G3 if F-005 carries the tables. **Decided (convergence feedback 4): F-005 is closed and its G3 is not reopened.** F-008 carries the tables; the change is recorded in F-008's plan and re-approved at the code gate (G5) with the rest of F-008.
- **Decision:** Approved, 2026-12-03, by the product owner, who is also the architect and the security lead under WVR-001 (convergence feedback 4, point 1). F-008 carries the four Dataverse tables as `data-model.md` section 2 defines them. They are added to the records mock (CON-08, `mocks/record-store`) and to its contract the same way F-005 defines its tables, with the same access rules: the hub service may create, read and update as this CR says, and nothing is deleted.
- **What was changed to apply it (Observed in the files):** `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (four schemas `ElevationRequest`, `ElevationStep`, `SecurityEventOutbox`, `ReadCursor`; four entity sets; contract version left at 1.0.0 because the change is additive and F-005's tests fix that number: a reviewer note for the code gate); `packages/canonical-model` (four types, four schema files, scope rule `security`, `SECURITY_TABLE_NAMES`, with `TABLE_NAMES` left at the 25 tables of FS section 5.2); `connectors/record-store/mapping.ts` (knows all 29 tables); `mocks/record-store` (scope rule `security` = hub-wide and restricted, and rule RS-14, `table-privileges.ts`, which answers 403 to any change the privilege does not allow and to every delete). F-005 tests changed because of this: `record-store-mapping.test.ts` (the contract now lists 29 entity sets), `records-mock-rules.test.ts` (RS-01 to RS-14).

## CR-F008-04 — Baseline change: CON-14 lists refused approval attempts (SIM 5.3)

- **Raised by:** agent session (F-008 plan feedback 1), 2026-12-01; from decision CHK005 option 1 (product owner, who also holds the security lead role under WVR-001).
- **What changes:** Integration Simulation Specification v1.5, section 5.3 (privileged access mock) and the CON-14 line of section 3.2. Add one read operation: list the tool's refused approval attempts after an opaque cursor that the tool issues (`GET /pam/approval-attempts?cursor=`; the response carries the next `cursor`, and the hub stores and passes back the last one, with no clock compared; decision D-CUR, plan feedback 2), each with an attempt identifier, the request, the approver, the time and the refusal reason. The same cursor rule applies to `GET /pam/requests?cursor=` (P-F008-04). The hub sends each as an `access.denied` event for the approver to the monitoring tool (CON-13); no field is added to the SIM 5.2 format.
- **Why:** FR-003 and US1-5 say each refused attempt is logged and visible. The hub reads outcomes only (D-Q11), so a self-approval attempt the tool refuses would never reach the client's security team. It is not in SIM 5.3.
- **Status of the requirement:** **Proposed** (P-16) until a person changes the baseline. The mock operation (`privileged-access-mock.openapi.yaml`, `listRefusedApprovalAttempts`), the connector operation and the tests TS-PAM-05 and TS-ATT-01 to 02 are designed now and marked Proposed. Live use needs the client to confirm its tool offers the operation (SIM Q6).
- **Impact:** scope: one operation; design: ADR-004 step (3), architecture S-7; tests: TS-ATT-01, 02, TS-PAM-05; cost none; schedule: before live.
- **Gates to re-approve:** G0 for the baseline change.
- **Decision:** product owner — ______

## CR-F008-05 — Event detail key `reason` becomes `refusal` for F-009 and F-043

- **Raised by:** agent session (F-008 tasks feedback 1), 2026-12-01; from the G3 approval note.
- **What changes:** the detail key that carries a refusal code on an `access.denied` event is `refusal=<code>`, not `reason=<code>` (FR-010, `data-model.md` §detail grammar). Reason text never leaves the hub, so `reason` is not a key. F-009 (audit events) and F-043 (access doors and refusals) name the key in their own specifications; both change to `refusal`.
- **Why:** the F-008 event builder refuses a detail carrying `reason=` (T041, T048); a producer that still writes it has its events refused.
- **Impact:** scope none; design: key name in two other features; tests: their event-detail tests; cost none.
- **Owner:** product owner. **Due:** the next replanning.
- **Decision:** product owner — ______

## Items for a person that are not change requests (open items, F-008)

| Item | Owner | By |
|---|---|---|
| `features.yml`: add F-005 (OD-1), F-004 (routes cannot be mounted without its authenticator) and F-003 (CHK027) to F-008's `depends_on`; add briefs for the producers of the nine other event types, F-004, F-006, F-012 and F-019 (CHK026) | Product owner | Next replanning |
| Glossary: add the nine terms (support administrator, elevation, security event, alert, audit event, sensitivity label, retention label, client approver, approver group); `governance/harness/glossary.yaml` is human-owned (CHK031) | Glossary owners | Before G5 |
| Spectral: install the contract checker and add an override in `.spectral.yaml` for copied vendor interfaces (the Graph copy uses Graph error bodies; SIM-M365-01 outranks `srih-errors-use-problem-details`) (OD-4) | Architect | Before the first task that runs the contract check |
| Merge the base branch into `sdd/F-008` so the catalogue lists `general` for SYS-010 (OD-5); stays a stop condition for implement | Tech lead | Before implement |
| Add the import rule that keeps `packages/security-domain` free of connector, mock, service and HTTP imports to `.dependency-cruiser.cjs` on the base branch; this branch takes the base branch before implement, then T002 passes (ADR-005) | Architect | Before implement |
| ~~Approve the four CON-12 register entries (CR-F008-02) and confirm each Graph fact in ADR-003 against the vendor documentation (OD-2, OD-3); T086 to T096 stay held until both are done~~ **Done 2026-12-03:** OD-2 (corrected entries approved in the register) and OD-3 (facts checked by a person; decisions 1 to 6 adopted) | Security lead and connector engineer | Done |
| **Done (convergence feedback 3).** The review of the new identity seed generation is recorded as `governance/approvals/004-sign-in-with-entra/directory-review-GEN-004.yaml` (human-owned; the seed id stays GEN-004 and the pack is 2.3.0 after the merge with F-005). Earlier text that says GEN-003 or 2.2.0 is the record of that run | Product owner (named reviewer of the directory seed under WVR-001) | Done; the all-mocks start test passes |
