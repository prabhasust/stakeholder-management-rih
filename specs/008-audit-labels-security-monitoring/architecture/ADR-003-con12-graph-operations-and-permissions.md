# ADR-003 — CON-12 Microsoft Graph operations and least application permissions

- **Status:** proposed. The permission rows need the security lead and the client's approval (register rule `application_permissions_need: "ADR + security lead + client approval"`), before any code that requests the permission (OD-2, decided: G4). Every path, version, permission and metering fact below stays marked **Confirm** until a person checks it against current Microsoft documentation. That check is a **condition before T086, not of G3 or G4** (tasks feedback 1) (OD-3, plan feedback 1, 2026-12-01). A change found goes into the contract before tasks start work on CON-12.
- **Requirements driving it:** FR-017 to FR-020, FR-025, FR-031; NFR-SEC-A06, NFR-SEC-A11; SIM-M365-01; catalogue SYS-010 `acts_as: service`
- **Context:** CON-12 reads audit events and applies and reads labels with no signed-in user (a background job and a service call), so it uses application permissions. The mock must copy the real addresses so the connector does not change between modes.
- **Options considered:** (a) Office 365 Management Activity API for audit — rejected for this plan because the catalogue and SIM 5.16 describe a Graph-style "return audit events" operation and Graph keeps one client for labels and audit; to be re-checked at OD-3. (b) Microsoft Graph audit log query API — chosen. For file access: `Files.ReadWrite.All` or `Sites.ReadWrite.All` (broad) against `Sites.Selected` (per-site grant) — `Sites.Selected` chosen.
- **Decision (Proposal):**

Every cell in the three "Confirm" columns is unconfirmed. None is treated as a fact.

| Operation | Graph v1.0 path — **Confirm** | Version (v1.0 or beta) — **Confirm** | Application permission — **Confirm** | Metered? — **Confirm** | Why |
|---|---|---|---|---|---|
| Start and read an audit query | `POST /security/auditLog/queries`; `GET /security/auditLog/queries/{id}`; `GET …/{id}/records` | Confirm | `AuditLogsQuery.Read.All` | Confirm | Read audit events (FR-017) |
| List retention labels | `GET /security/labels/retentionLabels` | Confirm | `RecordsManagement.Read.All` | Confirm | FR-018 |
| List sensitivity labels | `GET /security/informationProtection/sensitivityLabels` | Confirm | `InformationProtectionPolicy.Read.All` | Confirm | FR-018 |
| Apply and read a sensitivity label | `POST /drives/{d}/items/{i}/assignSensitivityLabel`; `POST …/extractSensitivityLabels` | Confirm | `Sites.Selected` with write granted on the document sites only | Confirm (cost question Q-3) | FR-019 |
| Apply and read a retention label | `PATCH /drives/{d}/items/{i}/retentionLabel`; `GET …/retentionLabel` | Confirm | `Sites.Selected` as above | Confirm | FR-019 |

- **Consequences:** Security: no mailbox or calendar scope; no banned scope; the per-site grant is a set-up step for a person. Cost: a metered Graph API needs a billing link (cost-model question Q-3). Data: only file identifiers and label identifiers go out (FR-019).
- **Reversal:** change the permission rows and the contract; the port does not change.
- **Sources:** graph-permission-register.yaml 2.7.0 (rules, no CON-12 entry); SIM v1.5 5.16, 5.18; research R-11, R-12. Microsoft documentation not consulted in this session. **Who confirms and where it is recorded:** the connector engineer and the security lead, in this table, before G4 is approved.
