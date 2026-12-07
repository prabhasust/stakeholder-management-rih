# Data model (Phase 1): Administration (F-034)

**Ready for review (G3).** This file fixes every identifier F-034 uses: lists, tables, fields, setting keys, kinds, measure ids, states, refusal fields and log fields. `plan.md`, `contracts/` and the tests use the same spellings.

Labels:
- **Source** (with ID), **Proposal** (this plan's; G3 confirms it), **Assumption**.
- **Observed**: read in this checkout on 2026-12-08.

Existing definitions are reused and named, not copied (constitution P3).

## 1. Reference lists (FR-001 to FR-008; ADR-F034-01)

A **reference list** is one value of the path parameter `list` on F-014's reference-value doors, extended by CR-06. A **reference value** is one row of the table behind it.

| `list` | Table (canonical / Dataverse) | Fields shown and changed (FS §5.2) | Set order | Parent | Status |
|---|---|---|---|---|---|
| `role` | `role` / `srih_role` | name, side (`stakeholder`, `client`), description, order, active | `order` asc, then name | none | existing list (F-014) |
| `stakeholder-group` | `stakeholder-group` / `srih_stakeholdergroup` | name, description, parentGroup, liveFromRelease (`F`, `MVP`, `R2`, `R3`), active | name | `parentGroup` in this list | existing list (F-014) |
| `topic` | `topic` / `srih_topic` | name, parent, active | name | `parent` in this list | **new list** (table exists, F-005) |
| `category` | `category` / `srih_category` | name, parent, active | name | `parent` in this list (F-014's `rowsOfList`: categories not under the two organisation parents) | existing list (F-014) |
| `organisation-type` | `category` under parent "Organisation type" | name, active | name | fixed (DEC-F014-05); not changeable here | existing list (F-014) |
| `organisation-status` | `category` under parent "Organisation status" | name, active | name | fixed (DEC-F014-05); not changeable here | existing list (F-014) |
| `interaction-type` | `interaction-type` / `srih_interactiontype` (**new, CR-03**) | name, internalOnly, active; `code` read only | name | none | **new list, built only after CR-03 is accepted** |
| `status-rating` | `rating-value` / `srih_ratingvalue` where scale = `status-rating` (**new, CR-03**) | name, order, active; `code` read only | `order` asc | none | **new list, after CR-03**; no value may be added (FR-002) |
| `sentiment` | `rating-value` where scale = `sentiment` (**new, CR-03**) | name, order, active; `code` read only | `order` asc | none | **new list, after CR-03** |

Rules for every list:
- **Scope and sensitivity:** each row is hub-wide and `general` (F-005 DEC-F005-01).
- **Never deleted:** no door deletes a row. The store refuses a delete on a reference table (RS-20, CR-04).
- **States:** a value is **Active** (`active: true`) or **Retired** (`active: false`). The words on screen are "Active" and "Retired" (spec A-04).
- **Retired values on records:** a retired value stays on every record and link that carries it, and is refused on a new one (F-005 FR-026, RS-07; for code fields RS-21).
- **Names:** 1 to 200 characters after trimming, the limit of F-005's schemas (`maxLength: 200`). A name is unique in its list, ignoring case, counting retired values too (FR-004; Proposal P-03).
- **Description:** 0 to 4,000 characters (F-005 schema), roles and stakeholder groups only.
- **Order:** an integer from 0 to 1,000 (F-005 `role.order`). It is changed only through the reorder operation, which writes the whole list's order in one change set.
- **Parent:**
  - it is a value of the same list (FR-004), active or retired;
  - a value may not become its own ancestor; the walk up the chain stops at 50 steps and refuses beyond that (Proposal);
  - changing a parent never moves records.

### 1.1 The pick list (FR-008)

The pick list is `GET /api/v1/register/reference-values/{list}` with `includeRetired` false:
- it returns the **active** values in set order;
- it is open to any hub role, as F-005 DEC-F005-01 and F-006's `configuration` view allow;
- `side` (`stakeholder` | `client`) filters the `role` list.

With `includeRetired=true`, the door returns retired values too:
- **today** to every role holder (F-014 FR-017);
- FR-008 limits this to the hub administrator. That is the open conflict DEC-F034-11 (G02), and its interim is unchanged behaviour.

## 2. CR-03 tables and the migration (FR-001, FR-002, FR-005; Story 1 scenario 10; ADR-F034-02)

**Proposal, decided at G3** by the tech lead and the product owner. Until it is accepted, nothing in this section is built (spec FR-001).

### 2.1 `interaction-type` (`srih_interactiontype`)

| Field | Dataverse column | Type and limits | Data class | Notes |
|---|---|---|---|---|
| `id` | `srih_interactiontypeid` | uuid | general | common columns as F-005 §3 (scope `hub-wide`, sensitivity `general`, state, version) |
| `code` | `srih_code` | `^[a-z][a-z0-9-]{1,49}$`; unique; set at create, never changed | general | the value interactions hold in `srih_interactiontype` |
| `name` | `srih_name` | 1 to 200 | general | shown everywhere the type is shown |
| `internalOnly` | `srih_internalonly` | boolean | general | FS-DM-02; replaces the mock's unseeded key `interaction.internalOnlyTypes` |
| `active` | `srih_active` | boolean | general | retired = false |

### 2.2 `rating-value` (`srih_ratingvalue`)

| Field | Dataverse column | Type and limits | Data class | Notes |
|---|---|---|---|---|
| `id` | `srih_ratingvalueid` | uuid | general | common columns |
| `scale` | `srih_scale` | `status-rating` \| `sentiment` | general | fixed at create |
| `code` | `srih_code` | as above; unique within its scale | general | the value assessments and interactions hold |
| `name` | `srih_name` | 1 to 200 | general | |
| `order` | `srih_order` | 0 to 1,000 | general | the scale's order (FS §5.4) |
| `active` | `srih_active` | boolean | general | |

Status-rating codes stay exactly `strong`, `steady`, `cooling`, `at-risk`. The four FS §9.2 status tokens (`color.status.good / steady / cooling / risk`) stay keyed by code, so a rename keeps its colour.

### 2.3 Field changes on business tables (no record rewritten)

| Field | Today (**Observed**) | After CR-03 |
|---|---|---|
| `interaction.interactionType` (`srih_interactiontype`) | enum of 6 codes | string `^[a-z][a-z0-9-]{1,49}$`. On create, and on a change of this field, it must be the code of an **active** `interaction-type` row (RS-21) |
| `interaction.sentiment`, `assessment.sentiment` (`srih_sentiment`) | enum of 3 codes or null | the same pattern or null; checked against active `rating-value` rows of scale `sentiment` (RS-21) |
| `assessment.statusRating` (`srih_statusrating`) | enum of 4 codes or null | **unchanged** (no value may be added) |

### 2.4 The migration (`scripts/migrations/cr03-reference-values.ts`)

The script runs as the signed-in hub administrator through CON-08. A person runs it in a sandbox or client environment; agents run it only against the records mock.

Steps:
1. Read `statusRating.scale` and `sentiment.scale`. Each must hold exactly 4 and 3 comma-separated names. Otherwise stop with "scale row not as expected" and change nothing.
2. Create one `rating-value` row per name, matched to its code by position (`strong, steady, cooling, at-risk`; `positive, neutral, negative`), with `order` 1 upwards and `active` true. Skip a row whose `(scale, code)` already exists, so a second run changes nothing.
3. Create one `interaction-type` row per FS-INT-01 code: `meeting` "Meeting", `email` "Email", `call` "Call", `briefing` "Briefing", `workshop` "Workshop", `informal` "Informal talk". Each has `internalOnly` false (the pack sets `briefing` true, DEC-F034-10) and `active` true. Skip existing codes.
4. Read every distinct `interactionType` and `sentiment` code present on records with a count-only query per code. A code with no row is a stop ("code without a reference row"). Nothing is archived.
5. Archive (`state: archived`) the two setting rows, so there is one definition of each scale (P3).

No interaction or assessment is written. The answer key's count of records per code (Story 8 scenario 1) is compared before and after (T-AMIG-01).

## 3. Settings catalogue (FR-009 to FR-013; ADR-F034-03)

**New shared module `packages/settings-catalogue/`.** It has one `SettingDefinition` per non-access setting key, schema `contracts/setting-definition.schema.json`:

| Field | Meaning |
|---|---|
| `key` | the `srih_setting` key (F-005 pattern `^[a-z][a-zA-Z0-9.]*$`, ≤ 100) |
| `name` | plain-words name shown on screen |
| `description` | what it does |
| `kind` | one of `days`, `months`, `minutes`, `day-and-time`, `channel`, `percentage`, `list`, `fixed-text` (FR-010); and `whole-number`, `on-off` (Proposal, DEC-F034-04) |
| `unit` | the words after the value: "days", "months", "minutes", "%", "Canberra time", and so on |
| `limits` | per kind: `min`, `max` (numbers); `allowed` (channel values); `minItems`, `maxItems`, `itemKind`, `itemMin`, `itemMax`, `itemMaxLength` (lists); `maxLength` (fixed text); `refused` (values refused for this key) |
| `fsDefault` | the default it started from, as the value |
| `change` | `here` (this door); `read-only` with `readOnlyReason`; or `door` with the owning door (`PUT /api/v1/ai/switch`) |
| `ownedBy` | the feature that defined the setting (F-005, F-013, F-019, F-028, F-034, or a later one) |

How it is used:
- **FR-012:** a later feature adds a definition file under `packages/settings-catalogue/definitions/` and one line in its index. The admin area reads definitions from `GET /api/v1/admin/settings` and needs no change.
- **Access settings:** the seven keys of `ACCESS_SETTING_KEYS` (F-006) are **never** in the catalogue. The catalogue's test fails if one is added.

Value encoding in `srih_setting.value` (≤ 4,000):

| Kind | Stored text |
|---|---|
| number kinds | a decimal integer string, as today (`"6"`) |
| `channel` | the code |
| `fixed-text` | the text |
| `on-off` | `"true"` or `"false"` (as F-019's `ai.enabled`) |
| `day-and-time` | JSON `{"day":"monday","time":"07:00"}`; day `monday`..`sunday`; time `HH:MM` 00:00 to 23:59; always Canberra time (IANA `Australia/Sydney`, the pack's time rule, FS §9.6) |
| `list` | a JSON array |

A row whose text does not parse for its kind, or whose key has no definition and is not an access key, is shown as **Cannot be read**. It has no value, cannot be edited here, and is reported once as the diagnostic `setting_unreadable` with the key and reason only (spec edge case).

## 4. Settings shown in the admin area (FR-009 to FR-013, FR-024; DEC-F034-04)

Limits are **Proposals** (P-03), except where a source is named.

| Key | Name on screen | Kind | FS default (source) | Limits (min to max) | Change | Owned by |
|---|---|---|---|---|---|---|
| `review.months.personAndOrganisation` | Review period: person and organisation | months | 6 (FS §5.4) | 1 to 24 | here | F-005 |
| `review.months.position` | Review period: position | months | 3 (FS §5.4) | 1 to 24 | here | F-005 |
| `stale.days` | Stale relationship threshold | days | 60 (FS §5.4) | 1 to 365 | here | F-005 |
| `commitment.reminders` | Commitment reminders (days before the due date) | list of days | `[7,1,0]` (FS §5.4; "then weekly while overdue" fixed, DEC-F034-05) | 1 to 5 distinct items, each 0 to 90 | here | F-005 (format: F-034) |
| `notification.default.commitmentDue` | Commitment due soon or overdue (FS-NOT-01) | channel | `teams-and-email` (FS §6.17) | allowed: `teams`, `email`, `teams-and-email`, `weekly-digest`, `daily-teams-summary`, `none` | here | F-034 |
| `notification.default.positionSubmitted` | Position submitted for approval (FS-NOT-02) | channel | `teams` | as above | here | F-034 |
| `notification.default.positionDecided` | Position approved or returned (FS-NOT-03) | channel | `teams` | as above | here | F-034 |
| `notification.default.riskEscalated` | Risk escalated (FS-NOT-04) | channel | `teams-and-email` | as above, **`none` refused** (FS §6.17 "except risk escalation"). Users may not mute it (shown, fixed) | here | F-034 |
| `notification.default.reviewOverdue` | Review overdue (FS-NOT-05) | channel | `weekly-digest` | as above | here | F-034 |
| `notification.default.captureItemsWaiting` | New capture items waiting (FS-NOT-06) | channel | `daily-teams-summary` | as above | here | F-034 |
| `notification.default.ownerChanged` | Relationship owner changed (FS-NOT-07) | channel | `teams` | as above | here | F-034 |
| `notification.digest.dayAndTime` | Weekly digest day and time | day-and-time | Monday 07:00 Canberra time (FS-DQ-05, FS §9.6) | any day; 00:00 to 23:59 | here | F-034 |
| `measure.target.captureRate` | Target: capture rate | percentage | 80 (FS §11, "at least") | 1 to 100 | here | F-034 |
| `measure.target.sixWeekQuestion` | Target: six-week question | fixed-text | "Answered with sources; checked as accurate" (FS §11, with no person's name) | 1 to 500 characters, replaced whole | here | F-034 |
| `measure.target.briefingTime` | Target: briefing time | minutes | 5 (FS §11, "under") | 1 to 60 | here | F-034 |
| `measure.target.commitments` | Target: commitments with owner and due date | percentage | 100 (FS §11) | 1 to 100 | here | F-034 |
| `measure.target.aiTrust` | Target: AI lines that carry a source | percentage | 100 (FS §11; the permission-test part is a manual result, §6) | 1 to 100 | here | F-034 |
| `measure.target.use` | Target: pilot users active each week | percentage | 100 (FS §11 "every pilot user"; DEC-F034-09) | 1 to 100 | here | F-034 |
| `records.listPageSize` | Rows per list page | whole-number | 25 (F-013 DEC-F013-08) | 1 to 100 (F-005 port) | here | F-013 |
| `assistant.suggestedQuestions` | Suggested questions in Ask | list of text | the F-028 seed | 1 to 5 items, each 1 to 2,000 characters (F-028 ADR-F028-03) | here (F-028 DEC-F028-04 named F-034) | F-028 |
| `ai.enabled` | AI features on | on-off | true (F-019) | — | door `PUT /api/v1/ai/switch` (F-019) | F-019 |
| `sensitivity.levels` | Sensitivity levels | fixed-text | FS §5.4 | — | read-only: "Changed only with the access settings" (FR-013) | F-005 |
| `statusRating.scale`, `sentiment.scale` | Status rating scale, Sentiment scale | fixed-text | FS §5.4 | — | read-only: "Changed in Reference lists". After the CR-03 migration the rows are archived and not shown | F-005 |

Rules:
- **New rows:** the pack holds rows for every key above. The 8 notification rows and the 6 target rows are new (FR-033).
- **Refused values:** zero, a negative number, the wrong kind, and anything outside the limits are refused with `field: value` (FR-010).
- **Applying a change:** it applies from the next read of the setting. Nothing caches it (F-006 "next request" rule).
- **Notification defaults** apply to every user with no choice of their own. A user's own choice, including a mute, is F-032's and is not touched (FR-011).

## 5. Usage (FR-019 to FR-022; ADR-F034-04)

### 5.1 Week

A week runs from Monday 00:00 to the next Monday 00:00, Canberra time (`Australia/Sydney`), across daylight-saving changes. It is named by its Monday as `YYYY-MM-DD`. The "current week" is the one holding the backend's clock time. The "last full week" is the one before it.

### 5.2 `weekly-activity` (`srih_weeklyactivity`, new, CR-04)

| Field | Column | Type | Data class |
|---|---|---|---|
| `id` | `srih_weeklyactivityid` | uuid | general |
| `weekStart` | `srih_weekstart` | date (a Monday) | general |
| `user` | `_srih_user_value` | hub user id (uuid) | general-personal |
| `heldBusinessRole` | `srih_heldbusinessrole` | boolean | general-personal |
| `opened` | `srih_opened` | boolean | general-personal |

Rules:
- One row per (`weekStart`, `user`). It is written only by the backend service identity: create, and an update that only sets a flag to true (RS-23).
- **Class:** none, so every user token is refused (F-006 fail closed).
- **Purpose:** used only to count N and M (FR-022). No time, page, device or count of opens is held.
- **Retention:** DEC-F034-07, open for the compliance owner. Nothing is deleted in simulated mode.
- **Pilot user** (FR-021): a row with `heldBusinessRole` true. **Active user:** a row with `heldBusinessRole` and `opened` both true.
- **Business roles:** `engager`, `relationship_owner`, `se_lead`, `approver`, `data_steward`, `executive` (F-006 `role-identifiers.json`).

### 5.3 Weekly usage figures (reply `UsageReport`)

| Figure | Counted as (whole hub, count-only) |
|---|---|
| `pilotUsers` (M) | `weekly-activity` rows of the week with `heldBusinessRole` true |
| `activeUsers` (N) | the same rows with `opened` true |
| `captures` | `capture-item` rows with `createdOn` in the week (archived included) |
| `confirmations` | `capture-item` rows with status `confirmed` and `modifiedOn` in the week (Assumption, DEC-F034-06) |
| `aiSuggestions.made` | `ai-suggestion` rows with `time` in the week |
| `aiSuggestions.accepted`, `.edited`, `.rejected` | the same rows by `action` |
| `aiSuggestions.acceptedIncludingEdited` | `accepted` + `edited` |
| `hasActivity` | false when every figure above is 0 |

## 6. Success measures (FR-023 to FR-028)

**Measure ids, in page order:** `capture-rate`, `six-week-question`, `briefing-time`, `commitments`, `ai-trust`, `use`.

**Statuses:** `met`, `not-met`, `not-measured-yet`. On screen they are "Met", "Not met" and "Not measured yet", each with an icon (spec A-04).

**Status reasons:** `not-merged` (with `measuredBy`, the feature id), `no-data` (words "No data for this period"), `no-result` (no manual result yet).

| Measure | Where measured (FS id) | Target setting | Value and period | Status rule |
|---|---|---|---|---|
| `capture-rate` | FS-CAP-10 | `measure.target.captureRate` | F-018's published definition; F-018 is not merged | `not-measured-yet`, `not-merged`, `measuredBy: F-018` |
| `six-week-question` | FS-ASK-01 | `measure.target.sixWeekQuestion` (fixed text) | latest manual result `six-week-question`; period = its `checkedOn` | met when the latest result is met; `not-measured-yet` `no-result` when there is none |
| `briefing-time` | FS-BRF-01 | `measure.target.briefingTime` | F-030's published definition; not merged | `not-measured-yet`, `not-merged`, `measuredBy: F-030` |
| `commitments` | FS-COM-01 | `measure.target.commitments` | percentage (integer, rounded down) of the counted set (R-09: not archived, status `open`, `in-progress`, `done` or `overdue`) with `responsiblePerson` and `dueDate` both set; period = "now" | met when value ≥ target; `no-data` when the counted set is empty |
| `ai-trust` | FS-ACC-06 | `measure.target.aiTrust` | two parts: `ai-lines` (F-028 or F-030's published definition; **neither publishes one**, **Observed**) and `permission-tests` (latest manual result `ai-trust-permission-tests`) | met only when both parts are met; `not-measured-yet` when either part is not measured |
| `use` | FS-ADM-03 | `measure.target.use` | "N of M pilot users active" for the last full week; period = that week | met when M > 0 and N × 100 ≥ target × M (at the default 100: N = M, FR-025); M = 0 gives `not-measured-yet` and `no-data` |

**Manual measure result (`measure-result`, `srih_measureresult`, new, CR-04):**

| Field | Column | Limits | Data class |
|---|---|---|---|
| `id` | `srih_measureresultid` | uuid | general |
| `measure` | `srih_measure` | `six-week-question` \| `ai-trust-permission-tests` | general |
| `met` | `srih_met` | boolean | general |
| `checkedOn` | `srih_checkedon` | date, not after today (Canberra time) | general |
| `checkedBy` | `srih_checkedby` | 1 to 200 characters, the name of who checked | general-personal |
| `note` | `srih_note` | 0 to 1,000 characters | general |
| `createdOn`, `createdBy` | common | set by the store | general / general-personal |

Rules:
- **Class:** `totals` (CR-01). The hub administrator may create and view; every other role is refused.
- **Kept:** create-only, never changed or deleted (RS-22). The latest is the one with the latest `checkedOn`, then the latest `createdOn`.

## 7. Refusals (FR-004, FR-007, FR-010, FR-013, FR-014; R-14)

Every refusal uses F-006's `Problem` (no new type or property). `field` is fixed per rule:

| Rule | Status, type | `field` |
|---|---|---|
| Name empty, over 200, or the same as another value of the list (ignoring case, retired included) | 400 `bad_request` | `name` |
| Parent not in the same list, unknown, or would make the value its own ancestor | 400 `bad_request` | `parent` (stakeholder group: `parentGroup`) |
| A field the list does not have (for example `side` on a topic, `order` on a stakeholder group) | 400 `bad_request` | that field |
| Retiring the last active value of a list, or the last active role of a side | 400 `bad_request` | `active` |
| Adding a value to `status-rating` | 400 `bad_request` | `list` |
| Reorder list not the full set of the list's values, or a list with no set order | 400 `bad_request` | `values` |
| A setting value of the wrong kind, zero, negative, outside its limits, or refused for its key | 400 `bad_request` | `value` |
| A setting key with `change: door` (for example `ai.enabled`) sent to the generic door | 400 `bad_request` | `key` |
| A setting key that is an access setting, or `change: read-only`, sent to any F-034 settings door, by anyone | 403 `not_allowed`, logged, `access.denied` | — |
| Any F-034 change, or a read of usage or measures, by a caller without the right (F-006 decision) | 403 `not_allowed`, logged, `access.denied` | — |
| Stale `If-Match` | 412 `conflict` (DEC-F034-17) | — |
| Unknown setting key or reference value | 404 `not_found` | — |
| The log cannot be written | 503 `log_unavailable`; nothing changed (F-006 FR-017) | — |
| Setting store down | 503 `unavailable` | — |
| Over the per-client limit | 429 `throttled`, `Retry-After` 1 to 60 (F-004 profile) | — |
| No token, or a token that fails F-004's checks | 401 `not_signed_in` | — |

A save that names a retired value on a business record keeps F-014's and F-005's refusal (`retired_value`, RS-07 and RS-21). F-034 does not redefine it.

## 8. Change log entry and event (FR-003, FR-017; CR-02, CR-05)

An F-006 access-log entry (`AccessLogEntryRow`, **Observed** `packages/canonical-model/types.ts:324-358`) has:
- `actingUser`, `time` (store), `requestId`;
- `action` (`create` | `edit` | `settings-change`, unchanged), `outcome`;
- `recordTable`, `recordIds` (one id), `settingKey` (settings);
- **new** `oldValue` and `newValue`.

`oldValue` and `newValue`:
- are JSON text of the changed fields only, for example `{"name":"Cooling"}` → `{"name":"Cooling down"}`, or the setting's stored text;
- hold at most 4,000 characters;
- are accepted by the writer only when `recordTable` is in class `configuration` or `totals` and `settingKey` is not an access key. In every other case the writer refuses the entry, so business-record values can never be logged (F-006 FR-017 holds).

One `admin.action` security event is sent per allowed change (CR-02; F-008's nine fields). The `detail` is `action=<create|edit>;table=<srih_…>;door=backend-for-frontend;requestId=<id>` and holds no value. A failed send does not undo the entry.

## 9. Access classes (CR-01)

| Kind (table or virtual) | Class | Who |
|---|---|---|
| `srih_interactiontype`, `srih_ratingvalue` (new) | `configuration` | view: every role holder; create, edit: hub administrator (F-006 `ROLE_RIGHTS`, unchanged) |
| `hub-totals` (virtual: usage and measure figures) | **`totals` (new class)** | view: hub administrator only |
| `srih_measureresult` (new) | `totals` | view, create: hub administrator only; no edit, no delete |
| `srih_weeklyactivity` (new) | none | no user token; backend service identity only (P6) |

## 10. Access report view (FR-035; F-008, reused)

The page shows F-008's `AccessReport` exactly as `GET /bff/v1/security/access-report` returns it (`elevation-api.openapi.yaml` 1.1.0: `from`, `to`, `entries[]` as `ElevationRequestView`, `nextPageToken`). It is oldest first, one page at a time, with `pageSize` 50.
- **Columns:** requester id, approver id, role, scopes opened, levels opened, reason, requested minutes, submitted, actual start, approved end, actual end, outcome, refusal code, end reason. They are F-008 FR-008's fields as the door names them.
- **Refusals:** F-008's 400 titles (`not_a_date`, `from_after_to`, `outside_retention`) are shown beside the period.
- F-034 stores nothing.

## 11. Pack additions and answer-key entries (FR-033, FR-034)

**Module `data/synthetic/admin-items.ts`** (generator, by script only):
- **Topics:** at least 2 parents with 1 child each.
- **Categories:** at least 1 parent and 1 child in the `category` list.
- **Interaction types:** the six FS-INT-01 types; `briefing` internal only.
- **Rating values:** the 4 status-rating and 3 sentiment rows.
- **Retired values:** one retired value per list kind, each carried by at least one record or link:
  - role "Former Liaison" and stakeholder group "Former Precinct Forum" (existing, **Observed**);
  - a retired topic on an interaction;
  - a retired category on an issue;
  - a retired organisation type on an organisation;
  - interaction type `informal`;
  - status-rating `cooling` on 2 new assessments;
  - sentiment: none retired; reinstating `cooling` covers the scale case.
- **Settings:** the 8 notification rows and 6 target rows; `commitment.reminders` as `[7,1,0]`.
- **Weekly activity:** rows for the two full weeks before T (T = 2026-12-01). At least one pilot user is not active in one week, and one leaver holds a business role in the first week only.
- **Capture items and AI suggestions:** capture items in each status (`new`, `confirmed`, `dismissed`) and AI suggestions in each action, dated in those two weeks. Their text fields are built by rule from existing pack items' ids, with no prose.
- **Commitments:** one `cancelled`, one archived, and **exactly one** with no `dueDate`. That one is marked `migratedLegacy: true` in the pack item and the answer key (FS-MIG-01, FS-MIG-03), not in a store column.
- **Manual results:** one per manual measure. "Who checked" is the display name of an invented seeded user.
- **Access report:** submitted times for F-008's elevation inputs (CR-08); the periods the answer key needs.

**Answer key `answer-key/admin-answer-key.json`** (builder `data/synthetic/admin-answer-key.ts`; schema `contracts/admin-answer-key.schema.json`) holds:
- `referenceLists`: each list's values, order, side, parent and state;
- `pickLists`: the active values a seeded engager gets, before and after each step of `scriptedChanges`;
- `retiredCarriers`: the records and links that carry each retired value;
- `codeCounts`: records carrying each interaction type and scale value;
- `settings`: each key's start value and the values to refuse;
- `usageWeeks`: the figures for each week;
- `measures`: each measure's target, value and status, before and after the scripted target change and manual result;
- `doorOutcomes`: each seeded user × each F-034 door, `allowed` or `refused`;
- `navigation`: Admin and Access report shown or not, per seeded user;
- `accessReportPeriods`: the expected entries per period.

Each entry names its `seedItemIds` and `testIds`. The key is written before the items, with a generation log (SYN-KEY-01), and is never loaded into the hub (T-ADKEY-03).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `packages/canonical-model/schemas/*.schema.json` (role, stakeholder-group, topic, category, setting, interaction, assessment, commitment, capture-item, ai-suggestion, common) | as merged | Observed |
| `specs/005-record-store-connector-and/data-model.md` | merged F-005 | `867e12f0f8bb` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | 1.1.0 | see plan |
| `specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml` | 1.1.0 | `4869ac9db63e` |
| `governance/baseline/functional-spec.md` (§5.2, §5.4, §6.17, §8.4, §11) | v1.5 | `40af607252ed` |
