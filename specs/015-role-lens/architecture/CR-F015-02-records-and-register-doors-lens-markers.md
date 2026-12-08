# CR-F015-02 — F-013 records doors and F-014 register doors: the lens on proving lists and the coverage markers

**Status**: Proposed for G3. **Owners of the changed artefacts**: F-013 and F-014 (merged). **Decision records**:
ADR-F015-01, ADR-F015-06.

## Part A — F-013 `records-bff.openapi.yaml` (minor version, additive)

| Change | Detail |
|---|---|
| `listRecords` lens parameters | Optional `internalRole`, `externalRole` (`$ref` to F-015's parameters). Accepted only when `{table}` is one of `interaction`, `issue`, `commitment`, `risk`, `document`, `position`; for any other table either is 400 naming the parameter. Applied before paging (research R-06) |
| Reply field | Optional `lensComplete` (boolean, general) on the list page: present and false only when a chosen role holds more than 5,000 visible links; the screen then shows W-15 |
| Markers | `listRecords` `x-srih-role-lens: required`; `getRecord` `not-a-list`; `searchRecords` `not-a-list` (reason: a search box used to find one record; a pick list, P-07) |
| Conventions | `record-door-conventions.md` gains RDC-14: "A read door whose reply holds records of the six record types declares `x-srih-role-lens` (`required`, `served-by:<operationId>`, `not-a-list` with a reason). A `required` door takes `internalRole` and `externalRole`, or `lens` in a body, and applies the lens before any cut, page or count" |
| Web | `apps/web/src/shared/records/ListFilterBar.tsx` gets a slot above its filters for `RoleLens`; `records-client.ts` sends the lens parameters from `useRoleLens` for six-type tables; `RecordList` shows `RoleLensSummary` and `RoleLensEmpty`. `ProvingListPage` and `ProvingTimelinePage` show `RoleLens` |

## Part B — F-014 `register-bff.openapi.yaml` (minor version, additive)

| Change | Detail |
|---|---|
| Markers | `getPersonRecord`, `getOrganisationRecord`: `x-srih-role-lens: served-by:listLinkedRecords`. Other register reads (`listStakeholders`, `searchStakeholders`, `getOrganisationTree`, `listOrganisationPeople`, `listReferenceValues`, `countsByOrganisationType`): no marker needed (their replies hold no records of the six types) |
| Web | `PersonRecordPage.tsx`, `OrganisationRecordPage.tsx`: `RoleLens` under the tabs (design §12.1); with a role chosen the Summary tab's `LinkedRecordsSection` and the count tiles read `listLinkedRecords`; the person page shows W-07; the Interactions tab's timeline sends `lens` (CR-F015-01 A) |
| Backend | `services/bff/src/register/linked-records.ts`: `linkedListsOf` gets an optional keep-predicate applied before the 100 cut (I-LENS-3). The new door's handler is in F-015's `services/bff/src/api/role-lens-doors.ts` and reuses F-014's person, organisation and roll-up reads |

**Compatibility**: no existing request or reply changes meaning; without lens parameters every door answers as today.

**Tests**: `tests/contract/records-bff-contract.test.ts`, `tests/contract/register-bff-contract.test.ts`,
`tests/system/role-lens-linked-records.test.ts`, `tests/system/role-lens-lists.test.ts`,
`tests/system/role-lens-coverage.test.ts` (TS-05 to TS-08, TS-14).
