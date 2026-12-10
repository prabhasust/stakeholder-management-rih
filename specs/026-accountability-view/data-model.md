# Data model — F-026 Accountability view

**Ready for review.** F-026 adds **no table, column, setting or stored value** (spec A-05). Everything below is either
read from existing F-005 tables or worked out per request in the backend-for-frontend. The same identifiers are used,
spelled the same way, in `plan.md`, this file and `contracts/accountability-bff.openapi.yaml`.

## 1. What is read (existing tables, read as the signed-in user through F-006)

| Table (F-005) | Fields read | Why |
|---|---|---|
| `issue` (`srih_issue`) | `title`, `status`, `responsiblePerson`, `scope`, `sensitivity`, `state` | row, open rule (§3), owner, access facts |
| `commitment` (`srih_commitment`) | `title`, `dueDate`, `status`, `responsiblePerson`, `removal`, `scope`, `sensitivity`, `state` | row, F-021 rules, owner, access facts |
| `risk` (`srih_risk`) | `title`, `status`, `responsiblePerson`, `scope`, `sensitivity`, `state` | row, open rule, owner, access facts |
| `link` (`srih_link`) | `person`, `artefact`, `role` | stakeholder and role filters |
| `person` | id, `organisation`, name fields (`fullName`, `givenName`, `familyName`), `hubUser`, `personType` | stakeholder filter; owner names from internal people (F-014 `hubUserNamesOf`) |
| `organisation` | id, `name`, `parentOrganisation` | stakeholder filter (F-014 `rollUpOf`) |
| `role` | through F-014 `listReferenceValues("role")` in the web app only | role choices, retired included |

Not read: descriptions, state of play, actions, closure notes, notes, history, sentiment (spec "Data and
classification"). `state` is read so that F-006's store read leaves out archived rows (the default
`includeArchived: false`); a commitment with a `removal` value is also left out (F-021 FR-011).

## 2. Accountability item (worked out, never stored)

| Field (contract) | Type | Data class | Source |
|---|---|---|---|
| `id` | uuid | general | the row's id |
| `type` | `issue` \| `commitment` \| `risk` | general | the table read |
| `title` | string, ≤ 200 | general | `title` (F-005 `maxLength` 200, **Observed**) |
| `owner` | `HubUserRef` (F-014) or `null` | general-personal | `responsiblePerson`, named from the internal person; `null` when the row has none (P-05) |
| `dueDate` | `Date` or `null` | general | commitments only; `null` for issues and risks (Q4) |
| `status` | string, ≤ 50 | general | the stored status word. Commitment: `open`, `in-progress`, `done`, `cancelled`. Risk: `open`, `closed`. Issue: as stored (Q1) |
| `open` | boolean | general | §3 |
| `dueState` | `overdue` \| `due-soon` \| `none` | general | §3; `none` for issues and risks |
| `boardColumn` | `AccountabilityColumn` or `null` | general | §4; `null` only for a Cancelled commitment |
| `sensitivity` | `general` \| `sensitive` \| `restricted` | general | the row's sensitivity (F-006 `Sensitivity`) |

`scope` is read for the access decision and never returned (FS 9.6).

## 3. Open, closed and due state, per type

"Today" is the Canberra date of the request's instant (`canberraDateOf`, `packages/commitment-rules`).

| Type | `open` is true when | `dueState` | Defined in |
|---|---|---|---|
| Commitment | `isOpenStatus(status)`: `open` or `in-progress` | `dueState(…, today)`: `overdue` when open and due before today; `due-soon` when open and due today to today + 7; else `none` | `packages/commitment-rules` (F-021, reused) |
| Risk | `status` is not `closed` (F-023 stores only `open` or `closed`) | `none` | `accountability-rules.ts` |
| Issue | `status` is not exactly `closed` (Q1) | `none` | `issue-state.ts` (`issueIsOpen`), replaced by F-022 |

## 4. Board columns (`AccountabilityColumn`)

Values in board order: `open`, `in-progress`, `overdue`, `closed`.

| Item | Column |
|---|---|
| Commitment, open, due before today | `overdue` (whatever its status) |
| Commitment, `open`, not overdue | `open` |
| Commitment, `in-progress`, not overdue | `in-progress` |
| Commitment, `done` | `closed` (F-021's `done`, renamed under Q2) |
| Commitment, `cancelled` | `null`: on no column |
| Risk, open / closed | `open` / `closed` |
| Issue, open / closed | `open` / `closed` |

Worked out by `accountabilityColumnOf(item, today)`: for a commitment it calls F-021's `boardColumn` and maps `done` to
`closed`.

## 5. Filters (DEC-F026-01; research R-03, R-06 to R-08)

| Parameter | Values | Rule |
|---|---|---|
| `status` | `all-open` (default), `open`, `in-progress`, `overdue`, `due-soon`, `closed`, `all` | `all-open`: `open` is true. `open` / `in-progress` / `overdue`: `boardColumn` equals the value. `due-soon`: `dueState` is `due-soon`. `closed`: `open` is false (Cancelled included). `all`: every item |
| `column` | an `AccountabilityColumn` | only with `arrange=column`; `boardColumn` equals the value. With `status=all-open` (the default, or absent) `column` replaces `status`; with any other `status` both apply, so the rows are the column's items that also meet `status` |
| `owner` | hub user id | `responsiblePerson` equals it. Dropped when it is not one of the owner choices (§7) |
| `stakeholder` + `stakeholderKind` | uuid + `person` \| `organisation` | person: items with a link to that person; organisation: items with a link to any person of F-014's roll-up, each item once. Dropped when the stakeholder is hidden or unknown |
| `role` | role id | an item with at least one link in that role, read as the user (F-023 `withRole`). Dropped when the id is not a role |
| `arrange` | `owner` (default) \| `column` | `owner`: §6 list order; `column`: §6 board order, Cancelled left out |

**Show all n.** A board column's total under `status` S is the number of that column's items that meet S. The link
"Show all <n> in the table" sends the same S and `column`. For S other than `all-open` both apply, which is the same
set. For `all-open`, `column` replaces S, and the Open, In progress and Overdue columns hold only open items, so the
set is the same. The Closed column is empty under `all-open` and has no link. So the n shown always equals the rows the
link opens (FR-009, Story 3 sc. 3).

**Address to contract.** `view=list` is `arrange=owner`; `view=board` calls the board door; `view=table&column=<c>` is
`arrange=column&column=<c>` (UI contract UI-02).

An item is listed only if it meets every filter that was applied. `droppedFilters` (0 to 3) is how many of `owner`,
`stakeholder` and `role` were dropped; a hidden value and an unknown value are dropped the same way and give the same
reply (FR-006). `appliedFilters` names only the filters that were applied, with display names read as the user.

## 6. Order

- **List (`arrange=owner`)**: owner groups by display name (`Intl.Collator("en-AU", {sensitivity: "base"})`), then hub
  user id; the "No owner" group last. Within a group: `overdue` by due date, then `due-soon` by due date, then items with
  a due date by due date, then items without one by title. Ties: title, type (`issue`, `commitment`, `risk`), id.
- **Board column and board table (`arrange=column`)**: columns in board order; within a column, due date ascending,
  then items with no due date by title; ties as above.

## 7. Owner choices

The distinct `responsiblePerson` values of the issues, commitments and risks the viewer may open (any status, removed
items left out), each as a `HubUserRef`, ordered as owner groups (§6). No count.

## 8. Reads per door and the cap

At most 1,000 rows per table are read (10 store pages of 100; F-021 R-10). `complete` is `false` when any table read,
link read or roll-up was cut off.

| Door | Store calls (upper bound; tested by TS-24) |
|---|---|
| `listAccountabilityItems`, `getAccountabilityBoard` with no stakeholder or role | 1 settings + 30 table pages + 1 per 100 distinct owners |
| … with `stakeholder` (person) | + 1 stakeholder read + up to 10 link pages; the three tables are then read by id, 1 call per 100 ids per table, instead of 30 pages |
| … with `stakeholder` (organisation) | + 1 stakeholder read + F-014 `rollUpOf` (1 + up to 3 unit pages + 1 per 100 organisations) + 1 link call per 100 people (at most 3) |
| … with `role` | + 1 link call per 100 matching items |
| `listAccountabilityOwners` | 1 settings + 30 table pages + 1 per 100 distinct owners |

## 9. Problems (reused, none added)

F-006's `Problem`, as on F-021's doors: 400 `bad_request` naming the parameter; 401 `not_signed_in`; 403 `not_allowed`
(a role without `view` on the business class); 429 `throttled` with `Retry-After`; 503 `unavailable` or
`log_unavailable`. A request with any method other than GET to a path under `/api/v1/accountability` is 404
`not_found` from the router, with no store call (research R-09).

## 10. Accountability answer key (test only; `contracts/accountability-answer-key.schema.json`)

One file, `data/synthetic/answer-key/accountability-answer-key.json`, written by the generator **before** the items
(SYN-KEY-06). Never loaded into the hub or a mock. It holds:

- `pack`: pack version, T, and the seeded people (S1, S2, S3) and test users by profile name and id;
- `items`: each case id → item id, type, table, owner profile, scope, sensitivity, status, due offset, links (person,
  role), `boardColumn` at T, `open`, `dueState`, and the backend (`SYS-006`);
- `views`: for each named filter combination and each tester, the expected list rows in order (item ids), the owner
  group order, each group's pinned sub-group of each row, the board's columns (item ids, first 25, and `total`), the
  list `total`, `droppedFilters`, and whether `complete` is true;
- `ownerChoices`: per tester, the expected owner ids in order;
- `refusals`: the expected status of a move (`PUT`), a change (`PATCH`), a `POST` and a `DELETE` to each path; a direct
  read of a hidden item through the doors (absent); a filter naming a hidden person (dropped, same as unknown);
- `logged`: per tester, which item ids are written to the access log when the view is read;
- `connectorTests`: for each record-store read the doors make, the fault mode and the expected reply.

`views` covers: each filter alone; owner with stakeholder; stakeholder with role; each `status` value; `arrange`
`column` with each `column`; the organisation of S1 and S2; the default view. Expected results count every issue,
commitment and risk already in the seed, not only the new cases (FR-018 item 8).

## 11. Pack cases (FR-018; pack 2.17.0)

S1 `PACK-PER-3008`, S2 `PACK-PER-3007` (same organisation), S3 `PACK-PER-3040`. Owners by profile (research R-14).
Network and general unless stated. Due offsets from T. Column at T.

| Case | Type | Status | Due | Owner | Links (person, role) | Column at T | Visible to `engagerGeneral` |
|---|---|---|---|---|---|---|---|
| `ACV-ISS-OPEN` | issue | `open` | — | `engagerOwner` | S1 Regulator | `open` | yes |
| `ACV-ISS-CLOSED` | issue | `closed` | — | `relOwner` | S1 Regulator | `closed` | yes |
| `ACV-OPP-OPEN` | issue (issueType `opportunity`) | `open` | — | `lead` | S1 Policy setter | `open` | yes |
| `ACV-COM-OPEN` | commitment | `open` | T+20 | `steward` | S1 Regulator; internal person 7 Distributor (client role) | `open` | yes |
| `ACV-COM-DUESOON` | commitment | `open` | T+3 | `engagerOwner` | S1 Regulator | `open` (due soon) | yes |
| `ACV-COM-INPROG` | commitment | `in-progress` | T+10 | `relOwner` | S1 Policy setter | `in-progress` | yes |
| `ACV-COM-OVD` | commitment | `open` | T−3 | `lead` | S1 Regulator | `overdue` | yes |
| `ACV-COM-DONE` | commitment | `done`, closure note | T−10 | `steward` | S1 Regulator | `closed` | yes |
| `ACV-COM-CANC` | commitment | `cancelled`, reason | T+5 | `engagerOwner` | S1 Regulator | none | yes (list with `closed`/`all` only) |
| `ACV-RSK-OPEN` | risk | `open` | — | `relOwner` | S1 Regulator | `open` | yes |
| `ACV-RSK-ESC` | risk | `open`, escalated | — | `lead` | S1 Policy setter | `open` | yes |
| `ACV-RSK-CLOSED` | risk | `closed` | — | `steward` | S1 Regulator | `closed` | yes |
| `ACV-ORG-PEER` | commitment | `open` | T+15 | `engagerOwner` | S2 Regulator | `open` | yes |
| `ACV-CANARY` | issue, **Retail-facing**, canary phrase in title | `open` | — | `retailOwner` | S1 Regulator | `open` | **no** |
| `ACV-RESTRICTED` | commitment, **restricted** | `open` | T+12 | `engagerOwner` | S1 Regulator | `open` | **no** (yes for `engagerOwner`) |
| `ACV-HIDDEN-ONLY` | risk, **Retail-facing** | `open` | — | `retailOwner` | S3 Regulator | `open` | **no** |
| `ACV-SOFTDEL` | commitment, removal `soft-deleted` | `open` | T+5 | `lead` | S1 Regulator | — | no (removed) |
| `ACV-ARCHIVED` | risk, archived | `open` | — | `steward` | S1 Regulator | — | no (removed) |
| `ACV-TWO-ROLES` | issue | `open` | — | `relOwner` | S1 Regulator; S1 Policy setter | `open` | yes, once |
| `ACV-RETIRED-ROLE` | commitment | `open` | T+30 | `steward` | S1 Former Liaison (retired) | `open` | yes |
| `ACV-NO-LINK` | risk | `open` | — | `lead` | none | `open` | yes (never under a stakeholder filter) |
| `ACV-TWO-PEOPLE` | issue | `open` | — | `engagerOwner` | S1 Regulator; S2 Regulator | `open` | yes, once |

Totals: 6 issues, 10 commitments, 6 risks (22). Case 1 gives each of the four owners three items. Every column has at
least one case, and `ACV-COM-CANC` is on none. Board paging reuses F-021's `COM-PAGE-01` to `COM-PAGE-26`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/spec.md` | G2-approved | `8278dd7878a7` |
| `specs/021-commitments-and-obligations/data-model.md` | merged F-021 | `cfce3d19a34b` |
| `packages/canonical-model/schemas/issue.schema.json` | merged F-005 | `080d718bfa28` |
| `packages/canonical-model/schemas/risk.schema.json` | merged F-005 + F-023 | `b06d7f09f417` |
| `packages/canonical-model/schemas/common.schema.json` | merged F-005 | `6d40fc0d0083` |
| `packages/commitment-rules/board-column.ts` | merged F-021 | `730e7ac3cc56` |
| `specs/023-risk-and-escalation-register/contracts/risk-bff.openapi.yaml` (`RiskStatus`) | merged F-023 | `e24640e6265a` |
| `data/synthetic/seeds/sys-006.json` | pack 2.16.0 | `4117feffcec9` |
