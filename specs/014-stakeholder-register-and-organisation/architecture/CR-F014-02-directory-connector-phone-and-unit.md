# CR-F014-02 — Directory connector (F-004 CON-01): work phone and unit

**Needs input.** Change request on F-004's merged CON-01 connector, identity mock and identity seed. Decision
**DEC-F014-02**; owner: architect (F-004 owner role, WVR-001), security lead consulted; decided at G3. Additive.

## Why (Observed)

FR-023 fills an internal person's work phone and unit from the directory. CON-01 maps `id, displayName, givenName,
surname, userPrincipalName, mail, jobTitle, accountEnabled` (`connectors/entra-directory/graph-mapping.ts:6`); the
identity mock's `USER_FIELDS` has no phone or department (`mocks/identity/graph-routes.ts:13`).

## Change

| Artifact | Change |
|---|---|
| `connectors/entra-directory/graph-mapping.ts`, its port type | add `businessPhones` (array; the hub uses the first) and `department` to the user fields read by `listUsers` and `getUserAccount` |
| CON-01 connector specification (F-004 `connector-specification-con-01.md`) | the two fields, class `general-personal`; `$select` gains them |
| `mocks/identity/graph-routes.ts` | `USER_FIELDS` serves them |
| identity seed generator (`data/synthetic/directory/*`) and `seeds/sys-001.json` | fictional-range phones (SYN-SAF-09) and invented unit names for each seeded account |
| `specs/004-sign-in-with-entra/contracts/identity-seed.schema.json` | optional `businessPhones`, `department` |

**Permission**: `Directory.Read.All` (application, approved, `graph-permission-register.yaml`) already reads these
fields; **no new scope**. The register entry's `reason` and `requirement_ids` cover role and scope checks only; its
owner adds "internal people, F-014 FR-023" (**OI-F014-02**, human-owned file, before G5).

## Tests

Connector maps both fields and tolerates their absence; mock parity; seed schema; the F-004 and F-009 suites pass
unchanged.

## Rollback

Revert; the sync then leaves work phone and branch empty. `sys-001.json` returns to its earlier form, and the
earlier directory review matches again.
