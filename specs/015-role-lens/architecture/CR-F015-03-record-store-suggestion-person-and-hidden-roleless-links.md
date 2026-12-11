# CR-F015-03 — Record store (F-005, F-006): the suggested person column, RS-21, the scope-change action, and a second answer from `srih_HasHiddenLinks`

**Status**: Built in the records mock at the implement stage (11 Dec 2026); was Proposed for G3; schema change on a merged table. **Not proved on the real store** (DEC-F015-02, DEC-F015-03). **Owner of the changed artefacts**: F-005 (merged), F-006
(the scope-change action) and F-016's CR-F016-09 for part B. **Approvers**: architect and security lead (WVR-001),
compliance owner consulted (D14). **Decision records**: ADR-F015-04 (part A), ADR-F015-03 (part B). Record-store
contract: minor version bump.

## Part A — `srih_aisuggestion.suggestedPerson` and RS-21 (OI-F015-07)

| Artefact | Change |
|---|---|
| `packages/canonical-model/schemas/ai-suggestion.schema.json` | New property `suggestedPerson` `{type: string, format: uuid, x-data-class: general, x-lookup: person}`; `x-required-when: {field: roles}`; `x-scope-rule` becomes `suggestion-stricter:<target record>,<suggestedPerson>` (falls back to `child-of:<target record>` when `suggestedPerson` is empty, which RS-21 allows only for a `field` other than `roles`) |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` `AiSuggestion` | `_srih_suggestedperson_value` (read only) and `srih_suggestedperson@odata.bind` (write only), `x-canonical: suggestedPerson`; the same `x-scope-rule`. The mock reads its columns from this file |
| `packages/canonical-model/table-rules.ts` | New kind `{ kind: "suggestion-stricter"; parentField: "targetRecord"; personField: "suggestedPerson" }` for `ai-suggestion` |
| Readers of that kind | `services/bff/src/access/record-facts.ts` `scopeChangeFactsOf` and `services/bff/src/api/scope-change-route.ts` `SCOPED_RULES` treat it as they treat `child-of`, so a request to change a suggestion's own scope is still refused naming `scope` |
| CON-08 (`connectors/record-store/`) | Column map `suggestedPerson` ↔ the two columns; updates of `ai-suggestion` send `action`, `user`, `time` only |
| Records mock (`mocks/record-store/`) | `record-rules.ts` **RS-21**: (1) a row with `suggestedPerson` set takes the stricter sensitivity of its target and person and their shared scope or both scopes, set by the store on create (a write naming other values is refused 400, as RS-03); (2) a create with `field` `roles` and no person is refused; (3) a later change of `suggestedPerson` or `targetRecord` is refused; (4) a change of `action`, `user` or `time` once `action` is set is refused. `draft-rule.ts`: a suggestion whose target is another user's draft is hidden, as RS-20 hides a link. `SPEC.md` gains the RS-21 row. `description.ts` `RULES` unchanged (its unit test holds RS-01 to RS-14) |
| **Scope-change action**, mock `scope-change.ts` | `childrenOf` and `applyMove`: every suggestion whose `targetRecord` **or** `suggestedPerson` is the record that moves is re-set **by RS-21** from both ends as they now are (not with the target's values alone), in the same step as the links, pending or decided. Counted once each in `ChildrenReset` and the log entry; reply shape unchanged |
| **Scope-change action**, real store `srih_ChangeScopeAndSensitivity`; `specs/006-access-model/contracts/record-store-access.openapi.yaml` description | The same rule, in the action's one transaction. Part of **DEC-F015-03** |
| Dataverse (real store) | New lookup column, the write refusals and a row-security rule matching RS-21, reviewed by the security lead **before it is built** (DEC-F015-03); tested by a person in sandbox |
| Seed | `sys-006.json` rows of `srih_aisuggestions` carry `_srih_suggestedperson_value` and the RS-21 scope and level (pack 2.13.0) |

**Existing tests**: `tests/integration/record-ai-suggestion-class.test.ts` creates suggestions with other fields; RS-21
does not ask them for a person.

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

**Tests**: `tests/contract/record-store-contract.test.ts` (new column, reply shape, the four RS-21 refusals),
`tests/security/rs21-suggestion-access.test.ts` (per seeded user: rows hidden when the person is not openable, before
and after the outcome), `tests/security/rs21-scope-change.test.ts` (rows **created through the store**, then the
interaction moved, then the person moved: each time the row has the RS-21 values and is hidden from a user who may not
open the person), `tests/system/role-lens-confirm.test.ts`, the five fault tests, the data class filter test and the
request-id test on the records mock for each changed operation (TS-15 to TS-18, TS-27).
