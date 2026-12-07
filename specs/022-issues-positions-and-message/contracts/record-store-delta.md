# CON-08 and records mock: F-022 delta (connector specification D11 and mock specification D15)

**Owner of the changed artefacts**: F-005 (`specs/005-record-store-connector-and/connector-specification.md`,
`mock-specification.md`, `contracts/record-store-webapi.openapi.yaml` 1.3.0, `contracts/record-store-port.md`).
F-022 does not edit F-005's files at plan stage; the implement tasks apply this delta under **CR-F022-02**,
**CR-F022-03** and **CR-F022-11**, and add a "changes (as built)" section to `connectors/record-store/SPEC.md`, as F-006
and F-014 did (**Observed**). Target: SYS-006 Dataverse, catalogue 2.7.0. Mode: simulated only in this build.

## 1. Schema changes (CR-F022-02, CR-F022-11; canonical model and store contract)

As `data-model.md` §1: issue `status` enum and `stateOfPlay` required on create; position `positionType` and `status`
enums, `audience`, `retiredBy`, `retiredOn`; version `status` enum, `authors`, `audience`, `proposedTitle`,
`proposedType`, `proposedIssue`, `submittedFingerprint`, `submissionNumber`, `returnComment`, `returnedBy`,
`returnedOn`, `returnKind`, `discardedBy`, `discardedOn`. **Two new tables** (ADR-F022-06): `srih_issueinteraction`
(`data-model.md` §1.5) and `srih_positionreturn` (§1.6). Store column names `srih_` + lower case. The store contract's
schemas gain the same columns (`unevaluatedProperties: false` kept). Every new column on an existing table is optional
in the store except where `data-model.md` says required, so existing rows stay valid; the seed is regenerated
(CR-F022-08).

## 2. New port: `PositionStorePort` (next to `RecordStorePort`, as F-006 and F-014 added theirs)

All three are actions bound to `srih_position`, called **as the signed-in user**, and carry the correlation id (IA-15).

| Operation | Input | Output | Store call |
|---|---|---|---|
| `openVersionState(context, positionId, log)` | position id; `LogRequestId`, `LogDetail` | `{open, visibleToCaller, openStatus?, canDiscardUnseen}`. `openStatus` only when visible. `canDiscardUnseen` true only for an S&E Lead with scope and clearance when the hidden version is a Draft on an approved position | `POST srih_positions(<id>)/Microsoft.Dynamics.CRM.srih_PositionOpenVersionState` |
| `discardOpenDraft(context, positionId, log)` | position id; log values | `{discarded: true}` and nothing else | `.../Microsoft.Dynamics.CRM.srih_DiscardOpenDraft` |
| `changePositionState(context, positionId, request, ifMatch, log)` | `change` (`submit`, `approve`, `return`, `return-to-draft`, `discard`, `retire`, `name-approver`); as the change needs: `versionId`, `submissionNumber`, `comment`, `approver`; `If-Match` of the version row for a version change, of the position row for `retire` and `name-approver` | `{version, positionVersion}` (the new row versions) | `.../Microsoft.Dynamics.CRM.srih_ChangePositionState` |

Order inside `openVersionState`: the caller must be able to open the position (404), then hold the update right on it or be
an S&E Lead (403), and only then are the versions looked at. A caller with no right to change anything learns nothing.
The backend calls it only for a position write by a caller who sees no open version, never on a page read.

**Log inputs and entries.** All three take `LogRequestId` and `LogDetail` (`door`, `requestId`, `adminRole`), as
`srih_ChangeScopeAndSensitivity` does, and write their own entry as `data-model.md` §1.7 gives it: `action`, `outcome`
and, on an accepted change, the `positionEvent` the store adds. A 503 that names `srih_accesslogentryid` maps to
`log_unavailable`.

Errors map through `vendor-errors.ts`: a rule refusal `SRIH:<rule>:<reason>` is returned with its reason (a value of
`data-model.md` §6, or `not_allowed`); 404 → `not_found`; 412 → `conflict`; 429, 503 → retried for `openVersionState`
only. The two writing actions are retried only after `unavailable` or `throttled` before sending, never after a timeout
(`write-once.ts`, unchanged; the caller gets `outcome_unknown`). Existing operations `readRecord`, `listRecords`,
`searchRecords`, `listChangesSince`, `readChangeHistory`, `createRecord`, `updateRecord`, `applyChangeSet`,
`countRecords` and `changeScopeAndSensitivity` are unchanged in shape; the rules below change what they return or
refuse.

## 3. Records mock rules (CR-F022-03, CR-F022-11; `mocks/record-store/`)

| Rule | What the mock does | Applies to | File |
|---|---|---|---|
| **RS-20** draft audience | The **store sets** `audience` (and a version's `authors`) in the same transaction as every write that changes them; no caller can send them. A version `draft` or `in-review` is returned only to a caller in its `audience` (RS-09 still applies); `discarded` to nobody; a `never-approved` position, **and every person link to it**, only to the position's audience. Rows outside it are absent from reads, lists, `$count`, search, the **change feed**, change history and export; a direct read is 404 | `srih_positionversions`, `srih_positions`, `srih_links` | `access-rules.ts` |
| **RS-21** allowed writes | A plain create or update is accepted only as listed in `data-model.md` §2.1 and §2.2, by the caller named there, with only the columns named there. Everything else is refused, including: any `status` change; any update of an `in-review`, `approved` or `discarded` version; any change of a version's `position` or `versionNumber`; `title`, `positionType`, `issue`, `currentApprovedVersion`, `status`, `approver` on a position; any store-set column. **One exception**: the scope-change action may re-set `scope`, `sensitivity` and the owning team on a locked version and its position (FR-020) | `srih_positions`, `srih_positionversions` | `record-rules.ts` |
| **RS-22** position actions | `srih_ChangePositionState` makes exactly the transitions of `data-model.md` §2.1 and §2.2, checking in the store: the caller; for `approve` that the caller **is the named approver**, holds SRIH Approver, scope and clearance, **is not in `authors`** (the mock's copy of the own-draft rule, A-04), that the version **is `in-review`**, and that `submissionNumber` and the recomputed fingerprint match; for `submit`, `name-approver` and `return-to-draft`, the named user's eligibility. All of its writes happen or none. `srih_DiscardOpenDraft`: S&E Lead with scope and clearance, `approved` position, open version `draft` (an `in-review` one is refused). Each of the three actions, `srih_PositionOpenVersionState` included, writes one access-log entry for every call it accepts or refuses (`data-model.md` §1.7; a 412 version conflict is logged by the backend, not here); it refuses a `LogDetail` that holds `positionEvent` or breaks the published `detail` pattern, and sets `positionEvent` itself. If the entry cannot be written, nothing changes or is answered (503) | `srih_positions` | new `position-actions.ts` |
| **RS-23** change outside the audience | While a position has an open version, an update of the position row, a person link to it, or a scope change of it by a caller outside that version's audience is refused; `responsiblePerson` is refused to **everyone**. A never-approved position with no open version is changed by its owner only. The caller's role right is checked before this rule | `srih_positions`, `srih_links`, scope-change action | `record-rules.ts`, `scope-change.ts` |
| **RS-24** one open version, numbers | A second version in `draft` or `in-review` for one position is refused; a version number that is not approved versions + 1 is refused | `srih_positionversions` | `record-rules.ts` |
| **RS-25** issue–interaction rows | The store sets the shared scope and the stricter level of the two ends; returns a row only to a caller who may see **both** ends; refuses a second row for a pair, any update and any delete; the scope-change action re-sets it | `srih_issueinteractions` | `record-rules.ts`, `access-rules.ts`, `scope-change.ts` |
| **RS-26** return reasons | Rows are made only by `srih_ChangePositionState`; every direct create, update, delete and every signed-in read is refused; they follow the position's scope and sensitivity | `srih_positionreturns` | `record-rules.ts`, `access-rules.ts` |
| Search (change to `search.ts`) | `srih_positionversions.srih_body` is searched only on the current approved version and on an open version in the caller's audience; **`srih_proposedtitle` only on an open version in the caller's audience**; never earlier approved or discarded content. A never-approved position that has an open version is not matched by its stored title | search | `search.ts` |

The mock's copy of role rights (`role-rights-copy.ts`, view only today) **gains** its own reading of the position
update right, position create, SRIH Approver and S&E Lead, written again (not imported) so T-CON-03 can compare it.
`description.ts` `RULES` lists RS-20 to RS-26. The seed loader is not a caller and is not judged.

## 4. Real store, and the conditions on store-side rules

Plan gate feedback 1 applies DEC-F016-CR09's conditions to these rules (the decision record is not in this checkout;
the conditions are as the feedback quotes them): the **narrowest** rule; **every call logged**; the **security lead
reviews** the real-store rule before it is built; a person **tests it in sandbox before any live use**.

- Narrowest: the actions return no wording, number or author; each does only its listed transitions.
- Logged: the three actions log every call (`data-model.md` §1.7). RS-20, RS-21 and RS-23 to RS-26 only derive or
  refuse on ordinary writes, which the hub logs on its own doors; a write sent straight to the store and refused is
  recorded only by the store's auditing. **[Confirm]** how the real store records a refused write, and a refused action
  call when a plug-in rolls its transaction back (DEC-F022-05).
- **Proposed mechanism** (**[Confirm]**, DEC-F022-05): RS-20 as an access team per open version and never-approved
  position; RS-21 to RS-26 and the three actions as Dataverse custom APIs and synchronous plug-ins.

**Until RS-20 to RS-24 and RS-26 all exist in the real store**, the connector answers `unavailable`, with no store
call, outside simulated mode for **every read and write** of `srih_position`, `srih_positionversion` and
`srih_positionreturn` (draft reads and writes included, and searches and links that name a position) and for the three
actions; `srih_issueinteraction` is refused the same way until RS-25 exists. The refusal is removed only by a reviewed
change.
A mock is early warning only (P18; NFR-INT-11).

## 5. Contract and fault tests (FR-026)

For each new and changed operation (the three actions; create, update, change set, read, list, search, feed of the five
tables): a contract test in `tests/contract/record-store-f022-*.test.ts` and the five fault tests (`down`; `slow`,
10-second delay; `throttled`, HTTP 429; `bad_data`; `duplicate`) through `startConnectorHarness` and `setFault`, as
`tests/contract/record-store-f014-faults.test.ts` does (**Observed**). The same contract tests are listed for a person
to run in sandbox (`sandbox-handoff.md` at implement).

## 6. Certification checklist items added (GTE-INT-03)

RS-20 to RS-26 proven against the real store in sandbox by a person; the actions run as the user; no service identity
can write a version (tamper test by each listed identity); the security lead's review of each real-store rule is
recorded.
