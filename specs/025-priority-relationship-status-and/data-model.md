# Data model — F-025 Priority, relationship status and heat map

**Ready for review.** F-025 adds **no table and no column**. It reads existing tables (F-005), adds two setting rows,
reuses one, and defines the views its doors return. Names in this file are the names used in `plan.md`, the contract
`contracts/relationship-bff.openapi.yaml` and the UI contract `contracts/relationship-screens-ui.md`; one spelling each.

## 1. Stored data (existing; F-005)

### 1.1 Assessment (`srih_assessment`, `packages/canonical-model/schemas/assessment.schema.json`, Observed)

| Field | Type | Data class | Secured | F-025 use |
|---|---|---|---|---|
| `id` | uuid | general | – | UUID v5 of (stakeholder, caller, Idempotency-Key) on create (research R-06) |
| `stakeholder` | uuid → person or organisation | general-personal | – | set from the path; required |
| `statusRating` | `strong` \| `steady` \| `cooling` \| `at-risk` | opinion | x-secured | **required** (DEC-F025-02); shown as "Relationship status" |
| `sentiment` | `positive` \| `neutral` \| `negative` \| null | opinion | x-secured | optional |
| `power`, `proximity`, `interest`, `urgency` | integer 1–5 | opinion | x-secured | **required** each |
| `priorityScore` | number, read-only | opinion | x-secured | **never written, never read, never returned** (R-04). The 6 placeholder rows keep their stored 3 |
| `comment` | string ≤ 4,000 or null | opinion | x-secured | optional |
| `assessedBy` | uuid → hub user | general-personal | – | the signed-in user; not a request property (FR-003) |
| `assessedOn` | date-time | general-personal | – | the backend's time of saving; not a request property (FR-003) |
| `scope`, `sensitivity` | common | general | – | taken from the stakeholder by the store's `child-of:<stakeholder>` rule (`table-rules.ts:43`); not a request property |
| `createdOn`, `version`, `state` | common | general | – | `createdOn` orders equal `assessedOn` (R-03); `state` is always `active` (append-only) |

**Rules added by this feature** (CR-F025-01, CR-F025-02):

- **AS-1 append-only**: no role may edit or delete an assessment (F-006 part B); the records mock refuses update and
  archive of `srih_assessments` (RS-22). The hub has no change or delete path; `refuseAssessmentChange` and
  `refuseAssessmentDelete` answer every attempt (FR-004).
- **AS-2 who records**: F-006 `create` on `srih_assessment` needs `owned-stakeholder-assessment` (the caller is a current
  primary or secondary owner of the stakeholder), and F-025 asks that the caller's hidden fields for `assessment` are
  empty (column profile). Both must hold (FR-001; Q1).

### 1.2 Read only by F-025

| Table | Fields read | Why |
|---|---|---|
| `srih_person` | `id`, `fullName`, `organisation`, `state`, `sensitivity` | list rows, heat map rows (current organisation) |
| `srih_organisation` | `id`, `name`, `state`, `sensitivity` | list rows, heat map rows |
| `srih_relationshipassignment` | `stakeholder`, `internalUser`, `assignmentType` (`primary-owner`, `secondary`, `steward`), `start`, `end` | current owners (F-014 `currentAssignments`); a `steward` row never makes an owner |
| `srih_link`, `srih_interaction` | as F-014's `contactOf` and `peopleSeenInRole` | last confirmed contact (R-09); role filter |
| hub users | name | `HubUserRef` (F-014 `hubUserNamesOf`) |
| `srih_setting` | `key`, `value`, `version` | the three settings of §3 |

Archived stakeholders (`state = archived`) are left out of every list, map, heat map and needs-attention list; their
assessments stay in their history (spec edge case).

## 2. Worked-out values (never stored)

| Name | Definition | Where defined (one place) |
|---|---|---|
| **latest assessment** | first of the stakeholder's assessments ordered `assessedOn` desc, `createdOn` desc, `id` desc (R-03) | `services/bff/src/relationships/latest-assessment.ts` `latestAssessmentOf` |
| **relationship status** | `statusRating` of the latest assessment; `not-assessed` when none | `relationship-status.ts` `relationshipStatusOf` |
| **weighted sum** | `Σ weightₖ × scoreₖ` over power, proximity, interest, urgency of the latest assessment | `priority-order.ts`; never returned (Q3) |
| **position** | 1-based place in the priority order: weighted sum desc, then display name (en-AU), then id | `priority-order.ts` |
| **last contact** | F-014 `lastContactOf` (confirmed only, link date); organisation: latest over its people the user may open | reused, `register/linked-records.ts:79` |
| **days without contact** | whole Canberra calendar days from last contact to today | `needs-attention.ts` |
| **needs attention** | status in `relationships.attentionStatuses` (column-profile holders only), or last contact exists and days > `stale.days` | `needs-attention.ts` |
| **current owner** | a `primary-owner` or `secondary` assignment with no end or an end still to come | reused, F-014 `currentAssignments` |

### 2.1 Relationship status values (one list, used everywhere)

| Value | Word on screen | Icon | Token (FR-013, F-050) |
|---|---|---|---|
| `strong` | Strong | `status-good` | `color.status.good` |
| `steady` | Steady | `status-steady` | `color.status.steady` |
| `cooling` | Cooling | `status-cooling` | `color.status.cooling` |
| `at-risk` | At risk | `status-risk` | `color.status.risk` |
| `not-assessed` | Not assessed | `status-none` | `component.card.background` (neutral) |
| (masked) | Hidden | `lock` | `component.card.background` (neutral) |

`not-assessed` is a view value only; it is never stored. "Hidden" is not a value: the field is `null` and named in
`maskedFields`.

### 2.2 Reasons a stakeholder needs attention

| `reason.kind` | Words | Who gets it |
|---|---|---|
| `status` | "Relationship status At risk" (or the status set, e.g. "Relationship status Cooling") | column-profile holders only |
| `no-contact` | "No interaction for 74 days" (the days) | everyone who may open the stakeholder |

## 3. Settings (rows of `srih_setting`; `contracts/relationship-settings.schema.json`)

| Key | Value (JSON) | Default (pack) | Rules | New or existing |
|---|---|---|---|---|
| `relationships.priorityWeights` | `{"power":1,"proximity":1,"interest":1,"urgency":1}` | equal (P-01) | each integer 0–10; at least one > 0; exactly these four keys | **New** |
| `relationships.attentionStatuses` | `["at-risk"]` | At risk | 1 to 4 distinct values of `strong`, `steady`, `cooling`, `at-risk` | **New** |
| `stale.days` | `60` | 60 (FS 5.4) | integer 1–3,650 | **Existing** (F-003 `hub-records.ts:245`); reused (P3) |

Written only by the hub administrator (F-006 configuration rights), each with `If-Match` (row version, or `new` when
no row exists). A refused change keeps the earlier value. A missing or unreadable row fails closed: `settingsReady:
false` on the views that need it, nothing ordered or flagged (P7). Every change is in the change history (FR-021).

## 4. Views returned by the doors (`contracts/relationship-bff.openapi.yaml`)

| View | Holds | Door |
|---|---|---|
| `StakeholderAssessmentsView` | `stakeholder`, `assessmentAccess`, `relationshipStatus`, `latest`, `history[]` (newest first, ≤ 200), `trend[]` (oldest first), `historyComplete`, `canRecord`, `maskedFields` | `getStakeholderAssessments`; also the 201 reply of `recordAssessment` |
| `AssessmentEntry` | `id`, `relationshipStatus`, `sentiment`, `power`, `proximity`, `interest`, `urgency`, `comment`, `assessedBy`, `assessedOn` | inside the view |
| `TrendPoint` | `assessedOn`, `relationshipStatus` | inside the view |
| `PriorityPage` | `assessmentAccess`, `settingsReady`, `rows[]` (`PriorityRow`), `total`, `complete`, `pageSize`, `nextCursor` | `listPriority` |
| `PriorityRow` | `position`, `stakeholder` (`StakeholderRef`), `organisation`, `relationshipStatus`, `primaryOwner`, `latestAssessedOn` — **no score** | `listPriority` |
| `PriorityMapView` | `assessmentAccess`, `settingsReady`, `points[]`, `total`, `complete` | `getPriorityMap` |
| `MapPoint` | `power`, `interest`, `urgencyStep`, `count`, `members[]` (≤ 20: stakeholder, relationship status, urgency, position) | `getPriorityMap` |
| `HeatMapView` | `assessmentAccess`, `rows[]` (organisation, `cells[5]`), `complete` | `getHeatMap` |
| `HeatCell` | `column` (`strong` … `not-assessed`), `count` | `getHeatMap` |
| `PeoplePage` | `assessmentAccess`, `people[]` (`StakeholderRef`), `total`, `complete`, `nextCursor` | `listHeatMapCell` |
| `NeedsAttentionPage` | `settingsReady`, `items[]` (stakeholder, `owned`, `reasons[]`), `total`, `complete`, `nextCursor` | `listNeedsAttention` |
| `RelationshipSettingsView` | the three settings with their versions (each nullable) | `getRelationshipSettings` and the three change doors |

`StakeholderRef` = `{kind: person|organisation, id, name, sensitivity}` (archived stakeholders are never listed, so no
flag is needed). `OrganisationRef` = `{id, name}` or null. `maskedFields` uses the contract's field names
(`relationshipStatus` for the stored `statusRating`). Scope is never returned (FS
9.6). A count is never above the number of records the user may open.

## 5. Refusals (each maps to one UI-06 message in `relationship-screens-ui.md`)

| Reason (`problem.reason`) | Status / kind | When | Field named |
|---|---|---|---|
| `assessment_not_allowed` | 403 `not_allowed` | caller is not a current primary or secondary owner, or lacks the column profile (one reason for both, so the reply does not tell which, Story 1 sc. 6 and 7) | – |
| `assessments_are_kept` | 403 `not_allowed` | any change or delete of an assessment (FR-004) | – |
| `out_of_range` | 400 `bad_request` | power, proximity, interest or urgency not a whole number 1–5 | the field |
| `not_on_scale` | 400 `bad_request` | relationship status or sentiment not on its scale | the field |
| `required` | 400 `bad_request` | relationship status or a score missing | the field |
| `too_long` | 400 `bad_request` | comment over 4,000 characters | `comment` |
| `not_settable` | 400 `bad_request` | a request names `assessedBy`, `assessedOn`, `priorityScore`, `scope`, `sensitivity` or `stakeholder` | the field |
| `weights_invalid` | 400 `bad_request` | a weight not 0–10, all weights 0, or a key missing or extra | `weights` or the key |
| `statuses_invalid` | 400 `bad_request` | empty, repeated or unknown status | `statuses` |
| `days_invalid` | 400 `bad_request` | days not a whole number 1–3,650 | `days` |
| `stakeholder_archived` | 400 `bad_request` | recording an assessment of an archived stakeholder | `stakeholder` |
| (none) | 404 `not_found` | stakeholder missing or one the user may not open: one body for both | – |
| (none) | 412 `conflict` | stale setting `If-Match` | – |
| (none) | 403 `not_allowed` | a settings change by anyone but the hub administrator | – |

Store and log failures use F-006's and F-013's kinds unchanged: `throttled` (429), `unavailable`,
`log_unavailable`, `outcome_unknown` (503).

## 6. Answer key entry (test only; `contracts/relationship-answer-key.schema.json`)

One entry per FR-025 case and seeded user: latest assessment and relationship status; list order and map points under
each weights configuration; heat-map cells and colours per filter; needs-attention list and reasons per threshold
configuration; `ASM-COOLING` trend points; what a holder and a non-holder receive per surface; save outcomes; the
backend (SYS-006) and the expected connector-test result. Never loaded by the hub or a mock (FR-026).

## Sources used

As `plan.md` "Sources used".
