# Sandbox handoff — CON-12 (audit and labels)

**Status: Ready for review.** CON-12 (`connectors/audit-labels/`) and its mock (`mocks/sys-010-audit-labels`) are built against the OD-3 design in convergence feedback 1 (2026-12-03). This note is for the person who runs sandbox mode. Only CON-12 has a sandbox (connector-specifications.md, CON-12 section 8); CON-13 and CON-14 have none.

## Already done by a person (2026-12-03)

- OD-2: the four CON-12 entries are approved in the Graph permission register: application `AuditLogsQuery-SharePoint.Read.All` and `AuditLogsQuery-Entra.Read.All`; delegated `Files.ReadWrite.All` and `Files.Read.All`.
- OD-3: each Graph path, version and permission in ADR-003 was checked against Microsoft's documentation, and decisions 1 to 6 were adopted (`architecture/ADR-003-od3-confirmation-draft.md`, `architecture/ADR-003-con12-graph-operations-and-permissions.md`).

## What a person runs (Source: connector-specifications.md CON-12; NFR-004, NFR-INT-11, SIM-MCK-09, SIM-M365-06, US4-14)

1. **Link the Azure subscription** that pays for the metered `assignSensitivityLabel` call (USD 0.00185 per call; cost-model line 7) and complete Microsoft's **protected API validation** for the app. Without both, the label application is refused by Microsoft, not by the hub.
2. **Fill the label settings from Purview:** the sensitivity label list and its one-to-one mapping to the three hub levels (FR-018), and the retention label list, which must hold **no label that declares a record** (decision 5). Set the monthly call cap (`monthlyLabelCallCap`) with the client.
3. **Check what the documentation left open:** the audit query's Get page lists `ThreatIntelligence.Read.All` as a permission, which looks like an error on that page. Run the audit query with only the two granted scopes and record whether it works. Check whether a protected label can be set by a delegated call, because some cannot be set app-only.
4. **Set the sandbox address** (`auditLabelsAddress`) to the UST simulation tenant, mode `sandbox`, and record the tenant's processing location as Australia (the connector refuses to be enabled until it is).
5. **Run the CON-12 contract tests** (the same tests that run against the mock) against the simulation tenant. The audit read uses the service identity (managed identity); the label operations use a **signed-in test user's delegated token** through the backend-for-frontend, not the service identity.
6. **Check parity:** compare the sandbox results with the simulated results: audit events read, labels listed from settings, labels applied and read back, error categories under throttling, and the metered call count against the cap. Record every difference in `implementation-notes.md` or the G5 pack; a difference is a finding for the mock, not for the tenant.
7. Tick the CON-12 certification checklist (SPEC.md section 12) only for what was proved. Live is never enabled by this note.

## What the agent must not do

- Sign in to any tenant, the UST simulation tenant included. A person runs sandbox mode.
- Set a connector to `live`, or change a mode setting to `sandbox` and run it.
- Request a Graph scope that is not approved in the permission register.
- Apply a retention label that declares a record, or call the beta sensitivity label list.
- Use real data. Everything in the mock and the seed is synthetic.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/connector-specifications.md` | G3 draft, amended at convergence feedback 1 | not computed |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-003-con12-graph-operations-and-permissions.md` | accepted 2026-12-03 | not computed |
| `specs/008-audit-labels-security-monitoring/change-requests.md` | amended at convergence feedback 1 | not computed |
