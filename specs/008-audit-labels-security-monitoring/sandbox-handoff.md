# Sandbox handoff — CON-12 (audit and labels)

**Status: Needs input.** CON-12 (`connectors/audit-labels/`) and its mock (`mocks/sys-010-audit-labels`) are **not built in this run**. Tasks T086 to T096 are held on OD-2 (the four CON-12 entries are not in the Graph permission register) and OD-3 (the Graph facts in ADR-003 are not confirmed by a person). This note is the handoff for when they are built. Only CON-12 has a sandbox (connector-specifications.md, CON-12 section 8); CON-13 and CON-14 have none.

## What a person runs (Source: connector-specifications.md CON-12; NFR-004, NFR-INT-11, SIM-MCK-09, SIM-M365-06, US4-14)

1. **Before any code:** approve the four CON-12 register entries (CR-F008-02, OD-2): `AuditLogsQuery.Read.All`, `RecordsManagement.Read.All`, `InformationProtectionPolicy.Read.All`, `Sites.Selected`. Needs ADR-003, the security lead and client approval.
2. **Confirm each Graph fact left "Confirm" in ADR-003 and the research** against Microsoft's current documentation (OD-3), and record the date: the audit query, records and label paths and versions in CON-12 section 3, the permission names, the operation names the seed uses, and the metering of label application (cost-model Q-3).
3. **Set the sandbox address** (`auditLabelsAddress`) to the UST simulation tenant, mode `sandbox`, and record the tenant's processing location as Australia (the connector refuses to be enabled until it is).
4. **Run the CON-12 contract tests** (the same tests that run against the mock) against the simulation tenant, with the service identity (managed identity), not a person's sign-in.
5. **Check parity:** compare the sandbox results with the simulated results: audit events read, sensitivity and retention labels listed, labels applied and read back, error categories under throttling. Record every difference in `implementation-notes.md` or the G5 pack; a difference is a finding for the mock, not for the tenant.
6. Tick the CON-12 certification checklist (SPEC.md section 12) only for what was proved. Live is never enabled by this note.

## What the agent must not do

- Sign in to any tenant, the UST simulation tenant included. A person runs sandbox mode.
- Set a connector to `live`, or change a mode setting to `sandbox` and run it.
- Request a Graph scope that is not approved in the permission register.
- Use real data. Everything in the mock and the seed is synthetic.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/connector-specifications.md` | G3 draft | not computed |
| `specs/008-audit-labels-security-monitoring/change-requests.md` | G3 draft | not computed |
