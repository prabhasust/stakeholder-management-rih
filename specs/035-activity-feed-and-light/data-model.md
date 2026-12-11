# Data model — F-035 Activity feed and light social features (Phase 1)

**Ready for review.** F-035 adds **four tables** to the existing system of record (SYS-006; G2 note 3; DEC-F035-05 for
the fourth): `activity`, `follow`, `mention` and `noted-mark`. Each one is a schema change under ADR-F035-02 and
ADR-F035-03 and change request CR-F035-01 (F-005) and CR-F035-02 (F-006). Nothing is kept by the backend beyond F-006's
kept replies and F-013's cursor key. Every identifier below is spelled the same way in `plan.md`,
`contracts/activity-bff.openapi.yaml`, `contracts/activity-screens-ui.md` and `contracts/activity-answer-key.schema.json`.
Canonical names follow `packages/canonical-model/types.ts` (kebab-case table, `srih_` store name), as F-021's
`commitment-history` does.

## 1. Stored entities (new)

Common columns on every table (F-005 `common.schema.json`): `id`, `scope`, `sensitivity`, `owningTeam`, `state`,
`version`, `createdOn`, `modifiedOn`. For all four tables **scope and sensitivity are taken from the record** by the
store's `child-of` rule (`table-rules.ts`; FR-031 Proposal "a follow, mention or mark takes the scope and sensitivity of
its record"), never from a request body.

### 1.1 Activity entry (`activity`, store `srih_activities`) — append-only (RS-25)

One change of FR-003 to a person, organisation or issue, or the archive of a commitment (research R-01, R-02).

| Field | Type | Class | Rule |
|---|---|---|---|
| `recordTable` | `person` \| `organisation` \| `issue` \| `commitment` | general | The record the change is on |
| `record` | uuid | general | `child-of` parent: scope and sensitivity from it |
| `change` | `ChangeKind` (§2) | general | Required |
| `occurredOn` | date-time | general | The backend's time of the change (R-07); the pack's offset from T |
| `actor` | uuid (hub user) \| null | general-personal | From the validated token, never the body (R-13). Null = system entry (FR-028) |
| `actorName` | string ≤ 200 \| null | general-personal | The actor's name at the time (edge "author has left"); null for a system entry |
| `fieldNames` | string ≤ 400 (comma-separated canonical field names, ≤ 20) | general | `details-updated` (person, organisation only) and `text-updated` (issue) only. Never an `opinion` field (R-12); filtered at write and at read |
| `newValue` | string ≤ 100 \| null | general | Only: the new status code (`status-changed`), the new due date `YYYY-MM-DD` (`due-date-changed`) |
| `person` | uuid (hub user) \| null | general-personal | The owner added or removed (`owner-added`, `owner-removed`), the new responsible person (`owner-changed`) |
| `ownerRole` | `primary` \| `secondary` \| null | general | With `owner-added`, `owner-removed` |
| `relatedTable` | `organisation` \| `interaction` \| `person` \| null | general | The other record the entry names: organisation moved to; interaction confirmed; stakeholder linked to an issue |
| `related` | uuid \| null | general | Its id. An entry is listed only if the user may open it too (FR-008) |

Never stored: any value of a `sensitive` or `opinion` field, any subject, title or name other than `actorName` (record
and related names are read as the user at read time, so a renamed or hidden record is shown as it is now, or not at all).

Invariants:
- A-INV-1: no row is ever updated or deleted (RS-25; F-006 refuses `edit` and `delete` for every role, CR-F035-02 B).
- A-INV-2: `fieldNames` holds no `opinion` field; a change whose fields are all `opinion` writes no row (FR-003).
- A-INV-3: `newValue` holds only a status code or a date.

`id` is a uuid v5 of (`activity`, `record`, `change`, `revision`, `related`, `person`). It uses only values the change
itself fixes, never the time a door was called, so the same change sent again in a **new door call** (the first call
failed after some sets were written and the person, or capture confirmation, calls again) gives the same ids. `revision`
is the record revision the change creates (the `version` the record has after the change, read before the first set;
for `interaction-confirmed` it is the interaction's `version` once confirmed); for a capture confirmation it is the
capture id the confirmation already carries. `revision` is part of the id only; it is not a column. An entry set that is
written again reads its rows back and writes nothing twice, within one call and across calls. `occurredOn` stays a
column (the time of the change as saved) and is not in the id. Test: TS-14 (door fails after the entry sets, second call,
one set of entries).

### 1.2 Follow (`follow`, store `srih_follows`) — party-only (RS-26)

| Field | Type | Class | Rule |
|---|---|---|---|
| `id` | uuid v5 of (`follow`, follower, `recordTable`, `record`) | general | One row per user and record, ever (R-05) |
| `follower` | uuid (hub user) | general-personal | **Party column**. The caller, from the token |
| `recordTable` | `person` \| `organisation` \| `issue` | general | Commitments, interactions, risks and positions cannot be followed (FR-002) |
| `record` | uuid | general | `child-of` parent |
| `following` | boolean | general | `true` after "Follow", `false` after "Stop following" (R-06) |
| `since` | date-time | general | Set on each follow |
| `stoppedOn` | date-time \| null | general | Set on stop following; null while following |

### 1.3 Mention (`mention`, store `srih_mentions`) — party-only, append-only (RS-25, RS-26)

One row per colleague a mention **reached** (R-15). "Not sent" outcomes are in the F-006 access log only.

| Field | Type | Class | Rule |
|---|---|---|---|
| `id` | uuid v5 of (`mention`, author, recipient, `recordTable`, `record`, Canberra day of `sentOn`) | general | One notice per colleague per record per Canberra calendar day (FR-016; DEC-F035-11): a retry, a second tab or a second send the same day gives the same row; a mention of the same colleague on the same record on a later Canberra day is a new row |
| `mentionKey` | uuid v5 of (`mention`, author, `Idempotency-Key`) | general | The rows one send created share it. A colleague already reached the same day keeps the key of the first send |
| `author` | uuid (hub user) | general-personal | **Party column**. The caller |
| `authorName` | string ≤ 200 | general-personal | Name at sending (as `actorName`) |
| `recipient` | uuid (hub user) | general-personal | **Party column**. A colleague who might open the record at sending |
| `recordTable` | `person` \| `organisation` \| `issue` \| `commitment` | general | |
| `record` | uuid | general | `child-of` parent |
| `sentOn` | date-time | general | |

No free text, ever (Q2): the table has no text column.

### 1.4 Noted mark (`noted-mark`, store `srih_notedmarks`) — party-only (RS-26)

| Field | Type | Class | Rule |
|---|---|---|---|
| `id` | uuid v5 of (`noted`, notedBy, `itemKind`, `itemId`) | general | One mark per user and item (R-05) |
| `notedBy` | uuid (hub user) | general-personal | **Party column**. The caller |
| `itemAuthor` | uuid (hub user) \| null | general-personal | **Party column**. The item's actor (entry or history row) or the mention's author; null for a system entry, so only the noter sees it (FR-020) |
| `itemKind` | `ItemKind` (§3) | general | |
| `itemId` | uuid | general | The entry, history row, overdue item or mention row id |
| `recordTable` | as `mention` | general | |
| `record` | uuid | general | `child-of` parent |
| `noted` | boolean | general | `false` after the mark is taken away (R-06) |
| `notedOn` | date-time | general | Set on each mark |

### 1.5 Data classification register (D06; DC-02)

| Field / dataset | Class | Source | Stored where | Retention | Masked in logs | Shared with |
|---|---|---|---|---|---|---|
| `activity` (all fields above) | general; `actor`, `actorName`, `person` general-personal | the hub's own doors (R-02); pack | SYS-006 `srih_activities` | as the record (store default; NFR-DAT-01 change history ≥ 7 years) | ids only in the access log; no field values | nobody outside the hub (FR-022) |
| `follow` | general; `follower` general-personal | the user | SYS-006 `srih_follows` | as the record | ids only | nobody |
| `mention` | general; `author`, `authorName`, `recipient` general-personal | the user | SYS-006 `srih_mentions` | as the record | ids only | nobody (no Teams or mail, FR-017) |
| `noted-mark` | general; `notedBy`, `itemAuthor` general-personal | the user | SYS-006 `srih_notedmarks` | as the record | ids only | nobody |
| Feed views (§6) | general and general-personal only (FR-010) | worked out | not stored | — | — | the signed-in user only |
| Activity answer key | general; test only | generator | `data/synthetic/answer-key/activity-answer-key.json` | repository | — | never loaded by the hub or a mock |

DC-10 (find, correct and export a person's records, NFR-PRV-05): the four tables are listed for that procedure by
OI-F035-04 (`privacy-assessment.md`).

## 2. Change kinds (`ChangeKind`; FR-003)

| `change` | Record kinds | Names (fields used) | System entry? | Source |
|---|---|---|---|---|
| `created` | person, organisation, issue, commitment | — | no | `activity` (person, organisation, issue); `commitment-history` row with `fromValue` null (commitment) |
| `owner-added` | person, organisation | `person`, `ownerRole` | no | `activity` |
| `owner-removed` | person, organisation | `person`, `ownerRole` | no | `activity` |
| `moved-organisation` | person | `related` (organisation) | no | `activity` |
| `interaction-confirmed` | person, organisation | `related` (interaction: type and subject, read as the user) | no | `activity` (R-03) |
| `details-updated` | person, organisation | `fieldNames` (not `opinion`) | no | `activity` |
| `status-changed` | issue, commitment | `newValue` (issue: free text ≤ 50, shown as written; commitment: `open`, `in-progress`, `done`, `cancelled`) | no | `activity` (issue); `commitment-history` field `status` |
| `owner-changed` | issue, commitment | `person` | no | `activity` (issue); `commitment-history` field `owner` |
| `due-date-changed` | commitment | `newValue` | no | `commitment-history` field `due-date` |
| `text-updated` | issue | `fieldNames` ⊆ {`stateOfPlay`, `description`} | no | `activity` |
| `stakeholder-linked` | issue | `related` (person or organisation) | no | `activity` |
| `overdue` | commitment | — | **yes** | worked out: open (`open`, `in-progress`) and active, the day after `dueDate` (F-021 `due-state.ts`) |
| `archived` | person, organisation, issue, commitment | — | no | `activity` |

A soft-deleted record (`removal = soft-deleted`) gives **no** item, its earlier entries included (FR-009; edge case).
`details-updated` is for a person or an organisation only. An issue's title, type and category make no item, and
commitment `description`, `title` and other changes make no item (FR-003 is the list).

## 3. Feed item (worked out, never stored)

`ItemKind`: `change` (an `activity` row), `commitment-change` (a `commitment-history` row), `overdue` (worked out; its
`id` is uuid v5 of (`overdue`, commitment, `dueDate`)), `mention` (a `mention` row; for its author, one item per
`mentionKey`, whose `id` is the `mentionKey`).

| Field | Rule |
|---|---|
| `itemKind`, `id` | as above |
| `occurredOn` | the entry's `occurredOn`; the history row's `actedOn`; 00:00 Canberra on the day after `dueDate`; `sentOn` |
| `actor` | `{kind: "person", ref: HubUserRef}` with the name as it was; `{kind: "you"}` for the caller's own (FR-007); `{kind: "system"}` (FR-028) |
| `change` | `ChangeKind`, or null for a mention |
| `details` | per §2: `fieldNames` (never `opinion`), `newStatus`, `newDueDate`, `person` (`HubUserRef`), `ownerRole`, `related` (`{kind, id, name, path}` read as the user; for an interaction its `typeName` and `subject`) |
| `record` | `{kind, id, name, path}` — the record's current name, read as the user; `kind` is `person` \| `organisation` \| `issue` \| `commitment` |
| `sensitivity` | the **higher** of the record's and `related`'s levels (FR-011, Proposal); unreadable → most restrictive (P7) |
| `trust` | F-050 `TrustFacts` of the record, from the existing `buildTrustFacts` (`services/bff/src/records/trust-facts.ts:53`) — the same facts as on the record page (FR-004) |
| `reasons` | the filters it belongs to: any of `followed`, `owned`, `mentioned`, `sent` (§4) |
| `follow` | `{offered, following}`; `offered` only for person, organisation and issue records (FR-012); null otherwise |
| `mayNote` | true unless the caller is the actor or the author (FR-007, FR-019) |
| `myMark` | `{notedOn}` or null — the caller's own mark |
| `notedBy` | only for the item's actor or the mention's author: `[{colleague: HubUserRef, notedOn}]`, each a colleague who may **still** open the record (R-10; FR-020; G2 note 4); at most 50, oldest first; `[]` = "Not noted yet". Null for anyone else and for system entries (FR-020) |
| `mention` | for a mention to the caller: `{author: HubUserRef}`; for the caller's own send: `{recipients: [{colleague: HubUserRef, notedOn \| null}]}` — the colleagues it reached who may still open the record |

## 4. Sources, window, order and filters

- **Record set** (R-09): followed (`follow.following = true`, caller is `follower`) ∪ owned (current primary or secondary
  owner; `responsiblePerson` = caller for issues and commitments). Each record read as the user; only returned,
  non-soft-deleted records stay. At most 500 followed and 500 owned (`complete: false` beyond; DEC-F035-06).
- **Sources per page**: (1) `activity` where `record` in the set (`whereIn`, ≤ 100 ids per call); (2) `commitment-history`
  where `commitment` in the owned commitments; (3) `overdue` over owned commitments; (4) `mention` where `recipient` =
  caller; (5) `mention` where `author` = caller (grouped by `mentionKey`).
- **Window** (R-07): `occurredOn ≥` 00:00 Australia/Canberra on the date 30 days before the request's Canberra date.
- **Access per item** (FR-008): the item is listed only if the caller may open its record **and** its `related` record
  (both read as the user, in batches); an interaction must be `confirmed` and not removed; a draft, a capture item or an
  unconfirmed AI suggestion is never a source (FR-009).
- **Sort key** (R-08): `occurredOn` desc, then `savedOn` (store `createdOn`) desc, then `itemKind`, then `id`. Keyset
  cursor (F-013), page size 1 to 100, default 20.
- **Filters** (FR-005): `all` (sources 1 to 5, each item once), `followed` (1 to 3 over followed records), `owned` (1 to 3
  over owned records), `mentioned` (4). A record both followed and owned lists its items once under `all` and under each
  of `followed` and `owned` (edge case). Counts are not returned (FR-005: "any count … only over items the user may see";
  none is shown, **Proposal**).
- **Record activity** ("Activity" tab, FR-006): sources 1 (that record), 2 and 3 (that commitment); same window, order and
  access rules. Mentions are not listed there.

## 5. Lifecycles

```text
Follow:      (none) --follow--> following=true --stop following--> following=false --follow--> following=true (new since)
Noted mark:  (none) --mark--> noted=true --take away--> noted=false --mark--> noted=true (new notedOn)
Mention row: (none) --send (colleague may open)--> row   (never changed; never deleted)
Activity:    (none) --change in a change set--> row      (never changed; never deleted)
```

A follow kept while the user cannot open its record gives nothing on any surface; it comes back when access returns
(FR-013, Proposal; no change to the row).

## 6. Refusal reasons (domain; for tests and logs only, never shown) → problem

The problem schema is F-006's (`type`, `title`, `status`, `detail`, `requestId`, `field`); F-035 adds no problem type and
no property. The web picks its message from `type` and `field` (`activity-screens-ui.md` UI-07).

| Reason | When | Problem |
|---|---|---|
| `record_not_found` | the record (or item's record) is missing or the caller may not open it — one body | 404 `not_found` |
| `item_not_found` | an item id that is missing, outside the window, or whose record or related record the caller may not open — one body | 404 `not_found` |
| `not_followable` | a follow of a kind other than person, organisation, issue | contract: path `kind` enum → 400 `bad_request`, `field: kind` |
| `colleague_count` | 0 or more than 10 colleagues, or a colleague named twice | 400 `bad_request`, `field: colleagues` |
| `not_a_colleague` | a colleague id that is the caller, not an internal hub user, or unknown — one body | 400 `bad_request`, `field: colleagues` |
| `own_item` | a mark on the caller's own change or own mention | 400 `bad_request`, `field: item` |
| `not_allowed` | F-006 refuses the action (a role that may not view business records) | 403 `not_allowed` |
| `key_reused` | the same `Idempotency-Key` with a different body | 409 `conflict`, `field: Idempotency-Key` |
| store 412 | stale version on `following`/`noted` update after a retry race; the door reads again once, then answers the state | not returned (resolved inside the door) |

Mention outcomes are **not** refusals: `sendMention` answers 201 with `sent` and `notSent` lists (FR-016).

## 7. Views returned by the doors (not stored)

| View | Fields | Requirement |
|---|---|---|
| `FeedPage` | `items[]` (`FeedItem`, §3), `filter`, `windowStart`, `complete`, `nextCursor` | FR-001 to FR-011 |
| `RecordActivityPage` | as `FeedPage` without `filter` | FR-006 |
| `FollowingPage` | `records[]` (`{kind, id, name, path, sensitivity, since}`), `complete`, `nextCursor` | FR-014 |
| `RecordSocial` | `follow` (`{offered, following}`), `mayMention` | FR-012, FR-015 |
| `ColleagueList` | `colleagues[]` (`HubUserRef`, at most 20) | FR-015 |
| `FollowResult` | `following`, `since` or `stoppedOn` | FR-012 |
| `MentionResult` | `mentionKey`, `sent[]` (`HubUserRef`), `notSent[]` (`HubUserRef`) | FR-016 |
| `MarkResult` | `noted`, `notedOn` or null | FR-019 |

**Name mapping, contract ↔ store** (the only renames): `record.kind` `people`/`organisations`/`issues`/`commitments` in
paths ↔ `recordTable` `person`/`organisation`/`issue`/`commitment`; `actor` ↔ `actor` + `actorName`; `occurredOn` ↔
`actedOn` (commitment history) and `sentOn` (mention); `savedOn` ↔ `createdOn`.

## 8. Activity answer-key entry (test only; FR-030) — `contracts/activity-answer-key.schema.json`

One entry per (case, seeded user): `caseId` (`FEED-<FR-029 item>-<n>`), `seededUser`, and the expected `feeds` (per
filter: item ids in order, with each item's words, badge and link), `recordActivity` (per record), `following`,
`attempts` (each follow, stop, mention and mark: `done`, or refused with its problem `type` and `field`, or for a mention
the `sent` and `notSent` colleagues), `notedViews` (what the author and each other user sees), `neverSeen` (record ids,
field names, canaries), `backend` (`SYS-006`), `connectorTest` (the expected result of each CON-08 test that uses it) and
`notInMocks` (`true`: no item reaches the mail, Teams, SaaS, reporting or portal mocks). Never loaded by the hub or a mock
(FR-030).

## Sources used

As `plan.md` "Sources used".
