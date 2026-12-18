# Connector impact (D11) — F-031 Data quality, stewardship and weekly digest

> **Not built in this build (DEC-F031-01 open), 2026-12-15.** There is **no third service use of CON-08**: no
> `readNoUserSettings`, no `readDigestChoices`, no RS-45, no no-user identity, and the job does not read CON-01.

**Ready for review.** F-031 adds **no connector and no backend**. It changes two existing connectors and their mocks
together (P18), and uses a third unchanged. Live mode stays refused; nothing is set live.

| Connector (catalogue) | Mock | Change | Mode tested | Sandbox (a person) |
|---|---|---|---|---|
| CON-08 records / SYS-006 Dataverse | records mock | Fields and table (CR-F031-02); RS-18 widened by `personStatus` (CR-F031-04 A); **new** `readNoUserSettings`, `readDigestChoices` with `NoUserSettingsCallContext` and mock rule RS-45 (CR-F031-01 option B; refused outside simulated mode until OI-F031-02 is closed, then sandbox) | simulated | the real solution's columns and table; the no-user identity's role; RS-18's column; `modifiedOn` behaviour (OI-F031-05) |
| CON-01 identity / SYS-001 Entra ID | identity mock | none: the job reuses F-009's group-member read (`Directory.Read.All`, application, approved; no new scope, OI-08) | simulated | as F-009 |
| CON-09 flows / SYS-007 | flows mock | none (the job is not a flow) | — | — |
| CON-02 mail, CON-04 Teams | — | none: sending is F-032's (OI-02) | — | — |
| CON-13 security monitoring | — | none: change events follow F-008's existing path | — | — |

**Error taxonomy**: the shared categories (CF-08) unchanged. **Field mapping**: `data-model.md` §1. **Parity tests**:
TS-02, TS-41 (mock), sandbox runs by a person. **Permission register**: no new Graph scope; the `Directory.Read.All` row's
`used_by`/`reason` should name the notice job (human-owned; OI-08).

## Sources used

As `plan.md` "Sources used".
