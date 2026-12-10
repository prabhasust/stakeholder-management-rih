# Data model — F-023 Risk and escalation register (Phase 1)

**Status**: Ready for review (Proposal for G3). Source: spec FR-001 to FR-031; FS 5.2 @ Functional Specification v1.5;
`research.md` R-01 to R-14. Identifiers here are spelled exactly as in `contracts/risk-bff.openapi.yaml`,
`contracts/risk-settings.schema.json`, `contracts/escalation-event.md` and `plan.md`.

## 1. Stored entities

### 1.1 Risk (`srih_risk`, canonical `risk`) — existing (F-005), changed by CR-F023-01 part A

| Field | Type | Class | Rule |
|---|---|---|---|
| `title` | text ≤ 200 | general | required (FR-001) |
| `category` | uuid → `srih_category` under parent "Risk category" | general | required at create; active value only on a new choice (RS-07). The 18 existing placeholder risks hold none, so views return `category: null` (**Observed** `hub-records.ts`) |
| `description` | text ≤ 4,000 | sensitive | may be empty |
| `actions` | text ≤ 4,000 | sensitive | may be empty |
| `likelihood`, `consequence` | integer 1 to 5 | general | required |
| `rating` | integer 1 to 25, read-only | general | `likelihood × consequence`, worked out by the store (RS-20; R-02); never in a request |
| `status` | `open` \| `closed` | general | `open` at create; `closed` only through `closeRisk` |
| `escalated` | boolean | general | `true` only through `escalateRisk`; `false` through `clearRiskEscalation` |
| `escalatedTo` | **changed**: `elt` \| `board` (was uuid user lookup) | **general** (was general-personal) | set with `escalated`; emptied by a clear (the history keeps the level) |
| `escalatedBy` | **new**: uuid → hub user | general-personal | who set the current flag; emptied by a clear |
| `escalatedOn` | date-time | general | when the current flag was set; emptied by a clear |
| `responsiblePerson` | uuid → hub user | general-personal | the risk owner (FS-DM-08); required |
| `scope`, `sensitivity` | common | general | from creation (FR-002; RS-01); changed only by F-049's scope change |
| `state` | `active` \| `archived` | general | `archived` = soft-deleted or archived (DEC-F023-04) |
| `version` | text, read-only | general | `If-Match` on every change |

**Invariants**:
- R-INV-1: `rating = likelihood × consequence` after every save (store rule; TS-05).
- R-INV-2: `escalated = true` ⇒ `status = open` and `state = active`. Close and archive are refused while escalated
  (`escalated_cannot_close`, `escalated_cannot_archive`); escalate is refused when closed or archived (`closed_cannot_escalate`).
- R-INV-3: each change of `escalated` or `escalatedTo` is in one change set with its `risk-escalation` row (and, for
  a set, its `escalation-event` row), serialised on the risk's `version` (ADR-F023-04).

### 1.2 Link (`srih_link`) — existing, unchanged

`person`, `artefact` (= the risk id), `role`, `roleSource` (`user`), `linkDate`. Scope rule `link-stricter` (RS-03); one
role whose side matches the person's type (RS-04; external → `stakeholder`, internal → `client`); retired role refused on
a new link (RS-07). Ending a link archives it (RS-12). Adding and ending are decided by F-006 `edit` on the risk alone;
a link is ended only when its `artefact` is the risk in the path. Source: FS-DM-01, FS-DM-04, decision D2.

### 1.3 Risk escalation (`srih_riskescalation`, canonical `risk-escalation`) — **new** (ADR-F023-03, CR-F023-01 part C)

Scope rule `child-of` risk (RS-02). Create and read only, for everyone (RS-21).

| Field | Type | Class | Rule |
|---|---|---|---|
| `risk` | uuid → `srih_risk` | general | required |
| `entryType` | `set` \| `clear` | general | required |
| `level` | `elt` \| `board` | general | the level set, or the level cleared |
| `actedBy` | uuid → hub user | general-personal | who set or cleared |
| `actedOn` | date-time | general | when |
| `note` | text 1 to 2,000 | sensitive | required for `clear`; absent for `set`. The backend returns `null` and names `note` in `maskedFields` whenever `risk.description` is hidden from the user |

### 1.4 Escalation event (`srih_escalationevent`, canonical `escalation-event`) — **new** (ADR-F023-04, CR-F023-01 part C)

Scope rule `child-of` risk (RS-02). Create and read only (RS-21). Id = UUID v5 of (risk id, risk version read)
(`escalation-ids.ts`). Read by F-032 (`contracts/escalation-event.md`).

| Field | Type | Class | Rule |
|---|---|---|---|
| `risk` | uuid → `srih_risk` | general | the risk's reference |
| `riskTitle` | text ≤ 200 | general | the title at the moment of escalation |
| `riskRating` | integer 1 to 25 | general | the rating at that moment |
| `level` | `elt` \| `board` | general | |
| `flaggedBy` | uuid → hub user | general-personal | |
| `flaggedOn` | date-time | general | same instant as `risk.escalatedOn` |
| `recipients` | JSON text: list of 0 to 50 hub user ids | general-personal | contacts of the level who may open the risk (FR-013) |
| `notNotifiedCount` | integer 0 to 50 | general | contacts left out because they may not open the risk, or are no longer hub users (FR-014) |

No description, actions, category, likelihood, consequence or links (FR-013, Story 3 sc. 5).

### 1.5 Risk relation (`srih_riskrelation`, canonical `risk-relation`) — **new** (ADR-F023-05, CR-F023-01 part D)

Scope rule `child-of` risk (RS-02).

| Field | Type | Class | Rule |
|---|---|---|---|
| `risk` | uuid → `srih_risk` | general | |
| `relatedTable` | `srih_issue` \| `srih_interaction` | general | |
| `relatedRecord` | uuid | general | read as the user before the row is made; hidden = unknown |

Ending = archive (RS-12). Adding and ending are decided by F-006 `edit` on the risk alone; a relation is ended only when
its `risk` is the risk in the path. One active relation per (risk, related record): a second is refused `already_related`.

### 1.6 Reference rows and settings (configuration class; written by `hub_administrator` only)

| Id | Table / key | Value |
|---|---|---|
| Risk categories | `srih_category` rows under the top-level row "Risk category" | `name`, `active` (retired = `false`); read by `getRiskSettings`; left out of F-014's `category` list (CR-F023-05) |
| `risks.matrix` | `srih_setting` | `RiskMatrix` JSON (`contracts/risk-settings.schema.json`): `bands[]` (`id`, `name`, `colourLevel`), `cells[25]` (`likelihood`, `consequence`, `band` or `null`) |
| `risks.escalationContacts.elt` | `srih_setting` | `EscalationContactList` JSON: `contacts[]`, 0 to 50 hub user ids |
| `risks.escalationContacts.board` | `srih_setting` | as above |

Setting rows are `hub-wide`, `general` (scope rule `reference`). A missing `risks.matrix` row gives every cell "No band
set" (fail closed: no colour, nothing guessed; P7), `getRiskSettings` returns `matrix: null`, and the register and form
show UI-06 M-20. A missing contacts row = an empty list.

## 2. Values used in more than one place (one spelling)

| Concept | Values | Shown as |
|---|---|---|
| `RiskStatus` | `open`, `closed` | "Open", "Closed" |
| `EscalationLevel` | `elt`, `board` | "ELT", "Board" |
| `ColourLevel` | `green`, `amber`, `red` | the band's word; colour from `color.status.good`, `color.status.cooling`, `color.status.risk` |
| `EscalationEntryType` | `set`, `clear` | "Escalated to …", "Escalation cleared" |
| `RelatedTable` | contract: `issue`, `interaction`; stored in `relatedTable`: `srih_issue`, `srih_interaction` (mapping below) | "Issue", "Interaction" |
| Band of a cell with none | `band: null` | "No band set", neutral card colour |

## 3. Views returned by the risk doors (not stored)

| View | Fields | Requirement |
|---|---|---|
| `HubUserRef` | `id`, `displayName` (F-014's) | owner, who |
| `RatingBand` | `id`, `name`, `colourLevel` — or `null` when the cell has no band | FR-004 |
| `RiskRow` | `id`, `title`, `rating`, `band` (`RatingBand` or `null`), `likelihood`, `consequence`, `status`, `owner` (`HubUserRef`), `escalation` (`EscalationState` or `null`), `sensitivity`, `archived` | FR-020 |
| `EscalationState` | `level`, `by` (`HubUserRef`), `on` | FR-010 |
| `RiskPage` | `rows[]`, `pageSize`, `total`, `complete`, `nextCursor` (absent on the last page) | FR-020; R-11 |
| `MatrixCell` | `likelihood`, `consequence`, `count`, `band` (`RatingBand` or `null`) | FR-020, FR-031 |
| `RiskMatrixView` | `cells[25]` (likelihood 1 to 5 across, consequence 1 to 5 up), `total`, `complete` | FR-020 |
| `EscalationEntry` | `entryType`, `level`, `by` (`HubUserRef`), `on`, `note` (string, or `null` when masked or `set`) | FR-011 |
| `RoleRef` | `id`, `name`, `retired`, `side` (`stakeholder` \| `client`) | FR-015 |
| `LinkedPerson` | `linkId`, `version`, `person` (`id`, `displayName`), `role` (`RoleRef`) | FR-015 |
| `RelatedRecord` | `relationId`, `version`, `table`, `id`, `title`, `status` | FR-016 |
| `RiskRecordView` | `id`, `version`, `title`, `category` (`ReferenceValueRef`), `description`, `actions`, `likelihood`, `consequence`, `rating`, `band`, `status`, `owner`, `escalation`, `sensitivity`, `archived`, `maskedFields[]`, `people[]`, `related[]`, `history[]`, `counts` (`people`, `issues`, `interactions`, `history`: each the number in the list, visible records only), `complete` (`false` when a list read was cut off at 200), `riskActions` | FR-008 |
| `riskActions` | booleans `mayEdit`, `mayChangeOwner`, `mayClose`, `mayEscalate`, `mayClear`, `mayArchive`, `mayLink`; each from F-006 plus §5 rules; every door decides again | FR-008 |
| `EscalationResult` | `changed` (boolean), `risk` (`RiskRecordView`), `notified` (number), `notNotifiedCount`, `noContactsSet` (boolean) | FR-013, FR-014 |
| `RiskSettingsView` | `matrix` (`RiskMatrix` or `null`), `matrixVersion` (or `null`), `categories[]` (`ReferenceValueRef`: active and retired), `roles[]` (`RoleRef`: active and retired), `levels` (`elt`, `board`) | FR-004, FR-015, FR-023 |
| `EscalationContactsView` | `level`, `contacts[]` (`HubUserRef`), `version` (or `null`) — hub administrator only | FR-023 |

`ReferenceValueRef`, `HubUserRef`, `Problem`, `Cursor` are reused from F-014, F-006 and F-013 by `$ref`.

**Name mapping, contract ↔ store** (the only renames): `owner` ↔ `responsiblePerson`; `escalation.level` ↔
`escalatedTo`; `escalation.by` ↔ `escalatedBy`; `escalation.on` ↔ `escalatedOn`; `archived` ↔ `state = archived`;
`RelatedRecord.table` / `RelationRequest.table` `issue` ↔ `relatedTable` `srih_issue`, `interaction` ↔
`srih_interaction` (mapped in `risk-relations.ts`).

## 4. Filters (`listRisks`, `getRiskMatrix`)

`owner` (hub user id), `status` (`open` default, `closed`, `all`), `escalated` (boolean), `level` (matches only
`escalated = true`), `category`, `band` (band id or `none`), `role` (role id; R-11), `q` (keyword, 2 to 100 characters,
title only, matched by the backend over the risks read), `likelihood` and
`consequence` (both or neither: one cell), `includeArchived` (boolean, default false). Every value is worked out over
risks the user may open; a filter value naming a hidden or unknown record gives an empty result, never a 403 or 404
that differs (FR-019).

## 5. Refusal reasons (domain; for tests and logs only, never shown) → problem type

| Reason | When | Problem |
|---|---|---|
| `owner_cannot_own` | named owner may not open the risk, or holds no `edit` on it as its owner (FR-007) | 400 `bad_request`, `field: owner` |
| `escalation_not_allowed` | escalate or clear by a user who is neither the owner nor holds F-006 `approve` `risk-escalation` (FR-010, FR-011; CR-F023-02) | 403 `not_allowed` |
| `closed_cannot_escalate` | escalate a closed or archived risk | 400 `bad_request`, `field: level` |
| `escalated_cannot_close` | close an escalated risk | 400 `bad_request`, `field: status` |
| `escalated_cannot_archive` | archive an escalated risk | 400 `bad_request`, `field: state` |
| `note_required` | clear with an empty note | 400 `bad_request`, `field: note` |
| `not_escalated` | clear a risk that is not escalated | 400 `bad_request`, `field: escalated` |
| `retired_value` | retired category or role on a new choice (existing F-014 reason) | 400, field named |
| `wrong_side_role` | role side does not match the person type | 400 `bad_request`, `field: role` |
| `record_not_found` | link or relation to a person, issue or interaction that is unknown **or** hidden (one body) | 400 `bad_request`, `field: person` or `record` |
| `not_on_this_risk` | ending a link or relation that is missing, hidden, already ended, or on another record | 404 `not_found` (the one body) |
| `risk_archived` | update, owner change, close, archive, or adding or ending a link or relation on an archived risk | 400 `bad_request`, `field: state` |
| `already_related` | a second active relation to the same record, or a second active link for the same person and role | 400 `bad_request`, field named |
| `matrix_invalid` | a band without one of the three colour levels, a cell naming an unknown band, not exactly 25 distinct cells | 400 `bad_request`, field named |
| `contact_not_hub_user` | a contact id that is not a hub user | 400 `bad_request`, `field: contacts` |
| F-006 refusals | `view`, `create`, `edit`, `delete` refused | 403 `not_allowed` / 404 `not_found` as F-006 |
| store 412 | stale version | 412 `conflict` |
| store `timeout` on a write | | 503 `outcome_unknown` (F-014 mapping) |

Problem kinds are F-006's list; F-023 adds none. Reasons are added to `services/bff/src/api/risk-problems.ts` beside
F-014's `register-problems.ts` (one map per feature, as F-014 did).

## 6. Risk answer-key entry (test only; FR-027) — `contracts/risk-answer-key.schema.json`

One entry per (case, seeded user): `caseId` (`RSK-<item>-<n>` with the FR-026 item number, or a named risk id such as
`RSK-ESC-ELT`), `seededUser`, and the expected `register` (ids in order per filter), `matrix` (25 counts per filter and
configuration), `cells` (band and colour level per configuration), `ratings`, `page` (header facts, people, related,
history as seen), `outcomes` (each attempt: `allowed` or the refusal reason of §5), `events` (recipients,
`notNotifiedCount`), `validation`, `backends` (`SYS-006` and each connector test's expected result). Never loaded by
the hub or a mock (FR-027).

## 7. State transitions

```text
            create (status open)
                 |
                 v
   +---------- OPEN, not escalated <---------------------------+
   |   escalate(level) |                       clear(note)      |
   |                   v                                         |
   |        OPEN, escalated(level) --escalate(other level)--> OPEN, escalated(other)
   |              | close / archive: refused                       |
   | close         \______________________________ clear(note) ____/
   v
 CLOSED (escalate refused)        archive (S&E Lead or Data Steward, not escalated) -> ARCHIVED (any status)
```

Same-level escalate on an escalated risk with the current version: no change, no row, no event (`changed: false`,
`notified: 0`, `notNotifiedCount: 0`, `noContactsSet: false`). A stale version is 412 before this is looked at. A clear
empties `escalatedTo`, `escalatedBy` and `escalatedOn`.

## Sources used

As `plan.md` "Sources used".
