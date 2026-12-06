# Data model — F-014 Stakeholder register and organisation structure (Phase 1)

**Ready for review.** F-014 adds **no table**. It uses F-005's tables (canonical names from
`packages/canonical-model/schemas/*.schema.json`, **Observed**), adds two optional organisation fields by CR-F014-01
part D, and defines the **views** the register doors return. Every identifier below is spelled the same way in
`plan.md` and `contracts/register-bff.openapi.yaml`. Data classes come from the F-005 schemas.

**Class `security` (the change history).** F-005 classes the store's change history `security`; the approved
`data-classification-privacy-standard.md` v2.4.0 ("Handling by class") shows that class in the UI to compliance
reviewers only. So no business view carries a `security` value (DEC-F014-13, option (b)), and F-014 has **no door**
that returns the raw history (plan feedback 2 item 1: the compliance reviewer's history read is designed with F-006
by the feature named under OI-F014-08). FR-012's and FR-025's "audited" is proved at the connector level by the CON-08
history-values contract test, read as the audit call context (CR-F014-01 part B; TS-15, TS-25, TS-28). The values
(`changes: { field, earlier, new }[]`) are filled only for that context (`AuditCallContext`, never given to a user
route; mock rule RS-19); a user's history entry stays F-006's `ChangeHistoryEntry` (action, user, time; no values)
(plan feedback 3; TS-44). FR-012, FR-021 and Story 3 sc. 9 are met for business users from the
relationship assignments (§1.3, ended assignments with their dates) and from the organisation's stored earlier name
(§1.2), each at its own class. The conflict between the standard and those requirements, and the other option (a
business projection of the history at its own classes), is OI-F014-08 for the compliance owner (G02), who may later
choose (a) by change request. F-005's audit is not changed.

## 1. Stored entities (F-005, reused)

### 1.1 Person (`contact`) — Source: FS 5.2; F-005 `person.schema.json`

| Field | Type | Class | F-014 rule |
|---|---|---|---|
| `id`, `version`, `state` (`active` \| `archived`), `scope`, `sensitivity`, `responsiblePerson` | common | general | `scope` and `sensitivity` set at create, never changed here (RS-13). `responsiblePerson` = current primary owner (FR-013) or, for an internal person, the paired hub user |
| `givenName`, `familyName`, `fullName` (read only) | string | general-personal | `familyName` required (FR-007) |
| `organisation` | uuid → `account` | general | The organisation **or unit** record (A-08). Never returned raw: mapped by `visible-organisation.ts` (§4) |
| `positionTitle`, `branch`, `workEmail`, `workPhone` | string | general-personal | Searchable (FR-001; CR-F014-05 part B) |
| `personType` | `external` \| `internal` | general | `internal` refused to every user write (CR-F014-04; FR-011) |
| `personStatus` | `active` \| `moved` \| `left` | general | Status chip and filter (A-03) |
| `source`, `verified` | string, boolean | general | `verified: false` → "Unverified" badge (FR-024). A record created through the register doors gets `verified: true`, `source: hub` (FR-024 "records created by hand are not flagged"); the doors never set `verified: false` |
| `hubUser` | uuid | general-personal | Internal people only; one per hub user (RS-06) |

No role field; no government, financial, health or personal-contact field (FR-007; D2).

### 1.2 Organisation (`account`) — Source: FS 5.2; F-005 `organisation.schema.json`

| Field | Type | Class | F-014 rule |
|---|---|---|---|
| common fields | as 1.1 | | as 1.1 |
| `name` | string ≤ 200 | public | Required; audited in the raw change history (class `security`) |
| `earlierName`, `nameChangedOn` | string ≤ 200, date | public, general | **New, optional** (CR-F014-01 part D, ADR-F014-06; DEC-F014-13). Set in the same write as a rename: the name before it and the date (Canberra time). Shows FR-021's earlier name and date to business users at the name's own class. Only the latest rename is held, so business users see only the latest rename; earlier renames stay in the raw change history (**Assumption**, most restrictive; listed in the approver's assumed defaults, G3 pack §5, under plan feedback 2 item 4) |
| `group` | uuid → `srih_stakeholdergroup` | general | Required on create in the register (FR-007); retired value refused on new choice (RS-07) |
| `parentOrganisation` | uuid → `account` | general | Hierarchy (FR-018). Never returned raw (§4). A move that would make the organisation its own ancestor is refused `would_make_own_ancestor` (FR-019) |
| `organisationType` | string (category row id) | general | Value from the "Organisation type" category list (DEC-F014-05) |
| `status` | string (category row id) | general | Value from the "Organisation status" category list (DEC-F014-05) |
| `source`, `verified` | string, boolean | general | **New, optional** (CR-F014-01 part D) |

### 1.3 Relationship assignment (`srih_relationshipassignment`) — Source: FS 5.2; F-005

`stakeholder` (organisation or person), `internalUser` (hub user id), `assignmentType` (`primary-owner` \|
`secondary`; `steward` is F-031's), `start`, `end`. Class general-personal. Ended assignments are what business users
see as owner history (`OwnersSection.ended`: who, start, end), meeting FR-012 "ended assignments ... visible on the
record as history" and Story 3 sc. 9 at this table's own class (DEC-F014-13).

**States** (per assignment): `current` (`end` empty) → `ended` (`end` set). Never deleted (FR-012).

**Invariants** (FR-012 to FR-014):
- A-INV-1: at most one `current` `primary-owner` per stakeholder at any moment. Kept by the change set of
  ADR-F014-02, serialised on the stakeholder's `version`.
- A-INV-2: `stakeholder.responsiblePerson` = `internalUser` of its current `primary-owner` assignment, when one exists.
- A-INV-3: no assignment of any type on a person with `personType = internal`.
- A-INV-4: the primary owner is ended only by naming another (`primary_owner_required` otherwise).

### 1.4 Link (`srih_link`) — read only here

`person`, `artefact` (interaction, issue, position, commitment, risk, document), `linkType`, `role`
(`srih_role`), `roleSource`, `linkDate`. Roles seen and linked lists read links through F-006's `listRecords` as the
user (R-08).

### 1.5 Reference rows (configuration class; F-006: written by `hub_administrator` only)

| List id (contract `list`) | Table | Retire flag |
|---|---|---|
| `stakeholder-group` | `srih_stakeholdergroup` | `active` |
| `role` | `srih_role` | `active` |
| `category` | `srih_category` (not under the two parents below) | `active` |
| `organisation-type` | `srih_category` under parent "Organisation type" | `active` |
| `organisation-status` | `srih_category` under parent "Organisation status" | `active` |

A retired value (`active: false`) is not offered for a new choice and is refused on create or on a change to that
field (`retired_value`); records and links that hold it keep it and show it (FR-026, BRU-09).

## 2. Directory → internal person (FR-023; R-06)

| Internal person field | From CON-01 user | Note |
|---|---|---|
| `givenName`, `familyName` | `givenName`, `surname` | |
| `positionTitle` | `jobTitle` | |
| `workEmail` | `mail` | |
| `workPhone` | `businessPhones[0]` | CR-F014-02 |
| `branch` | `department` | CR-F014-02; the unit as text (**Proposal**) |
| `hubUser`, `responsiblePerson` | `id` | the pair (FS-DM-09) |
| `personType` / `scope` / `sensitivity` / `source` / `verified` | fixed `internal` / `hub-wide` / `general` / `directory` / `true` | G2 decision 1 |
| `organisation` | none | the client is not a stakeholder organisation (**Proposal**) |

Sync outcome per account: `written` (an upsert keyed on `hubUser`) or `failed` (written again on the next run;
nothing removed). An account that leaves is not changed here (F-031).

Seed population (DEC-F014-15): the records seed holds one external person per government-cast person and no
internal person of its own. The client-staff cast entries become internal people only as this sync's output on the
identity seed, exactly one per hub user account (F-009's membership record), upserted by `hubUser`. Government simulated mailboxes, accounts in no hub group and leavers get no internal person from this feature.

## 3. Views returned by the register doors (not stored)

| View | Fields | Requirement |
|---|---|---|
| `HubUserRef` | `id`, `displayName` | owners |
| `OrganisationRef` | `id`, `name` — the nearest organisation the user may open, or `null` | FR-020 |
| `ReferenceValueRef` | `id`, `name`, `retired` | FR-026 (a retired value still shows) |
| `StakeholderCard` | `id`, `kind` (`person` \| `organisation`), `displayName`, `positionTitle` (person), `organisation` (`OrganisationRef`), `personStatus` (person) or `organisationStatus` (`ReferenceValueRef`, organisation), `lastContact` (date or `null`), `primaryOwner` (`HubUserRef` or `null`), `sensitivity`, `archived`, `unverified`, `personType`, `hubUser` (internal people only, the paired hub user's id for the owner picker, UI-05) | FR-001, FR-005, FR-014, FR-012 |
| `OwnersSection` | `primary` (`OwnerAssignment` or `null`), `secondary[]`, `ended[]`; omitted for an internal person | FR-012, FR-014 |
| `OwnerAssignment` | `assignmentId`, `version`, `user` (`HubUserRef`), `assignmentType`, `start`, `end` | FR-012 |
| `RoleSeen` | `roleId`, `roleName`, `retired`, `count`, `lastDate` | FR-016 |
| `LinkedRecord` | `id`, `table`, `title`, `status` (stored, commitments/issues/risks), `documentType` and `documentDate` (documents), `date` | FR-003 |
| `PersonRecordView` | `id`, `version`, `displayName`, `organisation` (`OrganisationRef`), `sensitivity`, `archived`, `unverified`, `details` (`givenName`, `familyName`, `positionTitle`, `branch`, `workEmail`, `workPhone`, `personType`, `personStatus`), `maskedFields`, `owners` (absent for an internal person), `responsiblePerson` (internal only), `rolesSeen[]`, `linked` (`commitments`, `issues`, `risks`, `documents`, `more`), `allowedActions`, `registerActions` | FR-003, FR-016 |
| `OrganisationRecordView` | `id`, `version`, `displayName`, `sensitivity`, `archived`, `unverified`, `details` (`name`, `earlierName`, `nameChangedOn`, `group`, `parent` (`OrganisationRef`), `organisationType`, `organisationStatus`), `maskedFields`, `owners`, `lastContact`, `linked` (over the people of the organisation and its visible units, A-06), `rollUpComplete`, `allowedActions`, `registerActions`; no `rolesSeen` | FR-004, FR-021 |
| `TreeView` | `focus` id; `ancestors[]` (`OrganisationRef`, top first, visible only, adjacent); `descendants` (nested `TreeNode`: `id`, `name`, `children[]`, visible only); `truncated` (visible descendants left out to keep the cap). At most 500 nodes in total, filled breadth first from the focus | FR-018, FR-020 |
| `DuplicateMatch` | `id`, `kind`, `displayName`, `reason` (`same-work-email` \| `same-name-and-organisation` \| `same-organisation-name`) | FR-008 |
| `ReferenceValue` | `id`, `list`, `name`, `active` | FR-026 |

**Name mapping, contract ↔ store** (the only renames): `organisationStatus` ↔ `account.status`; `parent` (view) and
`parentOrganisation` (request) ↔ `account.parentOrganisation`; `primaryOwner` (request) ↔ the `primary-owner`
assignment's `internalUser` and the stakeholder's `responsiblePerson`; `archived` ↔ `state = archived`;
`unverified` ↔ `verified = false`. The path parameter `kind` is plural (`people`, `organisations`, as path nouns,
API-04); the body and card field `kind` is singular (`person`, `organisation`); `people` ↔ `person` ↔ `contact`,
`organisations` ↔ `organisation` ↔ `account`. Every other field has the same name in the store, the views and the
contract.

`registerActions` (booleans the screen uses to show buttons; every door decides again): `mayEdit`,
`mayChangePrimaryOwner`, `mayChangeSecondaryOwners`, `mayArchive`, `mayConfirm`, `mayMove`. Each is read from F-006
(`decideAction`, `ROLE_RIGHTS`, `grantHeld`); none tests a role name.

## 4. `visible-organisation.ts` — the one place organisation references are shown (FR-020, FR-008)

- `nearestVisible(orgId, user)`: if the user may open `orgId`, it; else the nearest organisation above it the user
  may open (from `listAbove` as the user, R-07); else `null`.
- `visibleTop(orgId, user)`: the visible ancestor with no visible ancestor of its own, or `orgId`'s nearest visible
  self when none is above it (Terms "top organisation").
- Used by every register view and, through CR-F014-05 part A, by F-013's generic doors. No raw
  `parentOrganisation` or `organisation` id leaves the backend.
- `requestedOrganisation(orgId, user)`: **every organisation id taken from a request** (`DuplicateCheckRequest.organisation`,
  `PersonCreate.organisation`, `PersonChange.organisation`, `OrganisationCreate.parentOrganisation`,
  `OrganisationChange.parentOrganisation`, the `listStakeholders` `organisation` filter) is first read **as the user**
  (one F-006 read, the same store call whether the id is hidden, missing or visible). A hidden id is treated exactly
  like an unknown id; the result is `found` (the visible row) or `unknown`. No hierarchy query is ever run on an
  `unknown` id. Effects:
  - duplicate check: `unknown` → no "same organisation" matching (work-email matching only), and a reply identical
    to the reply for an unknown id;
  - create and update person: `unknown` → 400 `bad_request` naming `organisation`, one body for hidden and missing
    (`organisation_not_found`);
  - create and move organisation: `unknown` → 400 naming `parentOrganisation`, one body for hidden and missing;
  - list filter: `unknown` → an empty page.
- If the store's hierarchy queries are not available (CR-F014-01: refused in non-simulated modes until OI-F014-01 is
  confirmed), `nearestVisible` gives `null` for a reference the user may not open (reveals nothing), and every door
  that calls `listAbove` or `listUnder` answers 503 with the standard body: the tree and duplicate doors, and (plan
  feedback 2 item 3) the organisation page's roll-up (`getOrganisationRecord`, after the organisation itself is found
  as the user), `listOrganisationPeople` (likewise) and the `listStakeholders` `organisation` filter (whatever the
  id, before it is read). None of them answers with a page that leaves units' people out.

## 5. Refusal reasons (domain; for tests and logs only, never shown) → problem type

| Reason | When | Problem |
|---|---|---|
| `directory_owned` | any user write to an internal person (CR-F014-04) | 403 `not_allowed` |
| `primary_owner_by_scope_only` | a primary-owner change, **or a create naming anyone but the creating user as primary owner** (DEC-F014-12), by a user without an `edit` grant on `business` with condition `any` (R-03). Refuses SRIH Engager and SRIH Relationship Owner alike; they become primary owner only by naming themselves or no one | 403 `not_allowed` |
| `owner_cannot_open` | named owner may not open the stakeholder (FR-015) | 400 `bad_request`, `field: owner` |
| `organisation_not_found` | an organisation or parent id from a request that is unknown **or** that the user may not open (§4; one body for both) | 400 `bad_request`, `field: organisation` or `parentOrganisation` |
| `primary_owner_required` | ending the primary without naming another | 400 `bad_request`, `field: owner` |
| `would_make_own_ancestor` | move under itself or a descendant (FR-019) | 400 `bad_request`, `field: parentOrganisation` |
| `retired_value` | a retired reference value on a new choice | 400 `bad_request`, field named |
| `confirm_not_allowed` | confirm by a user F-006 does not allow: `approve` with grant condition `unverified-stakeholder` (held only by SRIH Data Steward) plus `edit` on the record (FR-025; CR-F014-06 part A). No role name is tested in F-014 code | 403 `not_allowed` |
| `archive_not_allowed` | archive without F-006 `delete` | 403 `not_allowed` |
| store 412 | stale version | 412 `conflict` |

Problem types are F-006's list (`access-bff.openapi.yaml`, with CR-F013-02); F-014 adds none.

## 6. Register answer-key entry (test only; FR-031) — `contracts/register-answer-key.schema.json`

One entry per (case, seeded user): `caseId` (`REG-<item>-<n>`, FR-030 item number), `seededUser`, and the expected
`search`, `list`, `rolesSeen`, `record` (linked lists, last contact), `tree`, `duplicate`, `owners`, `history` (the
audited values the CON-08 history-values contract test expects; no door returns them), `archive`, `unverified`, `internalPerson`, `backends` (`SYS-006`, `SYS-001`) with each connector test's expected
result. Never loaded by the hub or a mock (FR-031).

## 7. Settings

None new. Page size reuses F-013's `records.listPageSize` (DEC-F013-08).

## Sources used

As `plan.md` "Sources used".
