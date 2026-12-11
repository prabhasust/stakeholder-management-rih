# CR-F015-02 — Lens on F-013's list and search doors, F-014's register doors, and a marker on every served read door

**Status**: Built at the implement stage (11 Dec 2026): parts A and B built, part C built for every served contract, with thirteen list doors named as pending. Was Proposed for G3. Approval stays with its approvers at G5. **Owners of the changed artefacts**: F-013 and F-014 (merged) for parts A and B; the owners
of every served contract for part C (F-004, F-006, F-008, F-009, F-010, F-012, F-013, F-014, F-016, F-019, F-028).
**Decision records**: ADR-F015-01, ADR-F015-06.

## Part A — F-013 `records-bff.openapi.yaml` (minor version, additive)

| Change | Detail |
|---|---|
| `listRecords` lens parameters | Optional `internalRole`, `externalRole` (`$ref` to F-015's parameters). Accepted only when `{table}` is one of `interaction`, `issue`, `commitment`, `risk`, `document`, `position`; for any other table either is 400 naming the parameter. Applied before paging |
| `searchRecords` lens property | Optional body property `lens` (`$ref` to F-015's `RoleLensChoice`), same tables and refusals. Needed because the shared list calls search in place of list when a keyword is typed |
| Order and cursor with a lens | research R-06: the door reads its own query (at most 50 store pages of 100), keeps the matching rows in the store's order, then cuts the page; the cursor holds the id of the last row shown and is bound to the query **and** the lens; an id no longer in the rows is 400 naming `cursor`. Without a lens both doors behave as today |
| Reply field | Optional `lensComplete` (boolean, general) on both pages: present and false only when a chosen role holds more than 5,000 visible links or the list has more than 5,000 rows; the screen then shows W-15 |
| Conventions | `record-door-conventions.md` gains RDC-14: "Every served read door (each `get`, and each `post` not declared `x-srih-door-kind: write`) declares `x-srih-role-lens`: `required`, `served-by:<operationId>`, `not-a-list` with a reason, or `no-six-type-records`. A `required` door takes `internalRole` and `externalRole`, or `lens` in a body, and applies the lens before any cut, page or count" |
| Web | `apps/web/src/shared/records/ListFilterBar.tsx` gets a slot above its filters for `RoleLens`; `records-client.ts` sends the lens from `useRoleLens` on list and search for six-type tables; `RecordList` shows `RoleLensSummary` and `RoleLensEmpty`. `ProvingListPage` and `ProvingTimelinePage` show `RoleLens` |
| Backend | `services/bff/src/api/record-doors.ts` (`listRecordsDoor`, `searchRecordsDoor`) |

## Part B — F-014 `register-bff.openapi.yaml` (minor version, additive)

| Change | Detail |
|---|---|
| Web | `PersonRecordPage.tsx`, `OrganisationRecordPage.tsx`: `RoleLens` under the tabs (design §12.1); with a role chosen the Summary tab's `LinkedRecordsSection` and the count tiles read `listLinkedRecords`; the person page shows W-07; the Interactions tab's timeline sends `lens` (CR-F015-01 A) |
| Backend | `services/bff/src/register/linked-records.ts`: `linkedListsOf` gets an optional keep-predicate applied before the 100 cut (I-LENS-3). The new door's handler is in F-015's `services/bff/src/api/role-lens-doors.ts` and reuses F-014's person, organisation and roll-up reads |

## Part C — the marker on every served read door

Values for every read door in the contracts of `scripts/local-system/served-contracts.ts` as they stand after
`9c46ed07` (**Observed** by listing every `operationId`). `no-six` below stands for `no-six-type-records`.

| Contract | `required` | `served-by:listLinkedRecords` | `not-a-list` (reason) | `no-six` |
|---|---|---|---|---|
| F-004 `bff-auth` | | | | `getSignedInUser`, `getLiveness`, `getReadiness` |
| F-006 `access-bff` | | | | `getMyAccess`, `getAccessSettings`, `previewAccessSettingsImpact`, `listAccessLogEntries` (log entries, not records), `exportAccessReport` (log entries) |
| F-008 `elevation-api` | | | | `submitElevationRequest`, `getElevationRequest`, `endElevationEarly`, `getAccessReport` |
| F-009 `bff-access-change` | | | | `getMe` |
| F-009 `bff-job-control-relay` | | | `relayReadHeldAsideContent` (the content of one held item, for support) | `relayListJobs`, `relayStartJobNow`, `relayListRuns`, `relayGetRun`, `relayListHeldAsideItems`, `relaySendBackHeldAsideItem`, `relayDiscardHeldAsideItem` |
| F-010 `bff-me` | | | | `getSignedInUser`, `getLiveness`, `getReadiness` |
| F-012 `job-control` | | | `readHeldAsideContent` (as the relay) | `listJobs`, `startJobNow`, `listRuns`, `getRun`, `listHeldAsideItems`, `sendBackHeldAsideItem`, `discardHeldAsideItem`, `liveness`, `readiness` |
| F-013 `records-bff` | `listRecords`, `searchRecords` | | `getRecord` (one record) | |
| F-014 `register-bff` | | `getPersonRecord`, `getOrganisationRecord` | | `listStakeholders`, `searchStakeholders`, `getOrganisationTree`, `listOrganisationPeople`, `checkDuplicates`, `listReferenceValues`, `countsByOrganisationType` |
| F-016 `interaction-bff` | `getTimeline`, `listRemovedInteractions` | | `getInteraction` (one record), `listSourceDocuments` (a form pick list, P-07), `getInteractionSource` (one source) | `getTimelineFilterChoices` (filter values), `listInteractionTypes` |
| F-019 `assistant-bff` | | | `askAssistant` (one answer; its sources list is excluded by name, P-07) | `readAiSwitch`, `listAiFieldModes`, `readAiFieldMode` |
| F-028 `ask-pane-bff` | | | | `readSuggestedQuestions` |
| F-015 `role-lens-bff` | `listLinkedRecords` | | | `getRoleLensChoices`, `listRoleSuggestions` |

The change to each contract is the one or two `x-` lines; no request or reply changes. A door added by another feature
before F-015 merges has no marker, so TS-14 fails and names it.

**Compatibility**: no existing request or reply changes meaning; without lens inputs every door answers as today.

**Tests**: `tests/contract/records-bff-contract.test.ts`, `tests/contract/register-bff-contract.test.ts`,
`tests/system/role-lens-linked-records.test.ts`, `tests/system/role-lens-lists.test.ts`,
`tests/system/role-lens-coverage.test.ts` (TS-05, TS-06, TS-14).
