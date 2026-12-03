# F-008 release notes (draft)

**Status: Needs input.** Draft for a person to finish at release. Simulated mode only; no connector is live and nothing is deployed.

## Added

- **CON-13 security monitoring connector** and **SYS-011 mock** (`connectors/security-monitoring`, `mocks/sys-011-security-monitoring`), each with a `SPEC.md`. Alert rules in the mock: mass export, repeated denials, privilege elevation, admin restricted read, AI permission test failure, flow failure.
- **CON-14 privileged access connector** and **SYS-012 mock** (`connectors/privileged-access`, `mocks/sys-012-privileged-access`), each with a `SPEC.md`. The mock has three fault modes of its own: `approval_never_arrives`, `removal_fails`, `approval_check_off`.
- **Elevation domain** (`packages/security-domain`): submission rules, the hub's own approval check on the hub's clock, an outcome worked out from appended steps, the active-elevation check (`hasActiveElevation`), early end, the access report with retention, reconcile, and the read of refused approval attempts. Audit records are append-only.
- **Security event builder and outbox**, and two jobs: `reconcile-elevations` and `dispatch-security-events`, each logging one payload-free line per run.
- **BFF routes** (`services/bff/src/api/elevation-routes.ts`): submit, read, end, access report; change and delete refused (405) and logged. They run only in tests until F-004's authenticator is merged.
- **CON-12 audit and labels connector** and **SYS-010 mock** (`connectors/audit-labels`, `mocks/sys-010-audit-labels`), each with a `SPEC.md`. Audit events are read with two application scopes (`AuditLogsQuery-SharePoint.Read.All`, `AuditLogsQuery-Entra.Read.All`; no `Sites.Selected`) and forwarded once to the monitoring tool. Labels are applied and read as the signed-in user (delegated). The hub applies no record label. Label applies are metered (USD 0.00185 a call in sandbox and live; nothing in simulation) with a monthly cap.
- **Registration of the three mocks** in `npm run start:local`; the measured start is 0.1 s against the five-minute limit.
- **Synthetic pack 2.3.0** (staff accounts, 16 audit events, 9 document labels, 1 access plant, event and elevation inputs, fault fixtures) built by `npm run generate`; SYS-010 is routed by rule R11. The identity seed is GEN-004.
- Tests: unit, contract, integration and security, including the shared conformance tests for both connectors.

## Settings

`maxElevationMinutes`, `supportRoles` (with scopes and levels), `approverGroupId`, `supportGroupId`, `elevationRetentionYears` (default 7), `exportAlertThresholdRows` (default 500), `sensitivityLabels` (id, name, level; the mapping is worked out from this list), `retentionLabels` (id, display name), `monthlyLabelCallCap` (default 1000), `reconcileIntervalSeconds`, the three backend addresses and `modes`. A missing limit or list fails closed. See the run book.

## Proposed items still awaiting a person

- **P-16:** the read of refused approval attempts (`GET /pam/approval-attempts`) is not in SIM 5.3; CR-F008-04 decides it.
- **`refusal` key (CR-F008-05):** the event detail key is `refusal`, not `reason`; F-009 and F-043 must be told.
- **P-10:** the client must confirm its tool reports the approver's groups.
- Hub role identifiers in the routes are `support_admin` and `compliance_reviewer`, as F-006's approved spec names them (convergence feedback 4).

## Not included

- **CON-12 sandbox run**: a person runs it after approving the register entries (`sandbox-handoff.md`).
- **Dataverse adapters** (T104 to T107, T124) are built over CON-08 in simulated mode (`services/background/src/adapters/dataverse-*.ts`), with the four `srih_*` tables added to CON-08's contract, canonical model and records mock (CR-F008-03, approved). The tables themselves are created by a person from `infra/dataverse/proposed/srih-security-tables.md`; nothing is deployed. The in-memory adapters stay for tests.
- The page that shows the access report (F-034), and the F-009 group change.
