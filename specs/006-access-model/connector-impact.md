# Connector and mock specification changes — F-006 (D11 and D15 deltas)

**Ready for review (G3).** F-006 builds no new connector. It changes two existing connectors' specifications and two mocks. The approved documents (`specs/005-record-store-connector-and/connector-specification.md`, `mock-specification.md`; `specs/004-sign-in-with-entra/connector-specification-con-01.md`, `mock-specification-identity.md`) are other features' files and are not edited here; this file is the delta the architect approves with G3, and the implement stage records the applied change in `implementation-notes.md`.

## 1. CON-08 record store connector (SYS-006)

| Section of the F-005 D11 | Change |
|---|---|
| §2 Operations | **Add** `changeScopeAndSensitivity(context, table, id, version, target)` → bound action `srih_ChangeScopeAndSensitivity` (overlay contract; also creates one held `IncompleteMove` per linked Document). Refuses a service identity, as every operation. A stale version → `conflict`; not retried (outcome unknown, as F-005 writes). **Add two operations that are the only ones a service identity may call** (DEC-F006-20, plan feedback 1): `appendAccessLogEntry(serviceContext, entry)` (create on `srih_accesslogentry`) and `countRecords(serviceContext, table, cell)` (count-only, RS-17). Both refuse a user's `CallContext`; every other operation still refuses a service identity |
| §2 Tables | **Add** table 26 `srih_accesslogentry`, rule `append-only-log`: create (service identity only) and list (reviewer, as the user) only; `updateRecord`, `archiveRecord` and `associate` refuse it before sending (`bad_data`, `ruleId` RS-15). **Add** table 27 `srih_incompletemove` (ADR-006, RS-16) |
| §4 Permissions | Delegated `user_impersonation` for the signed-in user, unchanged; no Graph scope. **New: the BFF's backend service identity**, a managed identity with no secret, holding create on the log table and a count-only read, nothing else; it is a Dataverse application user, built by the Dataverse solution feature (DEC-F005-02), and is not application-wide mailbox or calendar access. The Dataverse security roles needed (create on the log table for the service identity; read for the compliance reviewer; the bound action for the S&E lead) are listed for that feature |
| §5 Data classes | `security` is already allowed for SYS-006 (catalogue v2.7.0, **Observed** in the spec's touchpoint table); log fields are `security` |
| §6 Limits | Unchanged. The settings read adds one list call per BFF request (see nfr-verification-plan P-ACC-01) |
| §7 Errors | **Add** mapping of `SRIH:RS-14:<column>` (403 → `not_allowed`; 400 → `bad_data`) and `SRIH:RS-15:<column>` (403 → `not_allowed`) |
| Modes | Unchanged: simulated by default; sandbox run by a person; live refused |
| Contract | F-005's slice plus `specs/006-access-model/contracts/record-store-access.openapi.yaml`, loaded together; a test proves no duplicate path or schema |

## 2. CON-01 directory and identity (SYS-001)

| Change | Detail |
|---|---|
| None to the connector | D2: no per-request directory call, no new Graph permission. The hub reads only the token's `groups` claim (F-004) |
| Environment profile | Optional `identity.repairAdministratorGroupId` (ADR-001, DEC-F006-10): a change request on F-004's merged contract |

## 3. Records mock (D15 delta)

| Item | Change |
|---|---|
| Version | `MOCK_VERSION` 1.0.0 → 1.1.0 |
| Persona | Carries `groupIds` (from `sys-001` memberships); roles, scopes, per-scope clearance and column profile are worked out by the mock from the seeded `srih_setting` rows |
| Rules | RS-09 and RS-10 changed (settings-driven, per-scope clearance, clearance tested on hub-wide records too); RS-14 (bound action, with held moves), RS-15 (log table: create by the mock's service persona only), RS-16 (held moves) and RS-17 (count-only read for the service persona) added |
| Service persona | A mock backend-service persona (run-bound mock service token, simulated mode only; refused outside it as F-004's guard) that holds RS-15 create and RS-17 count and nothing else |
| Description | Rules list updated; left-out list loses "Real security-role privileges per table and action (the role and action model is F-006)" and gains "Role privileges are a copy of the role-rights table; the real store's security roles are sandbox evidence" (Story 6 scenario 4) |
| Seed | `sys-006` at pack 2.3.0 gains the seven setting rows and the minimum-case records |
| Answer key | Never loaded (SYN-KEY-04) |

## 4. Identity mock (D15 delta)

| Item | Change |
|---|---|
| Seed | `sys-001` gains eight groups (two scope teams, six owning teams) and their memberships; tokens issued for seeded users carry them in `groups` |
| Simulated profile | `tests/fixtures/environment-profiles/simulated.json` lists the new groups in `identity.hubGroupIds` and sets `identity.repairAdministratorGroupId` to the hub administrator group |
| Directory-call counter | Exposed in the mock's status view so T-TOK-01 can prove zero directory calls |

## 5. Certification checklist items for the person running sandbox

- Dataverse security roles match the role-rights table (create, read, write, delete per table and the bound action).
- One business unit per team scope; one owning team per scope and level; column security profile holders and secured columns match the settings (FR-037).
- Conditional Access policy the hub assumes is present.
- `createdon` and `createdby` on `srih_accesslogentry` cannot be set by a caller; no role, and not the service identity, can update or delete; a signed-in user's token cannot create an entry.
- The backend service identity can create on `srih_accesslogentry` and run the count-only query and nothing else.
- `srih_incompletemove` rows are created only by the bound action and are not listable by a user.
- **[Confirm]** the bound action's address and reply against vendor documentation (DEC-F006-04).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `specs/005-record-store-connector-and/plan.md` | F-005 | `412609e38497` |
| `specs/004-sign-in-with-entra/plan.md` | F-004 | `bf37ec6834ed` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `967b17b44fea` |
