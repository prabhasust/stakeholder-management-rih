# CR-F051-04: F-014 register BFF: one read, counts by organisation type

**Status**: Proposed (decided at this G3) | **Changes**: `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` (F-014, merged), the register BFF handler (it uses CON-08's existing reads; the records mock does not change) | **Owner of the changed artifact**: F-014 tech lead | **ADR**: ADR-F051-03

CR-F051-01 to -03 stay (adjusted to the new scope). CR-F051-04 is new and arises from FR-041 as amended by plan feedback 1.

## Patch (additive only)

| Part | Added |
|---|---|
| Path | `GET /api/v1/register/summary/by-organisation-type`, `operationId: countsByOrganisationType`, `x-srih-door-kind: read`, `x-srih-access-probe: records-interface`, parameters: `RequestId` only (no query parameter) |
| Responses | `200` `OrganisationTypeCounts` (headers `X-Request-Id`, `Cache-Control: no-store`); `400` `BadRequest` (an unknown query parameter); `401` `NotSignedIn`; `403` `NotAllowed`; `429` `Throttled` (`Retry-After` 1 to 60 seconds); `503` `Unavailable` (also for `log_unavailable`, and type `count_limit_reached` at the counting cap of ADR-F051-03) |
| Schema | `OrganisationTypeCounts` (`additionalProperties: false`; required `stakeholders`, `organisations`), `CountBlock` (required `total`, `groups`; `groups` `maxItems: 50`), `CountGroup` (required `organisationType` (a `ReferenceValueRef`-like object or null), `count`). Each property carries `x-data-class: general`. The full text is `contracts/families-ui.md` §6.2 and `data-model.md` §3 |
| Access | Same as `listStakeholders`: as the signed-in user, records the user may open only, archived left out, F-006 decision and fail-closed logging |
| Method | Capped page walk over the list door's read, as the user (DEC-F051-14, decided in tasks feedback 1) |
| Mock | No change: the walk uses reads the records mock already answers, with its copy of the access rules (early warning, not proof) |

Nothing existing in the register contract changes. The connector interface and the mock are unchanged (`connector-impact.md`).

## Tests

Contract test of the new operation against the schema (TS-01); behaviour tests: counts equal `FAM-ORGTYPE-1` for each profile, totals 0 for `FAM-ORGTYPE-NONE`, 401, 403, 429 with `Retry-After`, 503, no undeclared property in the reply, and no record id or name in it (TS-08 and TS-20).

## Rollback

Revert the merge. Home's two charts show their empty state. No data migration.

## Sources

Spec FR-041, A-04 (revised); plan feedback 1 sections 2 and 7; `register-bff.openapi.yaml` (F-014); ADR-F051-03.
