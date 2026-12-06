# Data model — F-016 Interaction history (Phase 1)

**Ready for review.** F-016 adds **no table**. It uses F-005's `interaction`, `link`, `topic`, `setting` and `role`
tables (canonical names from `packages/canonical-model/types.ts`, **Observed**), adds one optional interaction
field (`removal`) and replaces the `interactionType` enum by a code checked against a setting (CR-F016-01 parts A
and B; ADR-F016-03, ADR-F016-05). Every identifier below is spelled the same way in `plan.md`,
`contracts/interaction-bff.openapi.yaml`, `contracts/timeline-building-block.md` and
`contracts/interaction-screens-ui.md`. Data classes come from the F-005 schemas unless marked.

## 1. Stored entities

### 1.1 Interaction (`interaction`, store `srih_interaction`) — Source: FS 5.2; F-005 `interaction.schema.json`

| Field | Type | Class | F-016 rule |
|---|---|---|---|
| `id`, `version`, `scope`, `sensitivity`, `responsiblePerson`, `createdOn`, `modifiedOn` | common | general (`responsiblePerson` general-personal) | `responsiblePerson` = the **owner** (FS-DM-08): the creating user, never changed by F-016. `scope` and `sensitivity` set at create, never changed (RS-13; FR-013) |
| `state` | `active` \| `archived` | general | `archived` while `removal` is set (§2) |
| `removal` | `archived` \| `soft-deleted` \| null | general | **New, optional** (CR-F016-01 B; ADR-F016-05). Which removal took the interaction out of view; it is the record of the acting role (archive = SRIH Data Steward's right, soft delete = SRIH S&E Lead's right, FS 2.2). Null when `state` is `active` |
| `interactionType` | string, pattern `^[a-z][a-z0-9-]{0,49}$` | general | **Changed** (CR-F016-01 A): a type **code** from the setting `interaction.types` (§1.5), no longer a fixed enum. Required. Must be an active type on create and on a change of type (`retired_value`) |
| `occurredAt` | date-time | general | Required. "Upcoming" when later than the current time (§3) |
| `subject` | string ≤ 200 | general | Required |
| `summary`, `decisions`, `outcomes` | string ≤ 4,000 | sensitive | Shown only within scope and clearance (FR-016). `summary` is searched by the keyword filter (§4) |
| `notes`, `stakeholderViews` | string ≤ 4,000 | **opinion**, secured | Column profile only; `null` and listed in `maskedFields` otherwise (RS-10; F-006 `hiddenFields`). Never in a timeline entry, filter, message or log (FR-016) |
| `sentiment` | enum or null | opinion | Not read, set or shown by F-016 (A-07) |
| `status` | `draft` \| `confirmed` | general | `draft` at create; `confirmed` only by `confirmInteraction` (§2) |
| `sourceType` | `email` \| `calendar-event` \| `document` \| null | general | Existing string ≤ 50; F-016 uses these three values (R-12) |
| `sourceLink` | string ≤ 2,000 | general | Message id (CON-02), event id (CON-03) or `driveId/itemId` (CON-05). Never shown raw; `SourceView` only |
| topics | many-to-many `srih_interaction_topic` → `topic` | general | Existing relationship (`mapping.ts:408`); read by `listRelated`, written by `associate`/`disassociate` (CR-F016-01 D). 0 to 10 per interaction (**Proposal**) |

### 1.2 Link (`link`, `srih_link`) — Source: FS 5.1, 5.2; F-005 `link.schema.json`

| Field | F-016 rule |
|---|---|
| `person` | A person the user may open (FR-015). External people from the register; internal people through the hub-wide internal scope (F-014 FR-023) |
| `artefact` | The interaction's id |
| `role` | One role per link (RS-04): side `stakeholder` for an external person, `client` for an internal person; active on a new link (`retired_value`) |
| `roleSource` | `user` (F-016 writes only by hand) |
| `linkType` | `attendee` (F-016 default; existing free text) |
| `linkDate` | The interaction's `occurredAt` date (**Proposal**, FR-015); changed with it |
| `scope`, `sensitivity` | The interaction's (FR-015 **Proposal**; the mock's RS-03 takes the stricter, which is the same here because the person's is never stricter than a record the user is allowed to link — **Inferred**, tested TS-12) |
| `state` | `active`; a person removed from an interaction has their link **archived** in the same change set, never deleted (BRU-10) |

One person may hold several links (roles) on one interaction (FS-DM-03, FS-DM-04). At most 40 active links per
interaction (**Proposal**, input limit).

### 1.3 Topic (`topic`, `srih_topic`) — reference row; written by `hub_administrator` only (F-006 class configuration)

`name` (≤ 200), `parent`, `active`. Administered through F-014's reference-value doors with the new list id `topic`
(CR-F016-03 B). A retired topic (`active: false`) is not offered and is refused on a new choice (`retired_value`);
interactions that hold it keep, show and filter by it (FR-027, BRU-09).

### 1.4 Role (`role`, `srih_role`) — reused unchanged (F-014 list `role`)

### 1.5 Setting `interaction.types` (`setting`, `srih_setting`) — **new setting row**, written by `hub_administrator` only

`value` is a JSON array (≤ 4,000 characters, so at most 40 types) of:

| Member | Type | Rule |
|---|---|---|
| `code` | string, pattern as `interactionType` | Unique; never changed once used |
| `name` | string ≤ 60 | Shown to users ("Informal talk") |
| `internalOnly` | boolean | FS-DM-02: an interaction of this type may be confirmed with no external person |
| `active` | boolean | `false` = retired: not offered for a new choice, still shown and filterable |

Seeded value: the six defaults `meeting` "Meeting", `email` "Email", `call` "Call", `briefing` "Briefing",
`workshop` "Workshop", `informal` "Informal talk", none internal only, all active; plus the pack's cases (an internal
only type, a retired type; FR-031 items 1 and 9). Changed through F-006's existing setting-change door
(CR-F016-02 E adds its validator). It replaces the unused `interaction.internalOnlyTypes` (R-07).

## 2. Interaction lifecycle

```text
            create (owner = creator)                confirm (owner only; FR-021 rules met)
  (none) ─────────────────────────────▶ draft ─────────────────────────────────────────▶ confirmed
                                          │  update (owner only)                          │ update (FR-014 right; FR-021 still met;
                                          │                                               │         stays confirmed, never back to draft)
                                          ▼                                               ▼
                        remove(kind) by the owner, if the owner holds kind's right   remove(kind) by a holder of kind's right in scope
                                          │                                               │
                                          ▼                                               ▼
                               removed: state = archived, removal = archived | soft-deleted (status kept)
                                          │ restore by a current holder of removal's right (a draft: its owner only)
                                          ▼
                               back to state = active, removal = null, same status, links and topics intact
```

| Transition | Who (F-006 decides; no F-016 code tests a role name) | Refusal reason (§6) |
|---|---|---|
| create | `create` on business in a scope the user holds; level within clearance | `not_allowed` |
| update a draft | its owner only (draft rule, CR-F016-02 A) | as missing (404) |
| update a confirmed | `edit`: Engager own; Relationship Owner own or `owned-stakeholder-link`; S&E Lead and Data Steward in scope | `not_allowed`; `confirm_rule_*` if FR-021 would break |
| confirm | the owner only, and `edit` on it | `not_owner` (others see 404 for a draft) ; `confirm_rule_*` |
| soft delete / restore it | `delete` with condition `soft-delete` (held by `se_lead`), in scope | `not_allowed` |
| archive / restore it | `delete` with condition `archive` (held by `data_steward`), in scope | `not_allowed` |
| restore with the other kind's right | — | `not_allowed` (and not offered) |
| hard delete | nobody | `never_deleted` |

**Invariants**
- I-INV-1: a `confirmed` interaction has every active link with a role, ≥ 1 internal-person link, and ≥ 1
  external-person link unless its type is `internalOnly` (FR-021; RS-05 in the mock). Checked on confirm and on every
  change of a confirmed interaction.
- I-INV-2: `removal` is set if and only if `state = archived`.
- I-INV-3: a draft is never read, counted or decided for anyone but its `responsiblePerson` (CR-F016-02 A).
- I-INV-4: `status` never goes from `confirmed` to `draft`.
- I-INV-5: no interaction and no link is ever deleted.

**Acting role (G2 condition 2)**: the removal kind is the record of the acting role, because each kind belongs to
exactly one role's right (FS 2.2); who and when are in the change history. A person who later loses that role
cannot restore (they no longer hold the right); any current holder of it whose scope covers the interaction can.

## 3. Timeline entry (worked out, never stored)

| Field | Rule |
|---|---|
| `kind` | entry kind id: `interaction` here; later kinds add their own (`commitment`, F-021) |
| `id` | the record id |
| `group` | `overdue` \| `upcoming` \| `history`, from the kind (§5). Interactions: `upcoming` when `occurredAt` > now, else `history`; never `overdue` (Q1) |
| `systemEntry` | boolean, from the kind; `false` for interactions (Q3) |
| `date`, `hasTime` | `occurredAt` (shown "27 Nov 2026" and "9:00 am" Canberra time) |
| `type` | `{code, name, retired}` from `interaction.types` |
| `subject` | |
| `status` | `{word, tone}`: "Draft" / "Confirmed" (icon + word) |
| `people` | `{id, displayName, organisationName, roles: [{id, name, retired}]}`: people the user may open, on links the user may open, each once with a chip per role; `organisationName` is the name on the entry's date (R-05) |
| `summary` | the summary, or `null` when masked or out of the user's clearance; the screen shows at most two lines |
| `source` | `null` or `{sourceType}` (source icon) |
| `path` | the record page path (`/interactions/<id>`) |

**Sort key**: `(groupRank, dateKey, subjectKey, id)`; `groupRank` overdue 0, upcoming 1, history 2; `dateKey`
ascending for overdue and upcoming, descending for history; `subjectKey` = subject case-folded ascending; then id
ascending (R-02).

## 4. Timeline filters (`TimelineFilters`)

| Filter | Meaning (an entry is shown only when it meets every chosen filter) |
|---|---|
| `from`, `to` | `occurredAt` date in the range, Canberra days, inclusive |
| `type` | `interactionType` = code |
| `role` | the interaction has at least one link **the user may open** with that role (FS-DM-05 read over visible links). The store's `hasRole` narrows the query; the backend then keeps only entries with a visible link in that role, so a hidden link never makes an entry match (no inference of a hidden role) |
| `topic` | the interaction holds that topic |
| `person` | the interaction has a link **the user may open** to that person (a person id the user may open; else `bad_request` naming `person`, one body for hidden and missing). `linkedPersonIn` narrows; the backend re-checks over visible links |

| `owner` | `responsiblePerson` = that hub user |
| `q` | case-insensitive text in `subject` or `summary` (≤ 100 characters; a masked `summary` is never searched, RS-10) |

Post-filters (`role`, `person`) can leave a store page short; the kind then reads further store pages, at most 3 per
door call, and the cursor carries on from the last key read, so paging stays exact (R-02) and the store-call budget
holds (R-15).

A kind that does not support a chosen filter contributes no entries while it is set (FR-003). **Filter choices**
(`TimelineFilterChoices`) are worked out over the entries the user may open on that timeline only: types, roles
(on visible links), topics, people (visible), owners; at most 1,000 entries are scanned and `complete: false` says so
(**Assumption**; the Local pack's largest timeline is far below it).

## 5. Entry kinds (backend registry, `services/bff/src/timeline/entry-kinds.ts`)

`TimelineEntryKind`: `id`; `recordTypes` (`person`, `organisation`, …) it contributes to; `supportedFilters`; and
`page(request, subjectPeople, afterKey, limit) → entries` returning up to `limit` entries after the key, worked out
**only** through F-006 reads as the user. A kind says each entry's `group` and `systemEntry`. F-016 registers
`interaction`. The building block's tests register a test-only `commitment` kind over the pack's commitments
(`overdue` = due before now and not done; `upcoming` = due later; Story 8).

## 6. Refusal reasons (domain; for tests and logs only, never shown) → problem type

| Reason | When | Problem |
|---|---|---|
| `not_allowed` | F-006 refuses the action (create, edit, delete with the condition) | 403 `not_allowed` |
| `not_owner` | confirm of a confirmed-visible record by a non-owner (a draft of another user is 404). The owner check comes before the state check, so a non-owner confirming an already confirmed interaction gets this 403 and learns nothing about its status (G3 item 4) | 403 `not_allowed` |
| `already_confirmed` | the **owner** confirms an interaction that is already confirmed (never reached by a non-owner: `not_owner` wins) | 400 `bad_request` |
| `confirm_rule_role_missing` | a link with no role | 400 `bad_request`, `field: people` |
| `confirm_rule_no_internal` | no internal-person link | 400 `bad_request`, `field: people` |
| `confirm_rule_no_external` | no external-person link and the type is not internal only | 400 `bad_request`, `field: people` |
| `required` | `interactionType`, `occurredAt` or `subject` empty | 400 `bad_request`, field named |
| `not_on_list` | a type code or topic id not on its list | 400 `bad_request`, field named |
| `retired_value` | a retired type, topic or role on a new choice | 400 `bad_request`, field named |
| `role_side_mismatch` | a stakeholder-side role on an internal person or the reverse | 400 `bad_request`, `field: people` |
| `person_not_found` | a person id unknown **or** not openable by the user (one body) | 400 `bad_request`, `field: people` |
| `source_not_openable` | a chosen source the user cannot open now | 400 `bad_request`, `field: source` |
| `already_removed` / `not_removed` | remove twice / restore an active record | 400 `bad_request` |
| `never_deleted` | any hard-delete request | 403 `not_allowed` |
| store 412 | stale `If-Match` | 412 `conflict` |

Source outcomes (`SourceView.outcome`, 200 replies, not problems): `opened`, `source_not_yours`, `source_gone`,
`source_unavailable`, `no_source` (R-12). A missing or hidden **interaction** is 404 `not_found` (one body).

Problem types are F-006's list (`specs/006-access-model/contracts/access-bff.openapi.yaml`); F-016 adds none.

## 7. Views returned by the doors (not stored)

| View | Fields | Requirement |
|---|---|---|
| `TimelinePage` | `entries[]` (`TimelineEntry`), `nextCursor`, `rollUpComplete` (organisations) | FR-001 to FR-012 |
| `TimelineFilterChoices` | `types[]`, `roles[]`, `topics[]`, `people[]` (`{id, displayName}`), `owners[]` (`HubUserRef`), `complete` | FR-012 |
| `InteractionView` | `id`, `version`, `type`, `occurredAt`, `subject`, `status`, `owner` (`HubUserRef`), `sensitivity`, `removal`, `fields` (`summary`, `notes`, `decisions`, `outcomes`, `stakeholderViews`; `null` when masked), `maskedFields[]`, `topics[]` (`ReferenceValueRef`), `people[]` (as the entry, plus `links[]`: `{linkId, roleId}` for editing), `source` (`{sourceType}` or null), `allowedActions`, `interactionActions` (`mayEdit`, `mayConfirm`, `maySoftDelete`, `mayArchive`, `mayRestore`, `followUpPlaces[]`) | FR-013 to FR-025, FR-035 |
| `RemovedInteractionPage` | `items[]` (`{id, subject, occurredAt, type, removal, removedOn}`), `nextCursor` | FR-035 |
| `SourceView` | `outcome`, and when `opened`: `sourceType`, `title`, `date`, `fromName` (email) or `organiserName` (event) or `documentType` (document), `openUrl` (the system's own link or null); `ownerName` for `source_not_yours` | FR-023 |
| `SourceDocumentPage` | `documents[]` (`{sourceLink, fileName, documentType, date}`), `complete` | FR-024 |
| `WriteResult` | F-014's (`id`, `version`) | writes |

**Name mapping, contract ↔ store** (the only renames): `type` (view) ↔ `interactionType` (code, resolved to
`{code, name, retired}`); `owner` ↔ `responsiblePerson`; `removal` ↔ `removal` with `state`; `people` ↔ active
links grouped by `person`; `topics` ↔ `srih_interaction_topic`; `source` / `SourceView` ↔ `sourceType` +
`sourceLink`; `removedOn` ↔ `modifiedOn` of a removed interaction (a removed interaction cannot be changed, so its
last change is the removal). Every other field has the same name everywhere.

`followUpPlaces[]` lists the action places (`add-commitment`, `add-issue`, `add-risk`) that a later feature has
filled **and** whose record the user may create (FR-025); empty in F-016.

## 8. Interaction answer-key entry (test only; FR-032) — `contracts/interaction-answer-key.schema.json`

One entry per (case, seeded user): `caseId` (`INT-<FR-031 item>-<n>`), `seededUser`, and the expected
`timelines` (per person and organisation: entries by group and order, people and role chips), `filters` (per
planned combination), `draftsSeen`, `confirmations`, `writes` (form inputs and outcomes, retry, conflict),
`removals` (archive, soft delete, restore outcomes and where the interaction does and does not appear after),
`sources` (View source outcomes), `masked` (fields masked for that user), `backends` (`SYS-006`; `SYS-002`, `SYS-021`
or `SYS-004` for item 11) with each connector test's expected result. Never loaded by the hub or a mock.

## Sources used

As `plan.md` "Sources used".
