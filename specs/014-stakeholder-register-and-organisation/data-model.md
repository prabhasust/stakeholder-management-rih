# Data model — F-014 Stakeholder register and organisation structure (Phase 1)

**Ready for review.** F-014 adds **no table**. It uses F-005's tables (canonical names from
`packages/canonical-model/schemas/*.schema.json`, **Observed**), adds two optional organisation fields by CR-F014-01
part D, and defines the **views** the register doors return. Every identifier below is spelled the same way in
`plan.md` and `contracts/register-bff.openapi.yaml`. Data classes come from the F-005 schemas.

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
| `source`, `verified` | string, boolean | general | `verified: false` → "Unverified" badge (FR-024) |
| `hubUser` | uuid | general-personal | Internal people only; one per hub user (RS-06) |

No role field; no government, financial, health or personal-contact field (FR-007; D2).

### 1.2 Organisation (`account`) — Source: FS 5.2; F-005 `organisation.schema.json`

| Field | Type | Class | F-014 rule |
|---|---|---|---|
| common fields | as 1.1 | | as 1.1 |
| `name` | string ≤ 200 | public | Required; audited (rename history, FR-021) |
| `group` | uuid → `srih_stakeholdergroup` | general | Required on create in the register (FR-007); retired value refused on new choice (RS-07) |
| `parentOrganisation` | uuid → `account` | general | Hierarchy (FR-018). Never returned raw (§4). A move that would make the organisation its own ancestor is refused `would_make_own_ancestor` (FR-019) |
| `organisationType` | string (category row id) | general | Value from the "Organisation type" category list (DEC-F014-05) |
| `status` | string (category row id) | general | Value from the "Organisation status" category list (DEC-F014-05) |
| `source`, `verified` | string, boolean | general | **New, optional** (CR-F014-01 part D) |

### 1.3 Relationship assignment (`srih_relationshipassignment`) — Source: FS 5.2; F-005

`stakeholder` (organisation or person), `internalUser` (hub user id), `assignmentType` (`primary-owner` \|
`secondary`; `steward` is F-031's), `start`, `end`. Class general-personal.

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

Sync outcome per account: `created`, `updated`, `unchanged`, `failed` (kept for the next run; nothing removed). An
account that leaves is not changed here (F-031).

## 3. Views returned by the register doors (not stored)

| View | Fields | Requirement |
|---|---|---|
| `HubUserRef` | `id`, `displayName` | owners, history |
| `OrganisationRef` | `id`, `name` — the nearest organisation the user may open, or `null` | FR-020 |
| `StakeholderCard` | `id`, `kind` (`person` \| `organisation`), `displayName`, `positionTitle` (person), `organisation` (`OrganisationRef`), `status` (`ReferenceValueRef` or person status), `lastContact` (date or `null`), `primaryOwner` (`HubUserRef` or `null`), `sensitivity`, `archived`, `unverified`, `personType` | FR-001, FR-005, FR-014 |
| `OwnersSection` | `primary` (`OwnerAssignment` or `null`), `secondary[]`, `ended[]`; omitted for an internal person | FR-012, FR-014 |
| `OwnerAssignment` | `assignmentId`, `user` (`HubUserRef`), `assignmentType`, `start`, `end` | FR-012 |
| `RoleSeen` | `roleId`, `roleName`, `retired`, `count`, `lastDate` | FR-016 |
| `LinkedRecord` | `id`, `table`, `title`, `status` (stored, commitments/issues/risks), `documentType` and `documentDate` (documents), `date` | FR-003 |
| `PersonRecordView` | `id`, `version`, `kind`, header (`displayName`, `positionTitle`, `organisation`, `status`, `sensitivity`, `archived`, `unverified`), `details`, `owners`, `rolesSeen[]`, `linked` (`commitments`, `issues`, `risks`, `documents`), `responsiblePerson` (internal only), `allowedActions`, `registerActions` | FR-003, FR-016 |
| `OrganisationRecordView` | as person minus `rolesSeen`; plus `parent` (`OrganisationRef`), `group`, `organisationType`, `lastContact`; linked lists over the people of the organisation and its visible units (A-06) | FR-004 |
| `TreeView` | `focus` id; `ancestors[]` (`OrganisationRef`, top first, visible only, adjacent); `descendants` (nested `TreeNode`: `id`, `name`, `children[]`, visible only) | FR-018, FR-020 |
| `HistoryEntry` | `at`, `by` (`HubUserRef`), `change` (`created` \| `primary-owner-changed` \| `renamed` \| `moved` \| `confirmed` \| `archived`), `earlier`, `new` (text or ref) | FR-012, FR-021, FR-025 |
| `DuplicateMatch` | `id`, `kind`, `displayName`, `reason` (`same-work-email` \| `same-name-and-organisation` \| `same-organisation-name`) | FR-008 |
| `ReferenceValue` | `id`, `list`, `name`, `active` | FR-026 |

`registerActions` (booleans the screen uses to show buttons; every door decides again): `mayChangePrimaryOwner`,
`mayChangeSecondaryOwners`, `mayArchive`, `mayConfirm`, `mayMove`.

## 4. `visible-organisation.ts` — the one place organisation references are shown (FR-020, FR-008)

- `nearestVisible(orgId, user)`: if the user may open `orgId`, it; else the nearest organisation above it the user
  may open (from `listAbove` as the user, R-07); else `null`.
- `visibleTop(orgId, user)`: the visible ancestor with no visible ancestor of its own, or `orgId`'s nearest visible
  self when none is above it (Terms "top organisation").
- Used by every register view and, through CR-F014-05 part A, by F-013's generic doors. No raw
  `parentOrganisation` or `organisation` id leaves the backend.

## 5. Refusal reasons (domain; for tests and logs only, never shown) → problem type

| Reason | When | Problem |
|---|---|---|
| `directory_owned` | any user write to an internal person (CR-F014-04) | 403 `not_allowed` |
| `primary_owner_by_scope_only` | primary-owner change by a user without an `any` edit grant (R-03) | 403 `not_allowed` |
| `engager_names_self_only` | create naming another primary owner without an `any` create grant (F-006 `own`) | 403 `not_allowed` |
| `owner_cannot_open` | named owner may not open the stakeholder (FR-015) | 400 `bad_request`, `field: owner` |
| `primary_owner_required` | ending the primary without naming another | 400 `bad_request`, `field: owner` |
| `would_make_own_ancestor` | move under itself or a descendant (FR-019) | 400 `bad_request`, `field: parentOrganisation` |
| `retired_value` | a retired reference value on a new choice | 400 `bad_request`, field named |
| `steward_only` | confirm by a user without `data_steward` (FR-025) | 403 `not_allowed` |
| `archive_not_allowed` | archive without F-006 `delete` | 403 `not_allowed` |
| store 412 | stale version | 412 `conflict` |

Problem types are F-006's list (`access-bff.openapi.yaml`, with CR-F013-02); F-014 adds none.

## 6. Register answer-key entry (test only; FR-031) — `contracts/register-answer-key.schema.json`

One entry per (case, seeded user): `caseId` (`REG-<item>-<n>`, FR-030 item number), `seededUser`, and the expected
`search`, `list`, `rolesSeen`, `record` (linked lists, last contact), `tree`, `duplicate`, `owners` and `history`,
`archive`, `unverified`, `internalPerson`, `backends` (`SYS-006`, `SYS-001`) with each connector test's expected
result. Never loaded by the hub or a mock (FR-031).

## 7. Settings

None new. Page size reuses F-013's `records.listPageSize` (DEC-F013-08).

## Sources used

As `plan.md` "Sources used".
