# F-008 release notes (draft)

**Status: Needs input.** Draft for a person to finish at release. Simulated mode only; no connector is live and nothing is deployed.

## Added

- **CON-13 security monitoring connector** and **SYS-011 mock** (`connectors/security-monitoring`, `mocks/sys-011-security-monitoring`), each with a `SPEC.md`. Alert rules in the mock: mass export, repeated denials, privilege elevation, admin restricted read, AI permission test failure, flow failure.
- **CON-14 privileged access connector** and **SYS-012 mock** (`connectors/privileged-access`, `mocks/sys-012-privileged-access`), each with a `SPEC.md`. The mock has three fault modes of its own: `approval_never_arrives`, `removal_fails`, `approval_check_off`.
- **Elevation domain** (`packages/security-domain`): submission rules, the hub's own approval check on the hub's clock, an outcome worked out from appended steps, the active-elevation check (`hasActiveElevation`), early end, the access report with retention, reconcile, and the read of refused approval attempts. Audit records are append-only.
- **Security event builder and outbox**, and two jobs: `reconcile-elevations` and `dispatch-security-events`, each logging one payload-free line per run.
- **BFF routes** (`services/bff/src/api/elevation-routes.ts`): submit, read, end, access report; change and delete refused (405) and logged. They run only in tests until F-004's authenticator is merged.
- **Synthetic pack additions** (staff accounts, audit items, label items, event and elevation inputs, fault fixtures) built by `npm run generate`.
- Tests: unit, contract, integration and security, including the shared conformance tests for both connectors.

## Settings

`maxElevationMinutes`, `supportRoles` (with scopes and levels), `approverGroupId`, `supportGroupId`, `elevationRetentionYears` (default 7), `exportAlertThresholdRows` (default 500), `sensitivityLabelMapping`, `retentionLabels`, `reconcileIntervalSeconds`, the three backend addresses and `modes`. A missing limit or list fails closed. See the run book.

## Proposed items still awaiting a person

- **P-16:** the read of refused approval attempts (`GET /pam/approval-attempts`) is not in SIM 5.3; CR-F008-04 decides it.
- **`refusal` key (CR-F008-05):** the event detail key is `refusal`, not `reason`; F-009 and F-043 must be told.
- **P-10:** the client must confirm its tool reports the approver's groups.
- Hub role names `ust_support_admin` and `compliance_reviewer` in the routes are placeholders until F-006 supplies the roles.

## Not included

- **CON-12 audit and labels connector and its mock** (held on OD-2, OD-3); a sandbox handoff note is in `sandbox-handoff.md`.
- **Dataverse adapters** (held on F-005); the tables are proposed in `infra/dataverse/proposed/srih-security-tables.md`. The in-memory adapters are test-only.
- **Registration of the mocks in `npm run start:local`** (T099).
- The page that shows the access report (F-034), and the F-009 group change.
