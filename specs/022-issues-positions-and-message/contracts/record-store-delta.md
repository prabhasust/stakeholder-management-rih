# CON-08 and records mock: F-022 delta (connector specification D11 and mock specification D15)

**Owner of the changed artefacts**: F-005 (`specs/005-record-store-connector-and/connector-specification.md`,
`mock-specification.md`, `contracts/record-store-webapi.openapi.yaml` 1.3.0, `contracts/record-store-port.md`).
F-022 does not edit F-005's files at plan stage; the implement tasks apply this delta under **CR-F022-02** and
**CR-F022-03**, and add a "changes (as built)" section to `connectors/record-store/SPEC.md`, as F-006 and F-014 did
(**Observed**). Target: SYS-006 Dataverse, catalogue 2.7.0. Mode: simulated only in this build.

## 1. Schema changes (CR-F022-02; canonical model and store contract)

As `data-model.md` §1: issue `status` enum and `stateOfPlay` required on create; position `positionType` and `status`
enums, `audience`, `retiredBy`, `retiredOn`; version `status` enum, `authors` (required on create), `audience`,
`proposedTitle`, `proposedType`, `proposedIssue`, `submittedFingerprint`, `submissionNumber`, `returnComment`,
`returnedBy`, `returnedOn`, `returnKind`, `discardedBy`, `discardedOn`. Store column names `srih_` + lower case. The
store contract's `Issue`, `Position`, `PositionVersion` schemas gain the same columns (`unevaluatedProperties: false`
kept). Every new column is optional in the store except where `data-model.md` says required on create, so existing
rows stay valid; the seed is regenerated (CR-F022-08).

## 2. New port: `PositionStorePort` (next to `RecordStorePort`, as F-006 and F-014 added theirs)

| Operation | Called as | Input | Output | Store call |
|---|---|---|---|---|
| `openVersionState(context, positionId)` | the signed-in user | position id | `{open: boolean, visibleToCaller: boolean, openStatus?: "draft" \| "in-review"}`; `openStatus` only when visible; `not_found` if the caller may not open the position | `POST srih_positions(<id>)/Microsoft.Dynamics.CRM.srih_PositionOpenVersionState` (bound action, no body) |
| `discardOpenDraft(context, positionId)` | the signed-in user | position id, `If-Match` of the position row as read | `{discarded: true}` and nothing else | `POST srih_positions(<id>)/Microsoft.Dynamics.CRM.srih_DiscardOpenDraft` |

Both carry the correlation id (IA-15). Errors map through `vendor-errors.ts` as today: `SRIH:RS-22:...` → `not_allowed`
(403, rule) or `bad_data`; 404 → `not_found`; 409 → `conflict`; 429, 503 → retried for the read only
(`openVersionState`); `discardOpenDraft` is retried only after `unavailable` or `throttled` before sending, never after a
timeout (`write-once.ts`, unchanged). Existing operations `readRecord`, `listRecords`, `searchRecords`,
`listChangesSince`, `readChangeHistory`, `createRecord`, `updateRecord`, `applyChangeSet`, `countRecords` and
`changeScopeAndSensitivity` are unchanged in shape; the store's rules below change what they return or refuse.

## 3. Records mock rules (CR-F022-03; `mocks/record-store/`)

| Rule | What the mock does | Applies to | File |
|---|---|---|---|
| **RS-20** draft audience | A version row with `status` `draft` or `in-review` is returned only to a caller in its `audience` (and RS-09 still applies); `discarded` to nobody; a position with `status` `never-approved` only to a caller in its `audience`. Rows outside it are absent from reads, lists, `$count`, search, the change feed, change history and export, and a direct read is 404 | `srih_positionversions`, `srih_positions` | `access-rules.ts` (`canSeeRow`) |
| **RS-21** locked content | An update of a version with `locked: true` is refused. An update of a version `in-review` that touches `body`, `proposed*`, `authors`, `submittedFingerprint`, `submissionNumber`, `submittedBy`, `submittedOn` is refused. Any create of a version with `status` other than `draft` is refused (the seed loader is not a caller). An update to `status` `approved` is accepted only inside a change set that also sets the position's `currentApprovedVersion` to that version (approval, ADR-F022-04) | `srih_positionversions` | `record-rules.ts` |
| **RS-22** bound position actions | `srih_PositionOpenVersionState`: answers from the caller's view (no text). `srih_DiscardOpenDraft`: caller holds `se_lead` in the copy of role rights, the position's scope and clearance; the position is `approved`; its open version is `draft` (an `in-review` one is refused `SRIH:RS-22:in-review`); marks it `discarded`, empties `audience`, sets `discardedBy`, `discardedOn` | `srih_positions` | new `position-actions.ts` |
| **RS-23** change outside the audience | While a position has an open version, an update of the position row, a link to it, or a scope change of it by a caller outside that version's audience is refused `SRIH:RS-23` (403) | `srih_positions`, `srih_links`, scope-change action | `record-rules.ts`, `scope-change.ts` |
| **RS-24** one open version, numbers | A second version in `draft` or `in-review` for one position is refused; an `approved` version number already used by the position is refused | `srih_positionversions` | `record-rules.ts` |
| Search (change to `search.ts`) | `srih_positionversions.srih_body` is searched only for the current approved version of a position and for an open version in the caller's audience; never an earlier approved or discarded version | search | `search.ts` |

The mock's copy of role rights (`role-rights-copy.ts`, view only today) gains nothing: RS-22 reads the caller's roles
from the access settings copy it already loads. `description.ts` `RULES` lists RS-20 to RS-24.

**Real store** (**[Confirm]**, DEC-F022-05, architect, before the first sandbox run): RS-20 as an access team per
open version and never-approved position, maintained by the backend's change sets; RS-21 to RS-24 and the two bound
actions as a Dataverse custom API and a synchronous plug-in. Until confirmed, the connector refuses the two new
operations outside simulated mode (`unavailable`, no store call), and the doors that need them answer 503. A mock is
early warning only (P18; NFR-INT-11).

## 4. Contract and fault tests (FR-026)

For each new and changed operation (the two bound actions; create, update, change set, read, list, search, feed of the
three tables): a contract test in `tests/contract/record-store-f022-*.test.ts` and the five fault tests (`down`;
`slow`, 10-second delay; `throttled`, HTTP 429; `bad_data`; `duplicate`) through `startConnectorHarness` and
`setFault`, as `tests/contract/record-store-f014-faults.test.ts` does (**Observed**). The same contract tests are listed
for a person to run in sandbox (`sandbox-handoff.md` at implement).

## 5. Certification checklist items added (GTE-INT-03)

RS-20 to RS-24 proven against the real store in sandbox by a person; the bound actions run as the user; no service
identity can write a version (tamper test by each listed identity).
