# CR-F015-03 — Record store (F-005): the suggested person column, RS-21, and a second answer from `srih_HasHiddenLinks`

**Status**: Proposed for G3; schema change on a merged table. **Owner of the changed artefacts**: F-005 (merged), and
F-016's CR-F016-09 for part B. **Approvers**: architect and security lead (WVR-001), compliance owner consulted (D14).
**Decision records**: ADR-F015-04 (part A), ADR-F015-03 (part B). Record-store contract: minor version bump.

## Part A — `srih_aisuggestion.suggestedPerson` and RS-21 (OI-F015-07)

| Artefact | Change |
|---|---|
| `packages/canonical-model/schemas/ai-suggestion.schema.json` | New property `suggestedPerson` `{type: string, format: uuid, x-data-class: general, x-lookup: person}`; `x-required-when: {field: roles}`; `x-scope-rule` becomes `suggestion-stricter:<target record>,<suggestedPerson>` (falls back to `child-of:<target record>` when `suggestedPerson` is empty) |
| `packages/canonical-model/table-rules.ts` | New kind `{ kind: "suggestion-stricter"; parentField: "targetRecord"; personField: "suggestedPerson" }` for `ai-suggestion` |
| CON-08 (`connectors/record-store/`) | Column map `suggestedPerson` ↔ `_srih_suggestedperson_value`; reads and updates of `ai-suggestion` (`action`, `user`, `time` only; `targetRecord`, `field`, `suggestedPerson`, `suggestedValue` are not changed by the hub) |
| Records mock (`mocks/record-store/`) | `columns.ts` new column; `record-rules.ts` **RS-21**: a row with `suggestedPerson` set takes the stricter sensitivity of its target and person and their shared scope or both scopes, set by the store on create (a write naming other values is refused 400, as RS-03); a row whose target is another user's draft is hidden as RS-20 hides a link. `SPEC.md` gains the RS-21 row. `description.ts` `RULES` unchanged (its unit test holds RS-01 to RS-14) |
| Dataverse (real store) | New lookup column and a row-security rule matching RS-21, reviewed by the security lead **before it is built** (DEC-F015-03); tested by a person in sandbox |
| Seed | `sys-006.json` rows of `srih_aisuggestions` carry `_srih_suggestedperson_value` (pack 2.13.0) |

## Part B — `srih_HasHiddenLinks` answers `HasHiddenLinksWithoutRole` (OI-F015-04)

Contract `specs/016-interaction-history/contracts/record-store-hidden-links.openapi.yaml`: the reply becomes
`{HasHiddenLinks: boolean, HasHiddenLinksWithoutRole: boolean}`, both required, `additionalProperties: false`.
`HasHiddenLinksWithoutRole` is true only when an active link of the interaction is one the caller may not read **and**
its role is empty. Still as the signed-in user; still no name, count or id; one access-log entry per call (unchanged,
`withQuestionLogged`). Mock: `mocks/record-store/hidden-links.ts` computes both. CON-08 port: `hasHiddenLinks(id)`
returns `{hidden, hiddenWithoutRole}`. Conditions of ADR-F016-09 apply.

## Part C — change sets

A change set may hold updates of `ai-suggestion` rows (`action`, `user`, `time`) beside the interaction and link writes,
all or none, within the existing limit of 60 writes. The mock's `$batch` already writes any table it knows; a test
proves a failed link write leaves the suggestion pending.

**Tests**: `tests/contract/record-store-contract.test.ts` (new column, reply shape), `tests/security/rs21-suggestion-
access.test.ts` (per seeded user: rows hidden when the person is not openable, before and after the outcome),
`tests/system/role-lens-confirm.test.ts`, the five fault tests, the data class filter test and the request-id test on the
records mock for each changed operation (TS-15 to TS-18).
