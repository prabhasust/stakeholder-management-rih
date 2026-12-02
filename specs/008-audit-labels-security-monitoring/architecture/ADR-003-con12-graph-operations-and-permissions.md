# ADR-003 — CON-12 Microsoft Graph operations and permissions

- **Status:** **Accepted, with the Graph facts confirmed (OD-3 done, 2026-12-03).** A person checked each row against Microsoft's documentation (`ADR-003-od3-confirmation-draft.md` lists the pages read), and the product owner (who also holds the security lead, connector engineer and cost owner roles under WVR-001) adopted decisions 1 to 6 on 2026-12-03 in convergence feedback 1. The register entries are approved (OD-2, CR-F008-02, corrected). Client approval is still needed before live (register rule `application_permissions_need`). This ADR replaces the first proposal, which said "application permissions only, `Sites.Selected` for files"; that proposal was wrong in three rows (see "What changed").
- **Requirements driving it:** FR-017 to FR-020, FR-025, FR-031; NFR-SEC-A06, NFR-SEC-A11; SIM-M365-01; catalogue SYS-010 `acts_as: service (audit read); user, on behalf of (labels)`
- **Context:** CON-12 does two different jobs. The **audit read** runs in a background job with no signed-in user, so it uses application permissions. The **label operations** act for the person who is working on the document, so they are delegated, on behalf of the signed-in user, through the backend-for-frontend. The mock copies the real addresses so the connector does not change between modes.
- **Options considered:** (a) Office 365 Management Activity API for audit — rejected: the catalogue and SIM 5.16 describe a Graph-style "return audit events" operation, and Graph keeps one client for labels and audit. (b) Microsoft Graph audit log query API — chosen. For labels on files: application `Files.ReadWrite.All` (tenant-wide), application `Sites.Selected` (not documented for label operations), or delegated `Files.ReadWrite.All` and `Files.Read.All` — delegated chosen (decision 3).

## Decision

| Operation | Graph path (version) | Permission | Metered? | How CON-12 uses it |
|---|---|---|---|---|
| Start and read an audit query | `POST /security/auditLog/queries`, `GET /security/auditLog/queries/{id}`, `GET …/{id}/records` (v1.0) | **Application** `AuditLogsQuery-SharePoint.Read.All` and `AuditLogsQuery-Entra.Read.All`. Not `AuditLogsQuery.Read.All` (the broadest, covers every workload). | No. Tenant-level daily submission and concurrent-query limits apply. | The forward job (FR-017). SharePoint covers document reads, changes, exports and permission changes; Entra covers administrator actions. No mailbox, Teams or endpoint audit is asked for. |
| List sensitivity labels | **Not called.** The only Graph route is beta, which Microsoft does not support in production. | None | n/a | A **setting** next to the FR-018 label-to-level mapping, filled by a person from Purview. CON-12 "list labels" returns it in every mode; the mock serves the same list in simulated mode. |
| List retention labels | **Not called.** `GET /security/labels/retentionLabels` (v1.0) has no application permission. | None | n/a | A **setting**, as above. A retention label that declares a record is left off the list. |
| Apply a sensitivity label | `POST /drives/{driveId}/items/{itemId}/assignSensitivityLabel` (v1.0) | **Delegated** `Files.ReadWrite.All`, on behalf of the signed-in user | **Yes**: USD 0.00185 per call; needs an Azure subscription linked to the app; Microsoft validates the app (protected API) | Returns 202. `justificationText` is required to lower or remove a label. A monthly call cap is a setting; a call over the cap is refused before it is made. |
| Read a document's sensitivity label | `POST …/extractSensitivityLabels` (v1.0) | **Delegated** `Files.Read.All` | No | Reads what the signed-in user may already see (FR-019, D-LBL). |
| Apply a retention label | `PATCH …/retentionLabel` (v1.0), body `{"name": …}` | **Delegated** `Files.ReadWrite.All` | No | Only a label on the retention list. The hub never applies a label that declares a record (decision 5): such a label needs `Sites.FullControl.All`, which the register bans. |
| Read a retention label | `GET …/retentionLabel` (v1.0) | **Delegated** `Files.Read.All` | No | As above. |

## The six decisions (product owner, 2026-12-03)

1. **Audit permission.** Application `AuditLogsQuery-SharePoint.Read.All` and `AuditLogsQuery-Entra.Read.All` only. The Get page of the audit query lists `ThreatIntelligence.Read.All`, which looks like an error on that page; a person checks it in the sandbox run.
2. **Sensitivity label list.** A setting, not the beta API.
3. **Labelling files.** Delegated, on behalf of the signed-in user, through the backend-for-frontend. No application file permission. CON-12 keeps application access for the audit read only. Reason: application `Files.ReadWrite.All` is tenant-wide and `Sites.Selected` is not documented for these calls; delegated access is limited to what the user may already see, which is FR-019's rule.
4. **Metering (answers cost-model Q-3).** Accepted: USD 0.00185 per `assignSensitivityLabel` call, as usage charged to the client in sandbox and live, zero in simulated mode, with a monthly call cap as a setting. Linking the Azure subscription and Microsoft's protected-API validation are sandbox set-up steps for a person.
5. **Record labels.** The hub never applies a retention label that declares a record.
6. **Retention label list.** A setting, as decision 2.

## What changed from the first proposal

| Row | First proposal | Now |
|---|---|---|
| Audit | Application `AuditLogsQuery.Read.All` | Two per-workload application scopes (decision 1) |
| Sensitivity label list | v1.0 `GET …/sensitivityLabels`, `InformationProtectionPolicy.Read.All` | Not called; a setting (decision 2). The path is beta only |
| Retention label list | `RecordsManagement.Read.All` as an application permission | Not called; a setting (decision 6). Delegated only on Microsoft's side |
| Labelling files | Application `Sites.Selected` | Delegated `Files.ReadWrite.All` and `Files.Read.All` (decision 3) |
| Cost | "Confirm" | Metered at USD 0.00185 per apply call (decision 4) |

- **Consequences:** Security: no mailbox or calendar scope, no banned scope, no `Sites.Selected` and no application file permission. The audit scopes are the narrowest that cover FR-017. Label calls can never reach a document the signed-in user cannot already see. Cost: a metered API with a monthly cap (cost-model line 7). Data: only file identifiers and label identifiers go out (FR-019). Operations: the label lists are settings a person keeps in step with Purview.
- **Not decided here:** which label a document gets and when (the document features F-007 and F-024); how many calls the cap allows (a setting a person sets).
- **Reversal:** change the permission rows and the contract; the port does not change.
- **Sources:** `governance/standards/graph-permission-register.yaml` (the four entries approved 2026-12-03); `ADR-003-od3-confirmation-draft.md` and the Microsoft Learn pages it lists, read 2026-12-03 and checked by a person; SIM v1.5 5.16, 5.18; research R-11, R-12; convergence feedback 1.
