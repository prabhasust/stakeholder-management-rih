# Data model — F-013 Record screens framework

**Ready for review.** F-013 stores no business record (constitution P20). Records stay in Dataverse (simulated by
the records mock, SYS-006, CON-08). Everything below is a view built per request, a setting, test material, or
state held in the browser for the session. Names and spellings match `contracts/records-bff.openapi.yaml`,
`contracts/building-blocks-ui.md` and `plan.md`.

## 1. Record view (`RecordView`, contract schema)

Built by the read doors for one request from F-006's read result; never stored by the backend or the web app.

| Field | Type and limit | Data class | Source | Rule |
|---|---|---|---|---|
| `id` | uuid | general | store | — |
| `table` | `^[a-z][a-z-]{0,39}$` | general | request | a business table (F-006 `kindClassOf` = business) |
| `version` | string ≤ 100 | general | store row version | for `If-Match` on a feature's own write |
| `displayName` | string ≤ 200 or null | as the name field (`organisation.name` public, `issue.title` general, …) | store | null and listed in `maskedFields` when hidden |
| `state` | `active` \| `archived` | general | store `statecode` | FR-013 |
| `sensitivity` | `general` \| `sensitive` \| `restricted` (F-006 `Sensitivity`) | general | store | shown as text always; badge for `sensitive` and `restricted` (FR-018; UI label "Ministerial – restricted") |
| `fields` | object, ≤ 30 properties, values string ≤ 4,000 / number / boolean / null | each field's canonical class | store, only the fields asked for | FR-008 |
| `maskedFields` | array ≤ 31 of field names | general | `hiddenFieldsOf(user, table)` ∩ asked fields | FR-019: a masked field is `null` and named here; its value never leaves the backend |
| `allowedActions` | array ≤ 6 of F-006 `Action` | general | F-006 `decideAction` per action on the record's facts | FR-017: guides the screen; every door decides again |

`scope` is read for the access decision and never returned (FS §9.6).

## 2. Record page (`RecordPage`) and search page (`SearchPage`)

| Field | Type | Rule |
|---|---|---|
| `records` | `RecordView[]` ≤ 100 | no record twice (F-005 port; tie-breaker on id, CR-F013-01) |
| `pageSize` | 1 to 100 | default from the setting `records.listPageSize` (25) |
| `nextCursor` | `Cursor` | absent on the last page; on search also absent when the page dropped a hidden hit (F-006 decision 14) |
| `count` (search only) | 0 to 100 | visible hits of this page only |

The range "Showing 26 to 50" is computed by the web app from the page index in the view state and the records
returned; the backend sends no total (a total could count hidden records, FS-ACC-03).

## 3. Cursor

| Part | Content | Rule |
|---|---|---|
| encoding | base64url of JSON `{ v: 1, s, q }` | ≤ 2,048 characters, `^[A-Za-z0-9_-]+$` |
| `s` | F-005's store cursor (`$skiptoken`, or search `skip` 0 to 10,000) | never the store's next link, which holds the query |
| `q` | HMAC-SHA-256 of the canonical query (table, fields, filters, sort, order, archived option, page size; for search the keyword). Key: in simulated mode, made at each backend start and held in memory only; in hosted mode, one key shared by every instance, read from configuration (F-011 Key Vault), OI-F013-04 (G3 item 11). Never in browser code | mismatch → `400 bad_request`, `field: cursor` |

Data class general; carries no query text (G2 decision).

## 4. Problem reply

F-006's `Problem` schema, referenced, with CR-F013-02 part B applied (accepted at G3 by the F-006 owner): `type` (one
of `urn:srih:problem:` `bad_request`, `not_signed_in`, `not_allowed`, `not_found`, `conflict`,
`incomplete_settings`, `throttled`, `unavailable`, `log_unavailable`, and, added by the CR, `identity_unavailable`
and `outcome_unknown`), `title`, `status`, `detail`, `requestId` (the correlation identifier), optional `field` (a
name, never a value). `outcome_unknown` is sent with its own type and recognised by type, never by title. F-013
defines no type of its own; the two additions go through F-006's contract as FR-031 requires.

## 5. Idempotency key and request identifier

Reused from F-006 and F-004 (P3): `Idempotency-Key` (uuid, one per user write action, reused by every retry of that
action, 24-hour window, decide before replay, kept per caller and route in `createIdempotentReplies`);
`X-Request-Id` (uuid v4; a new one per web request; an invalid one is replaced and the request refused). Both
general. F-013's read doors take no idempotency key; the form sends one on every save (FR-024).

## 6. Settings

| Setting | Type | Default | Owner of the value | Where |
|---|---|---|---|---|
| `records.listPageSize` | integer 1 to 100 | 25 | product owner (client may change) | a row of the hub's `setting` table, where the product's other settings already live (Observed in `sys-006.json`: `commitment.reminders`, `stale.days`, `review.months.*`, …); added to the pack by the generator; read by the list door, as the signed-in user, only when the request gives no `pageSize`. A missing or unreadable row means 25 (a display default, not an access rule) |
| `records.filterableFields`, `records.sortableFields`, `records.searchableFields` | per table, field-name lists | from `services/bff/src/records/record-door-fields.ts` | tech lead | code constant (RDC-06); not client-specific behaviour |

**Proposal (DEC-F013-08)**: the page size is a setting row so a client can change it without code (P16) and with no
schema change, reusing the setting-row home (P3). Alternatives: a new environment-profile key (a schema change on
another feature's contract) or a code constant (not client-adjustable, against the spec's Key Entities).

## 7. List view state (browser, session only)

| Field | Type | Data class | Rule |
|---|---|---|---|
| `listId` | string | general | key |
| `filters` | `{ field: value }` ≤ 5 | general | — |
| `sort` | `{ field; order }` | general | — |
| `keyword` | string ≤ 100 | general-personal (G2) | never in the address, storage or logs |
| `pageIndex`, `cursorStack` | integer, `Cursor[]` | general | **Previous** pops the stack |
| `view` | `table` \| `cards` | general | FR-008 toggle |
| `showArchived` | boolean | general | FR-013 |

Held in memory (`list-view-state.ts`) for the signed-in session; cleared on sign-out and reload (R-15).

## 8. Started system

| Entity | Fields | Rule |
|---|---|---|
| `SystemPart` | `name`, `start(context)` | ordered list in `system-definition.ts` (LS-02) |
| `StartedPart` | `name`, `url?`, `ready()`, `stop()` | ready only when its own check passes |
| Result line | `local-start: part=<name> [url=<url>] result=ready\|failure [reason="<plain words>"]` | one per part; then `ready-in-seconds=…` (LS-03) |
| Served contract | `{ file; servedBy: "backend" \| "background-service"; owner: "F-0nn" }` | `served-contracts.ts`; exclusions carry a reason (R-05) |
| Door (inventory row) | `{ method; path; operationId; contract; expectedStatuses[] }` | read from each served contract |

## 9. Framework answer key (test material)

`data/synthetic/answer-key/framework-answer-key.json`, schema `contracts/framework-answer-key.schema.json`. Per
proving list and seeded user: visible record ids in default order with their page at 25 per page, the visible ids in
order for each sortable column and direction (`sortedBy`, G3 item 9, so TS-11 compares and never computes), archived
ids visible with **Show archived**, masked fields, hits per planned search term, and ids the user may not open. Names
the seeds it is checked against (path and SHA-256) and the tests that read it. Made by
`data/synthetic/framework-answer-key.ts` from the records seed (`sys-006.json`), the access settings seed and the
seeded hub users with F-006's rule; byte-identical for the same configuration and seed. Never loaded into the hub.

## 10. Pack additions (FR-041)

| Item | Present in pack 2.4.0? (Observed) | Added by `data/synthetic/framework-items.ts` |
|---|---|---|
| A seeded user who sees more than 100 records in one proving list | 230 issues; per-user count not yet computed | checked; issues added from the cast and phrase banks only if no user reaches 101 |
| Seeded users in two scopes and every clearance; one without the column profile | Yes (seeded hub users: network, retail-facing and both; general, sensitive, restricted; 15 without the profile) | none |
| At least one archived record | No (`statecode` 1: 0) | at least 2 archived issues |
| A record whose text looks like markup | Not found by the plan's search (Inferred) | 1 issue title such as `<b>Review</b> & "quotes"` built from the phrase bank with markup characters |
| A record name at its maximum length (200) | Not found (Inferred) | 1 organisation whose name is padded from the invented-name list to 200 characters, screened (manifest decision 5) |
| Planned search terms, one matching only a hidden record | No | `searchTerms` in the answer key, from words already in the seed |

## 11. State transitions

None stored. The form's save has a screen-only state: `editing → saving → saved | failed(kind) | conflict`, where
`failed` and `conflict` keep the typed values; `saving` disables the save control (FR-023, FR-025, FR-026).

## Sources used

As `plan.md` "Sources used" (path, version and SHA-256 of every source this artifact cites).
