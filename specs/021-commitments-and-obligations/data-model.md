# Data model — F-021 Commitments and obligations (Phase 1)

**Ready for review.** F-021 adds **one table** (`commitment-history`), four fields on `commitment`, a fixed status
list, and a JSON value for the existing setting `commitment.reminders`. All of these go through CR-F021-01 (F-005) and
CR-F021-02 (F-006). It reuses F-005's `link`, `person`, `role` and `setting` tables, and the two existing
many-to-many relationships `consulted` and `informed` (**Observed**: `connectors/record-store/mapping.ts:418-419`).
Every identifier below is spelled the same way in `plan.md`, `contracts/commitment-bff.openapi.yaml`,
`contracts/commitment-reminders.md`, `contracts/commitment-screens-ui.md` and
`contracts/commitment-answer-key.schema.json`. Classes come from the F-005 schemas unless marked **new**.

## 1. Stored entities

### 1.1 Commitment (`commitment`, store `srih_commitment`). Source: FS 5.2; F-005 `commitment.schema.json`

| Field | Type | Class | F-021 rule |
|---|---|---|---|
| `id`, `version`, `createdOn`, `modifiedOn` | common | general | |
| `scope`, `sensitivity` | common | general | Set at create from what the user belongs to and is cleared for (FR-002; F-006 decides); never changed by F-021 (RS-13) |
| `responsiblePerson` | uuid → hub user | general-personal | The **owner** (FS-DM-08). Must pass the owner rule (§5 `owner_cannot_own`). "Own" rights follow it (F-006 `decide-action.ts:98`) |
| `state` | `active` \| `archived` | general | `archived` while `removal` is set |
| `removal` | `archived` \| `soft-deleted` \| null | general | **New** (CR-F021-01 A). The same field and meaning as F-016's interaction `removal` (ADR-F016-05, reused): which role's removal took the commitment out of view |
| `title` | string 1 to 200 | general | Required |
| `madeBy` | `client` \| `stakeholder` | general | Required |
| `description` | string ≤ 4,000 | sensitive | Optional; masked outside clearance (F-006 `hiddenFields`) |
| `dueDate` | date | general | **Required on create** (CR-F021-01 B; A-01) |
| `dueDateSetOn` | date | general | **New** (CR-F021-01 A). The Canberra date the current `dueDate` was set: at create, and on every change of `dueDate`. Reminder dates before it are never due (FR-014 "not made up"; R-04). Written by the backend only, never a request property |
| `status` | `CommitmentStatus` | general | **Changed** (CR-F021-01 B): an enum `open` \| `in-progress` \| `done` \| `cancelled`, required on create (was free text ≤ 50). "Overdue" is never stored (FR-007) |
| `closureNote` | string ≤ 4,000 | sensitive | Required when `status` becomes `done` (`closure_note_required`) or `cancelled` (the reason, `cancel_reason_required`; A-04 decided in R-09). Emptied on reopen; the earlier note stays in `commitment-history` |
| `closedBy` | uuid → hub user \| null | general-personal | **New** (CR-F021-01 A). Set when the status becomes `done` or `cancelled`, emptied on reopen |
| `closedOn` | date-time \| null | general | **New**, with `closedBy`. The timeline's "History" date for a Done commitment (FR-026) |
| `sourceInteraction` | uuid → interaction \| null | general | Optional. Must be an interaction the user may open, active and confirmed, when chosen (`source_not_openable`). Shown only while the viewer may open it and it is active (FR-028) |
| consulted | many-to-many `srih_commitment_consulted` → `person` (internal) | general-personal | Existing relationship. Each target is the internal person whose `hubUser` is the named hub user (R-06). 0 to 20 (**Proposal**, input limit) |
| informed | many-to-many `srih_commitment_informed` → `person` (internal) | general-personal | As consulted. 0 to 20 |

**Invariants**
- C-INV-1: `status ∈ {done, cancelled}` ⇔ `closureNote` non-empty ∧ `closedBy` ∧ `closedOn` set.
- C-INV-2: `removal` set ⇔ `state = archived`. A removed commitment takes no change except restore (`commitment_removed`).
- C-INV-3: no commitment, link, history row or association is ever deleted (BRU-10). Removing a name from consulted
  or informed disassociates it, and F-006's change log records it (FR-029).
- C-INV-4: `responsiblePerson` always passes the owner rule at the moment it is set (at create or by `changeCommitmentOwner`).

### 1.2 Commitment history (`commitment-history`, store `srih_commitmenthistory`). **New table** (ADR-F021-02; CR-F021-01 C)

One row per change of `dueDate`, `responsiblePerson` or `status`, written in the same change set as the change.

| Field | Type | Class | Rule |
|---|---|---|---|
| `id` | uuid | general | |
| `commitment` | uuid → commitment | general | Scope rule `child-of` the commitment (RS-02): the commitment's scope and sensitivity |
| `field` | `due-date` \| `owner` \| `status` | general | |
| `fromValue`, `toValue` | string ≤ 100 \| null | general | Date (`YYYY-MM-DD`), hub user id, or status value. `fromValue` is null on the create row |
| `closureNote` | string ≤ 4,000 \| null | sensitive | On a `status` row **to** `done` or `cancelled`: the note given. Kept for ever, so a reopen never loses it (FR-009). Masked whenever the commitment's `description` is hidden from the viewer (as F-023's B5 rule; OI-F021-06 for the real store) |
| `actedBy` | uuid → hub user | general-personal | |
| `actedOn` | date-time | general | |

Rows can be created and read, never updated or archived, by every identity (new mock rule **RS-22**; real store:
a security role with create and read only, OI-F021-03). F-006 class `business` (CR-F021-02 B). At most 200 rows are
shown per commitment (**Proposal**).

### 1.3 Link (`link`, `srih_link`). Reused unchanged. Source: FS 5.1, 5.2; F-005 `link.schema.json`

| Field | F-021 rule |
|---|---|
| `person` | A person the user may open (FR-025). External from the register, internal through the hub-wide internal scope (F-014 FR-023) |
| `artefact` | The commitment's id (`srih_commitment` is already in `x-artefact-tables`) |
| `role` | Exactly one role: side `stakeholder` for an external person, `client` for an internal person (`wrong_side_role`); active on a new link (`retired_value`) |
| `roleSource` | `user` |
| `linkType` | `commitment-party` (**Proposal**; existing free text ≤ 100) |
| `linkDate` | The Canberra date the link was made. Orders the header's fourth fact (FR-024) |
| `scope`, `sensitivity` | The commitment's (the mock's RS-03 keeps the stricter) |
| `state` | `active`; ending a link archives it (never deleted) |

At most 40 active links per commitment (**Proposal**, the F-016 limit, reused).

### 1.4 Setting `commitment.reminders` (`setting`, `srih_setting`). Existing row, **new value shape** (CR-F021-02 C)

`value` is JSON text (≤ 4,000 characters) checked against `contracts/reminder-schedule.schema.json`:

| Member | Type | Rule |
|---|---|---|
| `offsetsDays` | array of 0 to 10 distinct integers, each −60 to 0 | Days relative to the due date on which a reminder is due: −7 is "7 days before", 0 is "on the day" |
| `overdueEveryDays` | integer 1 to 28, or null | While open after the due date, a reminder is due every this many days, counted from the due date (D + n, D + 2n, …). Null means no overdue reminders |

Default (FS 5.4): `{"offsetsDays":[-7,-1,0],"overdueEveryDays":7}`. The pack seeds this value, replacing today's free
text (**Observed**: `"7 days before, 1 day before, on the day, then weekly while overdue"`, which no code reads). It is
written only by the hub administrator, through F-006's existing setting-change door with a validator for this key
(CR-F021-02 C; FR-013). F-034 builds the screen. A missing row, a value that is not JSON, or a value that breaks the
schema makes the schedule **unreadable** (§4).

## 2. Commitment lifecycle

```text
                 create (status open or in-progress; owner rule)
   (none) ─────────────────────────────────────────────▶ open ◀────────▶ in-progress
                                                          │  ▲              │  ▲
                       to done (closureNote required)     │  │ reopen       │  │ reopen
                       to cancelled (reason required)     ▼  │              ▼  │
                                                     done / cancelled  (closedBy, closedOn set; history row keeps note)

   any active state ── remove(kind) by a holder of kind's right in scope ──▶ removed (state archived, removal = kind,
                                                                             status kept)
   removed ── restore by a current holder of removal's right ──▶ active again, same status, links and history intact
```

| Transition | Who (F-006 decides; no F-021 code tests a role name) | Refusal reason (§5) |
|---|---|---|
| create | `create` on the proposed facts with the proposed owner as `responsiblePerson` (an Engager may create only what they own) | `not_allowed`; `owner_cannot_own` |
| update fields, due date, links, consulted, informed | `edit` (Engager own; S&E Lead and Data Steward in scope) | `not_allowed` |
| change status (including a board move, close, cancel, reopen) | `edit` | `not_allowed`; `closure_note_required`; `cancel_reason_required` |
| change owner | `edit`, then the owner rule on the named user | `not_allowed`; `owner_cannot_own` |
| soft delete / restore it | `delete` with condition `soft-delete` (held by `se_lead`), in scope | `not_allowed` |
| archive / restore it | `delete` with condition `archive` (held by `data_steward`), in scope | `not_allowed` |
| restore with the other kind's right | — | `not_allowed` (and not offered) |
| hard delete | nobody | `never_deleted` |

The removal conditions today decide interactions only and pass for any other table (**Observed**
`decide-action.ts:120-121`). CR-F021-02 A extends `removalAllowed` to `srih_commitment`, so the soft-delete right
cannot archive and the archive right cannot soft delete.

## 3. Worked-out values (never stored). One definition each, in `packages/commitment-rules/`

| Value | Rule | Module |
|---|---|---|
| `today` | The Canberra date (`Australia/Sydney`) of the request's instant | `canberra-date.ts` |
| `isOpen` | `status ∈ {open, in-progress}` and `state = active` | `due-state.ts` |
| `dueState` | `overdue` when open and `dueDate < today`; `due-soon` when open and `today ≤ dueDate ≤ today + 7`; else `none` (FR-012) | `due-state.ts` |
| `boardColumn` | `done` when `status = done`; `overdue` when `dueState = overdue`; `in-progress` when `status = in-progress`; `open` when `status = open`; `null` when `cancelled` (FR-019; the F-050 board column rule, adopted) | `board-column.ts` |
| `pinnedGroup` | `overdue` \| `due-soon` \| null, from `dueState` (FR-017) | `due-state.ts` |
| `dueThisWeek` | open, owned by the user, `dueDate` in the Monday-to-Sunday week holding `today` (FR-031; P-05 confirmed) | `due-state.ts` |
| reminders due on day X | §4 | `due-reminders.ts` |

## 4. Reminder (worked out, never stored; contract `contracts/commitment-reminders.md`)

For one asked date X (a Canberra date), schedule S and the current commitments:

1. If S is unreadable: **no reminder is due**, and the answer says `scheduleReadable: false`. The background service
   raises a support alert (FR-016).
2. For each commitment with `isOpen`, due date D and `dueDateSetOn` F, let k = X − D in days:
   - kind `due-in-days` (`days` = −k ≥ 2), `due-tomorrow` (k = −1) or `due-today` (k = 0) when k ∈ `offsetsDays`;
   - kind `overdue` when k > 0, `overdueEveryDays` = n is not null, and k mod n = 0;
   - otherwise nothing. Nothing is due when X < F (never made up).
3. Recipients: the owner for every kind, plus each informed user for kind `overdue` (FS-NOT-01). Consulted users
   never. Each recipient is kept only if F-006 lets that user open the commitment, decided with the user's current
   access (`accessOfNamedUser` + `mayOpen`). A user is listed once per reminder (owner and informed: once). A
   reminder whose recipients are all removed is not returned. `notRemindedCount` gives the number of named users left
   out, never who.
4. Content: `commitmentId`, `path` (`/my-commitments/<id>`) and `recipients` (hub user ids) always. Plus `kind`,
   `days`, `title` and `dueDate` **only when the commitment's sensitivity is `general`**; for `sensitive` and
   `restricted`, all four are null: the reminder carries only reference and link (G2 condition 1, narrowed by the
   security lead at plan gate feedback 1). Never description, closure note, links, people or stakeholder names (FR-015).
5. Order: by `dueDate`, then `commitmentId`. The same X with the same store state gives the same answer (FR-014).

## 5. Refusal reasons (domain; for tests and logs only, never shown) → problem type

Reused names, one definition each: `not_allowed`, `never_deleted`, `already_removed`, `not_removed`, `required`,
`not_on_list`, `retired_value`, `source_not_openable` (F-016 `data-model.md` §6), `owner_cannot_own`,
`wrong_side_role`, `record_not_found` (F-023 `risk-problems.ts`). The table gives each reason's use in F-021; the
ones marked **new** are first defined here:

| Reason | When | Problem |
|---|---|---|
| `owner_cannot_own` | named owner may not open the commitment or holds no `edit` on it as its owner (FR-005) | 400 `bad_request`, `field: owner` |
| `record_not_found` | a person to link, or a role, unknown or hidden; one body | 400 `bad_request`, `field: people` |
| `wrong_side_role`, `retired_value` | a role of the wrong side, or a retired role, on a new link | 400 `bad_request`, `field: people` |
| `source_not_openable` | a source interaction the user may not open, or removed | 400 `bad_request`, `field: sourceInteraction` |
| `never_deleted` | any `DELETE` (`deleteCommitment`) | 403 `not_allowed` |
| `already_removed` / `not_removed` | remove twice / restore an active commitment | 400 `bad_request`, `field: state` |
| `name_not_allowed` | a consulted or informed id that is not a hub user with an internal person row, or one who may not open the commitment; one body for both (FR-006) | 400 `bad_request`, `field: consulted` or `informed` |
| `closure_note_required` | status to `done` with an empty `closureNote` (FR-008) | 400 `bad_request`, `field: closureNote` |
| `cancel_reason_required` | status to `cancelled` with an empty `closureNote` (FR-008) | 400 `bad_request`, `field: closureNote` |
| `commitment_removed` | any change but restore of a removed commitment | 400 `bad_request`, `field: state` |
| `not_on_this_commitment` | a link id that is not an active link of `{id}`; one body with missing or hidden | 404 `not_found` |
| `required`, `not_on_list` (reused) | empty title, madeBy, owner, dueDate or status; madeBy or status off its list (including `overdue`) | 400 `bad_request`, field named |
| `bad_date` (**new**) | `dueDate` or a date filter (`dueFrom`, `dueTo`) that has the `YYYY-MM-DD` form but is not a real day (for example 2026-02-30), or `dueTo` before `dueFrom`. A value not in that form is refused by the contract's `format: date` check, with the same problem | 400 `bad_request`, field named |
| store 412 | stale `If-Match` | 412 `conflict` |

Problem types are F-006's list (`services/bff/src/api/problem.ts`). F-021 adds none.

## 6. Views returned by the doors (not stored)

| View | Fields | Requirement |
|---|---|---|
| `CommitmentRow` | `id`, `title`, `madeBy`, `owner` (`HubUserRef`), `dueDate`, `status`, `dueState`, `pinnedGroup`, `boardColumn`, `sensitivity` | FR-017, FR-019 |
| `CommitmentPage` | `rows[]`, `pageSize`, `total`, `groupTotals` (`overdue`, `dueSoon`), `complete`, `nextCursor` | FR-017, FR-021 |
| `CommitmentBoard` | `columns[4]` (`{column, rows[] ≤ 25, total}`), `complete` | FR-019, FR-021 |
| `CommitmentRecordView` | `id`, `version`, `title`, `madeBy`, `description`, `dueDate`, `status`, `dueState`, `closureNote`, `closed` (`{by, on}` or null), `owner`, `consulted[]`, `informed[]` (`HubUserRef`, only users the viewer may open), `people[]` (`{linkId, person, role, linkDate}`), `madeTo` (§7), `source` (`{id, subject, occurredAt}` or null), `history[]`, `counts` (`people`, `history`), `sensitivity`, `removal`, `maskedFields[]` (`description`, `closureNote`, `historyClosureNote`), `actions` | FR-023 to FR-029 |
| `CommitmentActions` | `mayEdit`, `mayChangeStatus`, `mayChangeOwner`, `maySoftDelete`, `mayArchive`, `mayRestore`, `moveTargets[]` (`open`, `in-progress`, `done`; never `overdue`) | FR-020, FR-011 |
| `MyCommitmentsSummary` | `dueThisWeek` (count), `dueSoon[]` (≤ 5 rows: overdue first, then due soon, by due date), `dueSoonTotal`, `mayOpenList` | FR-031 |
| `RemovedCommitmentPage` | `items[]` (`{id, title, dueDate, removal, removedOn}`), `nextCursor` | FR-011 |
| `WriteResult` | F-014's (`id`, `version`) | writes |

## 7. The header's fourth fact (`madeTo`)

`{state: "named", person: {id, displayName}, more: n}` with the first linked **external** person the viewer may
open, by `linkDate` then `link.id`, and `n` = the other external people the viewer may open; `{state: "hidden"}` when
the commitment has active external links and the viewer may open none of them (decided by F-016's `hasHiddenLinks`
store check, ADR-F016-09, reused); `{state: "none"}` when it has no active external link (FR-024; A-05).

## 8. Commitment answer-key entry (test only; FR-033). `contracts/commitment-answer-key.schema.json`

One entry per (case, seeded user): `caseId` (`COM-…` from FR-032), `seededUser`, and the expected `list`
(rows by pinned group and order per filter), `board` (column of each case, totals), `page` (header facts, sections,
counts, masked fields), `registerLists` (person and organisation lists, timeline entries and groups), `home` (count,
card rows, tile), `writes` (each attempt of FR-033 with `allowed` or the §5 reason), `reminders` (per schedule
configuration and date T−1 to T+21: `commitmentId`, `kind` and `days` (both null above general), `recipients`, `titleShown`), `backends`
(`SYS-006` and the expected result of each connector test that uses it). Never loaded by the hub or a mock.

## 9. Name mapping, contract ↔ store

`owner` ↔ `responsiblePerson`; `consulted` / `informed` ↔ the relationships, resolved hub user ↔ internal person
(`person.hubUser`); `closed.by` / `closed.on` ↔ `closedBy` / `closedOn`; `history[].field` values ↔
`commitment-history.field`; `history[].fromValue` / `toValue` ↔ the stored values, except for `field = owner`:
the store holds a hub user id (class general), and the view shows that user's display name, or "Hidden" when the
viewer may not open that user's internal person record (class general-personal in the view); `people[]` ↔ active
links. The 413 reply of the write doors comes from the backend's body limit for commitment writes (20,000
characters, CR-F021-07), not from the store. Every other field has the same name everywhere.

## Sources used

As `plan.md` "Sources used".
