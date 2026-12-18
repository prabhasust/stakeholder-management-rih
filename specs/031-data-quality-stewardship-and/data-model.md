# Data model — F-031 Data quality, stewardship and weekly digest (Phase 1)

**Ready for review.** F-031 adds **one table** (`srih_digestchoice`) and **five fields** (issue `steward`, position
`steward`, interaction `confirmedOn`, `lastRecertifiedOn` on person, organisation and position), all by CR-F031-02
(ADR-F031-01, ADR-F031-02, ADR-F031-05). Everything else is a **view** worked out per request (ADR-F031-03). Names below
are spelled the same way in `plan.md`, `contracts/data-quality-bff.openapi.yaml`, `contracts/digest-notice-job.md` and
`contracts/internal-person-status.md`. Data classes come from the F-005 schemas (**Observed**) or are stated for new
fields.

## 1. Stored fields (F-005 tables; new fields marked)

| Table | Field | Type | Class | F-031 rule |
|---|---|---|---|---|
| `contact` (person) | `steward` | uuid (hub user) | general-personal | Existing. External people only; never set on `personType = internal` (FR-029) |
| `contact` | `nextReviewDate` | date | general-personal | Existing. External people only. Set at create when empty and on recertify (FR-004) |
| `contact` | `personStatus` | `active` \| `moved` \| `left` | general-personal | Existing. On internal people written only by the directory sync (§6). On external people unchanged (F-014) |
| `contact` | **`lastRecertifiedOn`** | date-time, read-only to users | general-personal | **New.** Set only by `recertifyRecord` |
| `account` (organisation) | `steward`, `nextReviewDate` | uuid, date | general-personal, general | Existing. As person |
| `account` | **`lastRecertifiedOn`** | date-time | general | **New.** As person |
| `srih_issue` | **`steward`** | uuid | general-personal | **New.** No review date (Q6) |
| `srih_position` | **`steward`** | uuid | general-personal | **New** |
| `srih_position` | `nextReviewDate` | date | general | Existing |
| `srih_position` | **`lastRecertifiedOn`** | date-time | general | **New** |
| `srih_interaction` | **`confirmedOn`** | date-time, read-only to users | general | **New.** Set in the same write that sets `status = confirmed`, on every path (CR-F031-06); never changed afterwards |
| every table | `modifiedOn` | date-time, read-only | general | Existing. The row's own last write (A-16, **Observed** in the mock) |

The relationship assignment type `steward` is **not written** (ADR-F031-01). The store's change history (class
`security`) records every steward change, recertification and status change with who and when (NFR-DAT-01,
NFR-005); **no F-031 door reads it** (FB2-B6). CR-F031-02 part D adds `steward`, `nextReviewDate`,
`lastRecertifiedOn` and `personStatus` to the mock's audited columns.

### 1.1 New table `srih_digestchoice` (canonical `digest-choice`)

| Field | Type | Class | Rule |
|---|---|---|---|
| `user` | uuid (hub user) | general-personal | Owner column (`x-owner-column: user`); the mock's RS-21 applies |
| `channel` | `teams` \| `email` | general-personal | Required |
| `day` | `monday` … `sunday` | general-personal | Required |
| common | | general | `scope: hub-wide`, `sensitivity: general` set by the door |

At most one active row per user (the door updates the existing row; DC-INV-1). Written and read only by its user
(RS-21); read by the no-user settings read (§7, CR-F031-01 option B). Never deleted; never read by another user.

## 2. Settings (F-034 catalogue; P3)

| Key | Kind | Seeded value | Used by | New? |
|---|---|---|---|---|
| `review.months.personAndOrganisation` | months | 6 | FR-004 | Existing (F-034) |
| `review.months.position` | months | 3 | FR-004 | Existing |
| `stale.days` | days | 60 | FR-007 | Existing |
| `notification.digest.dayAndTime` | day-and-time | `{"day":"monday","time":"07:00"}` | FR-016, FR-021 default day and time | Existing |
| `notification.digest.defaultChannel` | channel (`teams`, `email`) | `teams` | FR-021 default channel | **New** (CR-F031-07) |
| `dataQuality.completeness.person` | list of field codes | `["organisation","positionTitle","workEmail","steward","nextReviewDate"]` | FR-012, FR-014 | **New** |
| `dataQuality.completeness.organisation` | list | `["organisationType","steward","nextReviewDate"]` | | **New** |
| `dataQuality.completeness.issue` | list | `["responsiblePerson","steward"]` | "owner" = `responsiblePerson` | **New** |
| `dataQuality.completeness.position` | list | `["responsiblePerson","steward","nextReviewDate"]` | | **New** |
| `identity.hubGroupRoles`, `identity.hubGroupScopes` | access settings (F-006) | as seeded | job recipients; sync mover rule | Existing; read with no user only under CR-F031-01 |

Allowed field codes per type (CR-F031-07 `limits.allowed`): person `organisation`, `positionTitle`, `branch`,
`workEmail`, `workPhone`, `steward`, `nextReviewDate`, `responsiblePerson`; organisation `organisationType`, `status`,
`group`, `parentOrganisation`, `steward`, `nextReviewDate`, `responsiblePerson`; issue `category`, `status`,
`responsiblePerson`, `steward`; position `positionType`, `issue`, `status`, `approver`, `responsiblePerson`, `steward`,
`nextReviewDate`. A field is **filled** when it holds a value that is not empty (**Proposal**).

**Settings unreadable** (A-10): any of the settings a view needs that is missing, unreadable or fails its definition →
the view's `settingsState` is `unavailable`; no list, flag or measure that needs it is worked out with a guessed value;
one diagnostic line with key and reason only (F-034's `settingUnreadableLine`).

## 3. Worked-out values (never stored)

| Value | Rule | Requirement |
|---|---|---|
| `reviewState` | `overdue` (date < today) \| `due-today` (date = today) \| `not-due` \| `none` (issue, internal person, or no date). "Today" is the Canberra date | FR-005 |
| `staleReasons[]` | Ordered subset of `no-contact`, `moved`, `left`. `no-contact`: external person or organisation whose last confirmed contact, over the interactions the viewer may open (F-014 `lastContactOf`, organisation roll-up), is empty or before today − `stale.days` (the 60th day is within). `moved`/`left`: any person with that status. Empty → not stale | FR-007, FR-008, A-04 to A-06 |
| `stewardState` | `named` (eligible) \| `none` \| `left` \| `no-role` \| `cannot-open`, first that applies in this order after `none`; or `not-stewarded` for a record that is not a stewarded record (an internal person, which never has a steward: FR-029; an archived record). Six values; the same six are in `RecordDataQuality.stewardState` (openapi) and the answer-key schema | FR-002, FR-003, FR-029, A-03 |
| `leaverParts[]` | For a record, each of `steward`, `primary-owner`, `secondary-owner` held by a hub user whose internal person is `left` (current assignments only) | FR-015 |
| `complete` | every field code of the type's completeness list is filled | FR-012 |

**Stewarded record** = external person, organisation, issue, position; not archived; internal people never.

## 4. Data quality lists (FR-010, FR-011)

| List id | Holds (records the viewer may open, not archived, never an internal person unless stated) | `mine` view | Item `reason` |
|---|---|---|---|
| `reviews-due` | external people, organisations, positions with `reviewState` `overdue` or `due-today` | steward = viewer | `review-overdue` \| `review-due-today` |
| `stale` | records with `staleReasons` non-empty; in the `all` view also internal people `moved` or `left` | steward = viewer | the reasons |
| `unverified` | external people and organisations with `verified = false` | steward = viewer | `unverified` |
| `no-steward` | stewarded records with `stewardState` ≠ `named` | always `all` | `no-steward` \| `steward-left` \| `steward-no-role` \| `steward-cannot-open` |
| `leaver-handover` | stewarded records with non-empty `leaverParts`; position drafts left out (BRU-03) | always `all` | `leaver-part` with the leaver and the part |

Default view: a user who holds the `recertify` grant (the data steward) opens `reviews-due`, `stale` and `unverified` on
`mine`; anyone else (the S&E lead) on `all` (A-07). Order: review date, then name (**Proposal**). Counts are over the
items of that list and view, after every access check.

**Item view `DataQualityItem`**: `recordType` (`person` \| `organisation` \| `issue` \| `position`), `id`, `version`,
`name`, `personType` (person only), `steward` (`HubUserRef` or `null`), `nextReviewDate` (or `null`), `reviewState`,
`reasons[]`, `leaver` (`HubUserRef`, handover only), `parts[]` (handover only), `sensitivity`, `actions` (§5). Internal
people show no steward and no review date (`null`).

## 5. Actions on an item or record (`DataQualityActions`, booleans; every door decides again)

| Flag | True when | Door |
|---|---|---|
| `mayRecertify` | record is external person, organisation or position, not archived; user holds `approve` with `recertify` (CR-F031-03) and F-006 `edit` on the record | `recertifyRecord` |
| `mayAssignSteward` | stewarded record, not archived; user holds `edit` on `business` with condition `any` and F-006 `edit` on the record | `assignSteward` |
| `mayConfirm` | F-014's `registerActions.mayConfirm` | F-014 `confirmStakeholder` |
| `mayChangeOwner` | F-014's `registerActions.mayChangePrimaryOwner` | F-014 `changePrimaryOwner`, secondary doors |

## 6. Internal person status from the directory (FR-009; contract `internal-person-status.md`)

| Status event (one per account per pick-up run) | Written | Previous → new record (F-009) |
|---|---|---|
| `left` | `personStatus: left` | hub user before → disabled, or in no hub group, or absent now |
| `moved` | `personStatus: moved` | lost every group of one scope and holds a group of another scope (`identity.hubGroupScopes`) |
| `active` | `personStatus: active` | not a hub user before (absent, disabled, no hub group) → hub user now |
| none | `personStatus` left out | any other change, or none |

States of an internal person: `active` → `moved` (mover) → `moved` (further mover) / `left` (leaver); `active`/`moved`
→ `left`; `left` → `active` (rejoin). No user write ever changes it (F-014 FR-023, CR-F014-04, `directory_owned`).

## 7. Inputs of the no-user work (CR-F031-01 option B; contract `digest-notice-job.md` DNJ-02)

`NoUserSettings`: `hubGroupRoles` (F-006 `HubGroupRole[]`), `hubGroupScopes` (F-006 shape), `digestDayAndTime`
(`DayAndTime`), `digestDefaultChannel` (`teams` \| `email`), `choices` (`{ user, channel, day }[]`). Read by the call
context `NoUserSettingsCallContext` only (mock persona `records-no-user-settings`, rule RS-45). Any value missing or not
passing its definition → `unusable` (fail closed; no notice, no status event that needs it).

## 8. Digest (FR-016 to FR-022; built on opening, never stored)

| Name | Rule |
|---|---|
| `digestTime` | Latest `{day} {time}` in Canberra time not after now; `day` from the user's choice, else `notification.digest.dayAndTime.day`; `time` from `notification.digest.dayAndTime.time` |
| `digestDate` | Canberra date of `digestTime` |
| `digestWeek` | ISO week (`YYYY-Www`) of `digestDate` |
| `window` | `[digestTime − 7 days, digestTime]`, both ends included (A-15) |
| `myStakeholders` | people and organisations, not archived, the user may open, where the user is current primary or secondary owner or steward |
| `whatChanged[]` | per stakeholder at most one `DigestChangeItem` by FR-017's rule: (a) `lastRecertifiedOn` in window → `recertified`; (b) else `modifiedOn` in window → `changed`; (c) none. Plus one `confirmed` item per interaction the user may open, `confirmedOn` in window, linked to one of `myStakeholders` (an organisation through its rolled-up people) |
| `whatIsOverdue[]` | records the user stewards with `nextReviewDate < digestDate`, and positions the user owns (`responsiblePerson`) or stewards with `nextReviewDate < digestDate` |
| `whatIsNext[]` | records the user stewards with `digestDate ≤ nextReviewDate ≤ digestDate + 7` |
| `newInteractionsByRole[]` | Only when F-006's `UserAccess.roles` holds `se_lead` (FR-018 is defined by the role itself, so the section asks the role, in one place, `digest/digest-sections.ts`; DEC-F031-13. No access decision depends on it: every item is still decided by F-006). Interactions the lead may open with `confirmedOn` in window and at least one link, which the lead may open, to a person or organisation in a scope the lead holds; one group per role held on those links (`RoleRef` with `retired`); an interaction is listed once under each of its roles |

`DigestChangeItem`: `kind` (`confirmed` \| `changed` \| `recertified`), `date`, `record` (`DigestRecordRef`: `recordType`,
`id`, `name`, `sensitivity`). No field name, no earlier or new value, no generic "updated". An item appears once in a
section. Empty digest → `empty: true` and the page shows "Nothing new this week".

## 9. Pack 2.32.0 cases (FR-025; answer key `contracts/data-quality-answer-key.schema.json`)

Counts are over records not archived, in the Network or Retail-facing scope alone, internal people excluded (A-13).

| Case id | What is planted | Count |
|---|---|---|
| `DQ-STEWARD-NAMED` | eligible steward on every other stewarded record | rest |
| `DQ-NO-STEWARD` | no steward: 8 Network, 4 Retail-facing, all four types, general or sensitive | exactly 12 |
| `DQ-STEWARD-INELIGIBLE` | 1 Network steward disabled; 1 Network steward without SRIH Data Steward; 1 Retail-facing record stewarded by the Network data steward | exactly 3 |
| `DQ-REVIEW-OVERDUE` | people and organisations stewarded by the Network data steward, review date before T | exactly 9 |
| `DQ-POSITION-OVERDUE` | positions before T: 4 Network data steward, 1 Retail-facing data steward | exactly 5 |
| `DQ-REVIEW-DUE-TODAY` | 1 record due on T, Network data steward | exactly 1 |
| `DQ-REVIEW-SOON` | review dates in T+1 … T+7 | at least 2 |
| `DQ-UNVERIFIED` | unverified external people and organisations, both scopes | exactly 14 |
| `DQ-NO-PRIMARY-OWNER` | external people and organisations with no current primary owner | exactly 6 |
| `DQ-STALE-NO-CONTACT` | no confirmed contact in 60 days | at least 3 |
| `DQ-STALE-BOUNDARY-60`, `DQ-STALE-BOUNDARY-61` | last confirmed contact T−60 (not stale), T−61 (stale) | 1 each |
| `DQ-STALE-DRAFT-ONLY` | only recent interaction a draft | 1 |
| `DQ-STALE-HIDDEN-CONTACT` | only recent confirmed interaction is restricted (some users may not open it) | 1 |
| `DQ-EXTERNAL-MOVED`, `DQ-EXTERNAL-LEFT` | external people Moved, Left | at least 3 each |
| `DQ-DIR-LEAVER` | Retail-facing data steward leaves (steward and owner parts) | 1 change |
| `DQ-DIR-MOVER`, `DQ-DIR-REJOINER` | a mover in one pick-up; a leaver who rejoins | 1 each |
| `DQ-DIGEST-*` | per seeded user type with a business role: a `changed`, a `recertified`, a `confirmed` item; the five edit kinds; a linked-record-only change; recertified then edited; confirmed-in/occurred-out and the reverse; overdue and next reviews; two roles; other scope; restricted; hidden-field plant; retired role; archived with changes; one empty digest | as FR-025 |
| `DQ-CHOICE-*` | digest choices: ≥1 email, ≥1 Teams, ≥1 day other than Monday | as FR-025 |
| `DQ-SETTINGS` | the settings of §2 at their seeded values | 1 |

Seeded users (**Observed** in `data/synthetic/seeds/sys-001.json`, as the spec names them): Ming Raghavan (Network data
steward), Rui Saeed (Retail-facing data steward), Kai Yadav and Yumi Rowntree (S&E leads). The answer key holds, per case
and seeded user type, the expected lists, measures, flags, digest sections and notice request (FR-026).

## 10. Refusal reasons (domain; tests and logs only, never shown) → problem type

| Reason | When | Problem |
|---|---|---|
| `steward_assign_not_allowed` | assign without `edit` `any`, or without F-006 `edit` on the record | 403 `not_allowed` |
| `steward_not_eligible` | named user left, lacks `recertify`, or may not open the record. One body for all three; nothing about the record is told to the named user | 400 `bad_request`, `field: steward` |
| `recertify_not_allowed` | without `approve` `recertify` and `edit`; or an internal person | 403 `not_allowed` |
| `archived_record` | recertify or assign on an archived record | 403 `not_allowed` |
| `not_stewarded_type` | recordType outside the four, or an internal person for assign | 404 `not_found` (as missing) |
| `data_quality_not_allowed` | any data quality door without `edit` `any` (hub administrator, compliance reviewer, support administrator, engager, relationship owner, approver, executive) | 403 `not_allowed`, no record, name or count |
| `digest_not_allowed` | digest or choice doors without `view` on `business` with condition `any` | 403 `not_allowed` |
| `settings_unavailable` | §2 unreadable | 503 `unavailable` |
| store 412 | stale `If-Match` (two recertifications at once, A-11) | 412 `conflict` |

Problem types are F-006's; F-031 adds none.

## Sources used

As `plan.md` "Sources used".
