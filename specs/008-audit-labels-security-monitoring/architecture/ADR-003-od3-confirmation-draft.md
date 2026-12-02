# ADR-003 — OD-3 confirmation draft (for a person to check and sign)

**Closed 2026-12-03.** A person checked this draft against Microsoft's documentation, and the product owner adopted recommended decisions 1 to 6 in convergence feedback 1. ADR-003 now records them as accepted; this file is kept as the record of what was checked. The original status follows. **Needs input.** This is a draft, not a confirmation. OD-3 is met only when a person (connector engineer and security lead, both held by the product owner under WVR-001) checks each row against the linked page and records the result in ADR-003.

- Drafted: 2026-12-03, by the coordinator agent. The Microsoft Learn pages listed below were read by a subagent the same day. The coordinator did not reread the pages, so every row is **Inferred** until a person checks it.
- Scope: the five operations in ADR-003's decision table, plus the metering and `Sites.Selected` questions.

## Result in one line
Three of the five rows don't hold as written. The sensitivity label list is beta only. Labelling files can't use `Sites.Selected`; the documentation lists only tenant-wide file scopes. Applying a sensitivity label is a metered and protected API. These are security, cost and interface decisions, so the OD-2 register entries should wait for them.

## Row by row

| ADR-003 operation | ADR-003 says | Microsoft documentation says (Source: page below) | Verdict |
|---|---|---|---|
| Start and read an audit query | v1.0 `POST /security/auditLog/queries`, `GET …/{id}`, `GET …/{id}/records`. Permission `AuditLogsQuery.Read.All` | Paths are right and in v1.0. The least privileged application permission is a **per-workload** scope (`AuditLogsQuery-Entra.Read.All`, `-SharePoint.Read.All`, `-OneDrive.Read.All`, `-Exchange.Read.All`, `-Endpoint.Read.All`, `-CRM.Read.All`). `AuditLogsQuery.Read.All` is the broadest. The query is not metered, but it has tenant-level daily submission and concurrent-query limits. It is available in the global service only. The Get page lists `ThreatIntelligence.Read.All`, which looks like an error on that page. | **Path holds; permission needs a decision** |
| List retention labels | v1.0 `GET /security/labels/retentionLabels`. Permission `RecordsManagement.Read.All` | The path is right and in v1.0. **Application permission: "Not supported."** Delegated only: `RecordsManagement.Read.All` (least), `RecordsManagement.ReadWrite.All`. Not metered. (The page lives at the singular slug `security-labelsroot-list-retentionlabel`; the plural slug is a 404.) | **Permission type wrong: delegated only** |
| List sensitivity labels | v1.0 `GET /security/informationProtection/sensitivityLabels`. Permission `InformationProtectionPolicy.Read.All` | The path and permission are right, but the API is **beta only**. The page says use in production applications "is not supported". | **Version wrong** |
| Apply and read a sensitivity label | v1.0 `POST …/assignSensitivityLabel`, `POST …/extractSensitivityLabels`. Permission `Sites.Selected` (write on document sites) | Both are in v1.0 and the paths are right. **Assign:** least privileged application permission `Files.ReadWrite.All`, then `Sites.ReadWrite.All`; `Sites.Selected` is not listed. It is **metered** (USD 0.00185 per call; needs an Azure subscription linked to the app) and **protected** (Microsoft must validate the app beyond consent). It returns 202, `justificationText` is required to lower or remove a label, and some protected labels can't be set app-only. **Extract:** least privileged `Files.Read.All`; not metered. | **Permission wrong; metered** |
| Apply and read a retention label | v1.0 `PATCH …/retentionLabel`, `GET …/retentionLabel`. Permission `Sites.Selected` | Both are in v1.0 and the paths are right. Body `{"name": …}`. Least privileged application permission `Files.Read.All` for both. Higher permissions are `Files.ReadWrite.All` and `Sites.ReadWrite.All`. Changing a label that marks content as a **record** needs `Sites.FullControl.All`, which is **banned** in the register. Not metered. | **Permission wrong; record labels blocked** |

## `Sites.Selected` (ADR-003 option b)
The `Sites.Selected` overview describes per-site grants (read, write, owner, fullcontrol). It doesn't mention any label operation. The label operations' own permission tables list only `Files.*` and `Sites.*.All` scopes. **Inferred:** a `Sites.Selected` grant is not documented as enough for these calls. Only a sandbox test (run by a person) can settle it.

## Recommended decisions (PROPOSAL; adopted only when a person records them)

The product owner asked the coordinator on 2026-12-03 to recommend an answer to each decision. These are recommendations. They become decisions when the product owner records them in the F-008 convergence gate feedback.

| # | Decision | Recommendation | Why |
|---|---|---|---|
| 1 | Audit permission | Application `AuditLogsQuery-SharePoint.Read.All` and `AuditLogsQuery-Entra.Read.All`. Not `AuditLogsQuery.Read.All`. | FR-017 needs document reads, changes, exports and permission changes (the SharePoint workload) and administrator actions (Entra). No mailbox, Teams or endpoint audit is asked for. The Get page's `ThreatIntelligence.Read.All` is checked in sandbox by a person. |
| 2 | Sensitivity label list | Don't call the beta API. The hub holds the sensitivity label list as a **setting**, next to the label-to-level mapping that FR-018 already makes a setting. A person fills it from Purview. CON-12's "list labels" reads it in sandbox and live; the mock serves it in simulated mode. | Microsoft doesn't support beta in production. FR-018 already puts the mapping in settings, so the list belongs with it. |
| 3 | Labelling files | **Delegated, on behalf of the signed-in user** through the backend-for-frontend: `Files.ReadWrite.All` (delegated) to apply labels, `Files.Read.All` (delegated) to read them. No application file permission. CON-12 keeps application access for the audit read only. | Application `Files.ReadWrite.All` is tenant-wide, and `Sites.Selected` isn't documented for labels. Delegated access is limited to what the user may already see, which matches FR-019's rule that only people who may see the record see its labels. The document features that decide labels act for a user anyway. |
| 4 | Metering | Accept. Answer Q-3: assignSensitivityLabel costs USD 0.00185 per call, as usage charged to the client in sandbox and live; zero in simulated mode. Add a monthly call cap as a setting. Linking the Azure subscription and Microsoft's protected-API validation are sandbox set-up steps for a person. | Labelling is required (FR-019), and every route to it is metered. The cap keeps cost bounded. |
| 5 | Record labels | The hub **never** applies a retention label that declares a record. Such labels are left out of the hub's label list. | Changing them needs `Sites.FullControl.All`, which the register bans. Records management stays in Purview with records staff. |
| 6 | Retention label list | Settled by lookup: v1.0, delegated only. Treat the retention label list as decision 2 does: a setting filled by a person. | No application route exists. |

**What adopting these changes:**
- **ADR-003:** confirmed rows and a new permission table.
- **CR-F008-02:** the register entries become two application audit scopes and two delegated file scopes. No `RecordsManagement` or `InformationProtectionPolicy` entry, and no `Sites.Selected`.
- **spec FR-018 and FR-019:** wording for labels as settings, delegated labelling and no record labels. Re-approved at the code gate, as earlier spec changes were.
- **`integration-catalogue.yaml` SYS-010:** labelling acts for the user; audit stays `service`. This is human-owned, so a person edits it.
- **Cost model:** line 7 and Q-3.

Held tasks T086–T096 are re-planned by the build agent against the new design.

## Decisions this raises (a person decides; none is taken here)
1. **Audit permission:** use the per-workload scope(s) the forward job needs (for example `AuditLogsQuery-SharePoint.Read.All` and `AuditLogsQuery-OneDrive.Read.All` for document events) instead of `AuditLogsQuery.Read.All`. Which workloads FR-017 needs is a spec question.
2. **Sensitivity label list:** accept a beta API, find another source, or set the label list as configuration.
3. **Labelling files:** choose one of the following.
   - (a) Accept tenant-wide `Files.ReadWrite.All` for an application. This breaks ADR-003's least-permission choice and needs a security lead decision and client approval.
   - (b) Test `Sites.Selected` in sandbox before choosing.
   - (c) Use delegated permissions (the signed-in user applies the label).
   - (d) Drop or defer service-side labelling (FR-019), which is a scope change.
4. **Metering:** assignSensitivityLabel costs money per call and needs a billing link. Answers cost-model question Q-3; needs a cost decision.
5. **Record labels:** any retention label that declares a record needs `Sites.FullControl.All`, which the register bans. Decide whether the hub ever applies record labels.
6. **Retention label list:** settled by lookup on 2026-12-03 (v1.0, delegated only; see the table).

## Effect on OD-2
The four register entries in CR-F008-02 assume the ADR-003 permissions. At least two are now wrong: `AuditLogsQuery.Read.All` is broader than needed, and `Sites.Selected` isn't documented for labels. **PROPOSAL:** don't approve OD-2 until decisions 1 and 3 are made. Then revise CR-F008-02 and ADR-003 to match.

## Pages read (2026-12-03)
- https://learn.microsoft.com/en-us/graph/api/security-auditcoreroot-post-auditlogqueries
- https://learn.microsoft.com/en-us/graph/api/security-auditlogquery-get
- https://learn.microsoft.com/en-us/graph/api/security-auditlogquery-list-records
- https://learn.microsoft.com/en-us/graph/api/security-informationprotection-list-sensitivitylabels
- https://learn.microsoft.com/en-us/graph/api/driveitem-assignsensitivitylabel
- https://learn.microsoft.com/en-us/graph/api/driveitem-extractsensitivitylabels
- https://learn.microsoft.com/en-us/graph/api/driveitem-setretentionlabel
- https://learn.microsoft.com/en-us/graph/api/driveitem-getretentionlabel
- https://learn.microsoft.com/en-us/graph/metered-api-list
- https://learn.microsoft.com/en-us/graph/permissions-selected-overview
- https://learn.microsoft.com/en-us/graph/api/security-labelsroot-list-retentionlabel (the List retentionLabels page; the plural slug is a 404)
- https://learn.microsoft.com/en-us/graph/api/resources/security-retentionlabel

## Sources used
| Path | Version | Hash (first 12) |
|---|---|---|
| specs/008-audit-labels-security-monitoring/architecture/ADR-003-con12-graph-operations-and-permissions.md | proposed | see git |
| governance/standards/graph-permission-register.yaml | 2.7.0 | see git |
