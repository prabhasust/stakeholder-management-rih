# Mock specification delta — identity mock 1.0.0 → 1.1.0 (D15), F-009

**Base**: `specs/004-sign-in-with-entra/mock-specification-identity.md` (`67eda0b535e1`). Contract:
`contracts/identity-mock-directory-changes.openapi.yaml`. The F-004 file is not edited; a task copies these rows after G3.

| Section | Change |
|---|---|
| Version | 1.1.0; `copiedOn` updated when a person checks the Graph `members` and `users/{id}` `$select` behaviour against Microsoft's documentation (before sandbox, OD as F-008 OD-3) |
| §2 Operations | **Add** `listGroupMemberAccounts` and `getUserAccount` (`GET /users/{id}?$select=id,accountEnabled`; Graph copies). **Add** `applyDirectoryChange` (control). **Add** the engine intake for `identity.change` (planned change records) |
| §3 Seed | **Add** `sys-001-changes.json` (pack 2.5.0) and one support group (no members at T). Account kinds and counts unchanged (43, 25, 1, 1) |
| §4 Behaviour | Changes are applied to the run state and logged (`applyDirectoryChange`). The next token issued reflects them. Disabled accounts are refused sign-in (existing 50057). Reset restores the seed. A PAM-mock hook applies support-group changes (simulated only) |
| §5 Faults | The five SIM-MCK-05 modes apply to the two new Graph reads and the change route |
| §6 Left out | **Remove** "Joiner, mover or leaver change on request (SIM 5.16)". Keep the others |
| §6 Cannot prove | **Add**: how fast a real directory change reaches the platform; how platform teams tied to directory groups follow a change (FR-016) |
| PAM mock (F-008) D15 | **Add** one row: optional `onSupportGroupChange` hook and `pam.request` engine intake. Its left-out row "The group change in the directory" becomes "applied to the identity mock in simulated mode (F-009)" |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/mock-specification-identity.md` | 1.0.0 | `67eda0b535e1` |
| `mocks/identity/status-route.ts` | 1.0.0 | `43983de308de` |
| `mocks/sys-012-privileged-access/state.ts` | F-008 | `783d39377855` |
