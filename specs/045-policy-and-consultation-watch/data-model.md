# Data model: F-045 Policy and consultation watch

**Status**: Proposal for G3. Labels as in `plan.md`. Spellings in this file are the ones the contracts
(`contracts/policy-watch-bff.openapi.yaml`, `contracts/record-store-f045-delta.md`) and the plan use. Glossary terms
"watch item", "link suggestion" and "watch link" are proposed (P-02); the code uses `watchItem`, `suggestion`,
`watchLink`.

## 0. What is reused, not redefined (P3)

| Concept | Defined by | Used here as |
|---|---|---|
| Issue (`srih_issue`), `status` `open` \| `closed`, `isOpenIssue` | F-022 (`packages/canonical-model/schemas/issue.schema.json`; `services/bff/src/issues/issue-status.ts`) | Suggestion target; only `isOpenIssue` issues are suggested (A-03) |
| Person (`contact`), `personType` `external` \| `internal`, `personStatus`, `organisation` | F-014 | Suggestion target; only `external`, `personStatus: active`, `state: active` people are suggested |
| Organisation and unit (`account`, `parentOrganisation`) | F-014 (`services/bff/src/register/visible-organisation.ts`) | Publishing organisation match and its units (FS-REG-07) |
| Person link (`srih_link`: `person`, `artefact`, `role`, `linkType`, `roleSource`, `linkDate`) and role side (`srih_role.side` `stakeholder` \| `client`), `checkPersonLink` | F-014, F-022 (`services/bff/src/commitments/commitment-links.ts`) | Watch link to a person (CR-F045-01 adds `srih_watchitem` to the link's artefact tables) |
| Common columns `id`, `scope`, `sensitivity`, `state` (`active` \| `archived`), `version`, `responsiblePerson`, `createdOn`, `modifiedOn` | F-005 (`common.schema.json`) | Every new table |
| `RecordScope` `network` \| `retail-facing` \| `network-and-retail-facing` \| `hub-wide`; sensitivity `general` \| `sensitive` \| `restricted` | F-005, F-006 | Watch item scope and sensitivity (FR-005) |
| `PolicyItem`, `Consultation`, `ReadPosition`, `SubmissionReceipt`, `SubmissionStatus` `received` \| `under_review` \| `closed` | F-037 (`connectors/public-sources/port.ts`) | Input of the watch read and the receipt read; field names copied |
| Access-log entry (`withChangeLogged`, `refusedAndLogged`, `AccessLogEntryInput`) | F-006 | Audit of FR-014 |
| Setting definitions (`packages/settings-catalogue`, `setting-definition.schema.json`) | F-034 | Watch settings (§6) |
| Problem body, `Idempotency-Key`, `X-Request-Id`, `If-Match` | F-006, F-014 | Every door |

**Defined for the first time here**: the five tables of §1, `WatchItemKind`, `ConsultationStatus`,
`SuggestionOutcome`, `ReceiptCheckState`, the refusal reasons of §8, the five setting keys of §6, the access-log
`detail` values of §7, and the answer-key entry of §9.

## 1. New tables (record store, SYS-006 / CON-08)

All five are `SIMULATED_ONLY_TABLES` until the real Dataverse solution exists (DEC-F005-02); outside simulated mode
CON-08 answers `unavailable` for them (as F-022's tables do). Store rules: `contracts/record-store-f045-delta.md`.

### 1.1 `srih_watchitem` (watch item)

| Field | Type and limits | Data class | Set by | Notes |
|---|---|---|---|---|
| `id` | uuid | general | store | |
| `kind` | `policy_item` \| `consultation` (`WatchItemKind`) | public | watch read | From F-037 `itemKind`; a consultation read by `readOpenConsultations` is `consultation` |
| `sourceId` | string 1–64, `^[A-Za-z0-9-]+$` | general | watch read | Approved source id, e.g. `SYS-013-feeds-mock` |
| `sourceItemId` | string, `^PACK-ITEM-7[23][0-9]{4}$` in simulation; 1–100 otherwise | public | watch read | **Unique with `sourceId`** (FR-002) |
| `title` | string 1–300 | public | watch read | Plain text (FR-015) |
| `organisationName` | string 1–200 | public | watch read | Publishing organisation as the source spells it |
| `publishedAt` | date-time | public | watch read | |
| `link` | `https://` uri, max 500 | public | watch read | Source address |
| `opensAt`, `closesAt` | date-time, consultation only | public | watch read | `closesAt` may change on re-publication (US4-4) |
| `questions` | array ≤ 30 of string 1–500, consultation only | public | watch read | Questions for response (FR-004) |
| `paperLink`, `paperTitle`, `paperPublishedAt` | uri ≤ 500, string ≤ 300, date-time; consultation only | public | watch read | Paper is never fetched (FR-004) |
| `lastSeenAt` | date-time | general | watch read | Time of the last read that returned the item |
| `scope`, `sensitivity` | common | general | watch read, from settings §6 | Fixed from the moment of storing (FR-005) |
| `responsiblePerson` | uuid | general | watch read, from settings §6 | |
| `state` | `active` only | general | store | A watch item is never archived or deleted (FR-008) |

**Derived, never stored**: `consultationStatus` = `open` when `closesAt` is after the hub clock's now, else `closed`
(FR-003; a closing date equal to now is `closed`). Policy items have no status.

### 1.2 `srih_watchitemissue` (watch link to an issue)

| Field | Type | Data class | Notes |
|---|---|---|---|
| `id` | uuid | general | |
| `watchItem` | uuid → `srih_watchitem` | general | |
| `issue` | uuid → `srih_issue` | general | |
| `linkSource` | `suggestion` \| `by_hand` | general | |
| `linkedBy`, `linkedOn` | uuid (hub user), date-time | general-personal, general | Store-set from the caller |
| `removedBy`, `removedOn` | uuid, date-time; set when `state` becomes `archived` | general-personal, general | Store-set |
| `scope`, `sensitivity` | pair-stricter of the two ends (`x-scope-rule: pair-stricter:srih_watchitem,srih_issue`) | general | As F-022's `srih_issueinteraction` |
| `state` | `active` \| `archived` | general | Removal archives (US2-6); rows are never deleted |

At most one `active` row per (`watchItem`, `issue`). A row is returned only to a caller who may open both ends.

### 1.3 Watch link to a person: `srih_link` (existing, F-014)

Row `{person, artefact: "watchitem:<id>", role, linkType: "mentioned", roleSource: "user", linkDate}`, exactly as
F-022 writes issue links. `role` is one `srih_role` row with `side: stakeholder` (external people only are suggested
or linked; `checkPersonLink` refuses a side mismatch). Removal sets `state: archived` (CR-F045-01 allows archiving a
`watchitem:` link; issue links stay never-archived as F-022 decided). Scope `link-stricter` as today.

### 1.4 `srih_watchdecision` (outcome of a link suggestion)

One row per decided suggestion; **unique on (`watchItem`, `targetKind`, `target`)**, so exactly one decision takes
effect (US2-11, ADR-F045-02).

| Field | Type | Data class | Notes |
|---|---|---|---|
| `id` | uuid | general | |
| `watchItem` | uuid | general | |
| `targetKind` | `person` \| `issue` | general | |
| `target` | uuid | general | |
| `outcome` | `accepted` \| `rejected` (`SuggestionOutcome`) | general | |
| `decidedBy`, `decidedOn` | uuid, date-time | general-personal, general | Store-set |
| `link` | uuid, accepted only | general | The `srih_link` or `srih_watchitemissue` row made |
| `scope`, `sensitivity` | pair-stricter of watch item and target | general | A user who cannot open the target never sees the row |

A suggestion is **not** stored; only its decision is (FR-006). `rejected` hides the pair from every user (P-01,
DEC-F045-05).

### 1.5 `srih_watchreceipt` (submission receipt, as shown)

| Field | Type | Data class | Notes |
|---|---|---|---|
| `id` | uuid | general | |
| `watchItem` | uuid → a `consultation` watch item | general | |
| `receiptId` | `^RCPT-[A-Z0-9]{8}$` (13 characters) | general (not published; OI-04) | **Unique with `watchItem`** (same receipt twice is kept once) |
| `lodgedAt` | date-time | general | From CON-16 |
| `status` | `received` \| `under_review` \| `closed` | general | Last stored status |
| `lastCheckedAt` | date-time | general | Time of the stored status |
| `recordedBy`, `recordedOn` | uuid, date-time | general-personal, general | Store-set |
| `statusStoredBy` | uuid | general-personal | Who opened the page when the status was last stored (FR-014) |
| `scope`, `sensitivity` | those of the watch item | general | |

### 1.6 `srih_watchreadposition` (read position and read health)

One row per (`sourceId`, `feed`), `feed` = `policy_items`.

| Field | Type | Data class | Notes |
|---|---|---|---|
| `sourceId`, `feed` | as above | general | Unique together |
| `since`, `seenAtSince` | date-time, array ≤ 201 of item ids | general | F-037 `ReadPosition` fields |
| `lastSuccessAt` | date-time or empty | general | Shown on the watch list (US4-1) |
| `lastAttemptAt` | date-time | general | |
| `lastOutcome` | `succeeded` \| `failed` | general | |
| `lastFailureCategory` | F-002 `SharedErrorCategory` or empty | general | Never shown raw; mapped to words |
| `scope`, `sensitivity` | `policyWatch.itemScope`, `general` | general | Visible to the users who may see watch items |

## 2. States and transitions

| Entity | States | Transitions |
|---|---|---|
| Watch item | stored (`active`) | created or updated by the watch read only; never archived or deleted |
| Consultation (derived) | `open` → `closed` | when the hub clock passes `closesAt`; back to `open` only if re-published with a later `closesAt` (US4-4) |
| Suggestion (computed, per viewer) | shown → `accepted` \| `rejected` (decision row) | accept or reject by a Q4 user; a decision is final for the pair |
| Watch link (issue or person) | `active` → `archived` | made by accept or by hand; removed (archived) by a Q4 user |
| Receipt | recorded → status refreshed | recorded by a Q4 user; status stored by `getWatchItem` for a Q4 user (DEC-F045-04, DEC-F045-22), never by the list |
| Accepted suggestion | link made → decision row written | link first, then decision row; a failure between leaves a link with no decision, completed by the next accept (DEC-F045-23) |
| Read position | unchanged ↔ advanced | advanced only after every item of the read is stored (FR-001) |

## 3. Suggestion rule (Q2; ADR-F045-02)

For viewer V and watch item W, evaluated when V opens W or the watch list, reading **as V**:

1. `orgs` = organisations V may open whose `name` equals `W.organisationName` exactly after trimming (DEC-F045-09),
   plus every unit under them by `parentOrganisation`, at any depth (F-014 tree).
2. People: `contact` rows V may open with `personType = external`, `personStatus = active`, `state = active`,
   `organisation ∈ orgs`, and `scope = W.scope`.
3. Issues: `srih_issue` rows V may open with `isOpenIssue(status)`, `state = active`, `scope = W.scope`, linked by an
   `active` `srih_link` to a person of step 2.
4. Remove every target with a `srih_watchdecision` row for W (any outcome), and every target already linked to W by an
   `active` link. A target linked with no decision row (the decision write failed after the link, DEC-F045-23) is
   removed from the suggestions too, and shows under the item's links; the next accept of that pair completes it by
   writing only the decision row (the accept door treats "active link, no decision" as completable, not as
   `not_suggested`). Reject of such a pair is 409 `not_suggested`.
5. Order people by `fullName`, issues by `title`; at most 50 of each (DEC-F045-13); `moreNotShown: true` if cut.

Not used: AI, scores, ranks, any field of the person other than `organisation`, `personType`, `personStatus`, `state`
and `scope` (NFR-PRV-02).

## 4. Who may do what (Q4)

| Action | Rule |
|---|---|
| See a watch item, its links, suggestions and receipt status | F-006 `view` on the watch item (scope and clearance) |
| Accept, reject, link, unlink, record a receipt | Role `strategy-and-engagement-lead` or `data-steward` with F-006 `edit` on the watch item **and** `view` on the target; an issue link also needs `edit` on the issue (F-022 FR-002) |
| See a receipt identifier | Q4 roles only (DEC-F045-08); others see status and lodged time |
| Store a refreshed receipt status | Only `getWatchItem`, and only when the viewer has the Q4 right on the item (DEC-F045-04) and the status differs from the stored one or the stored `lastCheckedAt` is at least 5 minutes old (DEC-F045-22). `listWatchItems` never stores. Otherwise the fresh status is shown, not stored. If the access-log write behind the store fails, nothing is stored and the status is shown with `statusStored: false` and a `statusNote` |
| Complete an accepted pair | A Q4 user's accept of a pair that has an active link and no decision row writes only the decision row (DEC-F045-23) |
| Change watch settings | Hub Administrator through F-034's `changeAdminSetting` |
| Create or update watch items and the read position | Only `MOCK-RECORDS-POLICY-WATCH-PERSONA` (live: the listed watch read identity, OI-F045-SVC) |

## 5. Validation rules

| Rule | Where | Refusal |
|---|---|---|
| Receipt id `^RCPT-[A-Z0-9]{8}$` | BFF edge, before any call | 400 `field: receiptId`, fixed message that does not repeat the input (US3-6) |
| Receipt known at the portal | CON-16 `not_found` | 409 `refused` `receipt_not_found`; nothing stored |
| Receipt's consultation is this item | `consultationItemId === W.sourceItemId` | 409 `refused` `receipt_other_consultation`, with `receiptConsultationTitle` (the consultation title of the receipt) |
| Receipt only on a `consultation` | kind check | 409 `refused` `not_a_consultation` |
| Person link role | exactly one `srih_role` with `side: stakeholder` | 400 `field: role` (missing or retired); 409 `role_side_mismatch` |
| Target in W's scope and openable | step 2/3 rules | 400 `link_target_not_found` (same reply for hidden and missing; FS-ACC-03) |
| Decision on a pair already decided | unique key | 409 `refused` `already_decided`, `decidedByRole`, `decidedOutcome` |
| Accept a target no longer suggested (archived, closed, out of scope) | re-evaluated at accept time | 409 `refused` `not_suggested` |
| Approved sources | F-034 list setting with `allowed` | 400 `field value` and an access-log `refused` entry (CR-F045-05) |

## 6. Settings (F-034 catalogue; owned by F-045)

| Key | Kind | Limits | Default (`fsDefault`) | Source |
|---|---|---|---|---|
| `policyWatch.readIntervalDays` | `days` | min 1, max 7 | 1 | Q5 (Proposal) |
| `policyWatch.approvedSources` | `list`, `itemKind: text` | minItems 0, maxItems 2, `allowed`: `SYS-013-feeds-mock`, `SYS-023-portal-mock` | both | FR-013; OI-F045-SRC |
| `policyWatch.itemScope` | `channel` | `allowed`: `network`, `retail-facing`, `network-and-retail-facing`, `hub-wide` | `network` | Q3 |
| `policyWatch.itemSensitivity` | `channel` | `allowed`: `general`, `sensitive`, `restricted` | `general` | Q3 |
| `policyWatch.itemResponsiblePerson` | `fixed-text` | maxLength 36 (a hub user id of a data steward in the scope) | the first seeded Network data steward (DEC-F037-17 rule) | FR-019 |

The scope and sensitivity settings apply to the one item source the list may hold today (the feeds mock; the portal
mock is a receipt source, not an item source). A second item source needs its own pair, decided with OI-F045-SRC
(DEC-F045-06). A change applies to watch items stored after it; stored items keep their values (FR-005).

## 7. Audit (FR-014; F-006 access log)

| Event | `action` | `recordTable` | who | `detail` |
|---|---|---|---|---|
| Watch item stored or updated by the watch read | `create` / `edit` | `srih_watchitem` | `MOCK-RECORDS-POLICY-WATCH-PERSONA`. This is the store's own change history for the job's watch-item writes, part of writing watch items. It is **not** an access-log write by the job | `watchItemStored` |
| Suggestion accepted | `create` | `srih_watchdecision` | user | `suggestionAccepted` |
| Suggestion rejected | `create` | `srih_watchdecision` | user | `suggestionRejected` |
| Link made by hand | `create` | `srih_watchitemissue` / `srih_link` | user | `watchLinkMade` |
| Link removed | `archive` | as above | user | `watchLinkRemoved` |
| Receipt recorded | `create` | `srih_watchreceipt` | user | `receiptRecorded` |
| Receipt status stored | `edit` | `srih_watchreceipt` | user who opened | `receiptStatusStored` |
| Approved-source change refused | `edit`, outcome `refused` | `srih_settings` | Hub Administrator | `sourceNotApproved` |

Shown suggestions are not logged (FR-014). No receipt identifier, title or name is put in `detail`.

**The job's refusal of an unapproved source** (FR-013) is not a row here: the job writes no access-log entry and no
other hub record. It is logged only in the job's operational log (CF-11: target, operation, outcome, reason
`sourceNotApproved`; no payload), and no hub table gains a row (DEC-F045-21). The access-log `sourceNotApproved` entry
above belongs to the Administrator's refused change of the list only.

## 8. Refusal reasons (added to F-006's Problem `reason` enum by CR-F045-03)

`already_decided`, `not_suggested`, `receipt_not_found`, `receipt_other_consultation`, `not_a_consultation`.
Reused unchanged: `role_side_mismatch`, `link_target_not_found` (F-022), `log_unavailable`, `conflict`.

## 9. Synthetic pack additions (FR-018 to FR-022)

Generator files: `data/synthetic/policy-watch-plan.ts`, `policy-watch-items.ts`, `policy-watch-answer-key.ts`, templates
`data/synthetic/content/policy-watch-templates.json`. Pack version: next free minor at rebase (**Observed** today
`2.31.0`, so `2.32.0` if still free; DEC-F045-12). Every seed in `data/synthetic/seeds/` (25 files, **Observed**) is
re-derived in the same change.

| FR-022 case | Pack inputs (generated) | Seeded into |
|---|---|---|
| Organisation with people and an Open issue | People and an Open issue linked to them, in the B4 publishing organisation ("City and Environment Directorate") and in one unit of it | SYS-006 |
| B4 consultation with a suggested storyline-B Open issue | `PACK-ITEM-730001` (F-037); issue from storyline B linked to a person of that organisation | SYS-013, SYS-006 |
| `policy.publish` consultation and its suggestions | `PACK-ITEM-730003` (F-037, engine-held) and people of its organisation | SYS-013 (engine), SYS-006 |
| Organisation with no people | A policy item of an organisation with no register people (new `72nnnn` item if `720002`'s organisation has people) | SYS-013 |
| People linked only to Closed issues | An organisation whose people's issues are all `closed` | SYS-006 |
| Issue above a Network user's clearance | An Open issue at `sensitive`; expected hidden from the `general` Network engager and shown to the `sensitive`/`restricted` leads | SYS-006 |
| Retail-facing issue and person, same organisation | `retail-facing` person and issue in the B4 organisation | SYS-006 |
| Retail-facing user; user with no hub role | `retail-side-probe-user`, `board-report-reader` (no role, no scope) | identity |
| Q4 actors and a read-only user | `strategy-and-engagement-lead`, Network `data-steward`, `executive` | identity |
| Rejection, then another user and a later read (test) | answer-key expectations only | — |
| Person and issue added after storing (test) | generator supplies the create inputs | — |
| Wrong-form receipt ids (test) | a cast name, a title, empty, `RCPT-` + 7, + 9, one lower-case letter | — |
| Administrator adds another source (test) | a `SIMULATED DATA` placeholder address on an `.example` host | — |
| Consultation that closes during the run | `PACK-ITEM-730003` (closes at +14 days) or a new `73nnnn` closing at a fixed offset | SYS-013 |
| Lodged submission, unknown receipt, receipt of another consultation (test) | `RCPT-740001XX` (F-037, on 730001); one unknown id; a new `74nnnn` submission on another consultation | SYS-023 |
| Status change between openings (test) | `setSubmissionStatus` steps on 740002 | SYS-023 |
| Two users decide at once; portal fault modes; feeds fault fixtures | answer-key expectations; F-037's `FAULT-SYS-013-*` and `FAULT-SYS-023-*` | SYS-013, SYS-023 |

Identifiers for new feed items continue F-037's ranges (`72nnnn`, `73nnnn`, `74nnnn`), above the highest used.
Every item carries `scope`, `sensitivity`, responsible person and `permittedViewers`, and dates as offsets from T
(FR-019). Contents come from templates and pack items only; no AI (FR-020). Local pack counts (10 / 40 / 150) are
re-checked within 5 % (FR-021). Answer key: `contracts/policy-watch-answer-key.schema.json`.

## Sources used

See `plan.md` "Sources used".
