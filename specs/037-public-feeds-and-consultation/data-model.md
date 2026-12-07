# Data model: Public Feeds and Consultation Portal Connectors (F-037)

**Stage**: plan, Phase 1. **Date**: 2026-12-08. Labels as in `research.md`.

The hub stores nothing in this feature (P20). Everything below is either (a) a value a connector returns to its caller, (b) a mock's run state built from its seed, (c) a pack item and its seed form, or (d) a setting. Names are spelled once and used the same way in `plan.md`, `contracts/` and the connector and mock specifications.

## 1. Values the connectors return (in-process, `contracts/public-sources-ports.md`)

### 1.1 `DirectoryChange` (CON-15, `readDirectoryChanges`)

| Field | Type | Rule | Class (DC v2.4.0) | Source |
|---|---|---|---|---|
| `itemId` | string `^PACK-ITEM-7[19][0-9]{4}$` | Stable across reads; ranges in §2 | `public` | FR-001, FR-015 |
| `personName` | string 1..120 | As the source gives it | `general-personal` | FR-010, Q3 |
| `workEmail` | string, email in `gov-sim.example` (simulation) | As the source gives it | `general-personal` | FR-010 |
| `organisationName` | string 1..200 | | `public` | FR-001 |
| `branch` | string 0..200 | | `public` | FR-001 |
| `positionTitle` | string 0..200 | Empty for a departure (edge case) | `general-personal` | FR-001, Q3 |
| `acting` | boolean | true while an acting arrangement holds | `general-personal` | SYN 7.3 |
| `changeKind` | `DirectoryChangeKind` | §6.1 | `public` | FR-001 |
| `changedAt` | date-time (UTC) | Re-based simulated time | `public` | FR-001, SYN-TIM-01 |

### 1.2 `PolicyItem` (CON-15, `readPolicyItems`)

| Field | Type | Rule | Class |
|---|---|---|---|
| `itemId` | string `^PACK-ITEM-7[23][0-9]{4}$` | A consultation keeps its consultation `itemId` (A-07) | `public` |
| `itemKind` | `policy_item` \| `consultation` | | `public` |
| `title` | string 1..300 | | `public` |
| `organisationName` | string 1..200 | | `public` |
| `publishedAt` | date-time | For a consultation: its `opensAt` | `public` |
| `link` | string, `https://` URL | Simulation host `gov-sim.example` | `public` |

### 1.3 `Consultation` (CON-15, `readOpenConsultations`)

| Field | Type | Rule | Class |
|---|---|---|---|
| `itemId` | string `^PACK-ITEM-73[0-9]{4}$` | Same id as in the policy-items read (A-07) | `public` |
| `title` | string 1..300 | | `public` |
| `organisationName` | string 1..200 | | `public` |
| `opensAt` | date-time | | `public` |
| `closesAt` | date-time | After `opensAt`; open only while `closesAt` > simulated now | `public` |
| `questions` | string[1..30], each 1..500 | Questions for response (SYN content type 12) | `public` |
| `paper` | `ConsultationPaperReference` | §1.4 | `public` |

### 1.4 `ConsultationPaperReference`

`link` (`https://` URL), `title` (1..300), `fileType` (`application/pdf` only), `publishedAt` (date-time). No file body (P-06).

### 1.5 `SubmissionReceipt` (CON-16, `readSubmissionReceipt`)

| Field | Type | Rule | Class |
|---|---|---|---|
| `receiptId` | string `^RCPT-[A-Z0-9]{8}$` | Issued by the portal | `public` for sending only (Q3, OI-04); `general` in logs (DEC-F037-16) |
| `lodgedAt` | date-time | | `general` |
| `status` | `SubmissionStatus` | §6.2 | `general` |
| `consultationItemId` | string `^PACK-ITEM-73[0-9]{4}$` | The consultation answered (P-02) | `public` |
| `consultationTitle` | string 1..300 | | `public` |

### 1.6 `ReadPosition` (returned with every feed read; FR-013, ADR-F037-03)

| Field | Type | Rule |
|---|---|---|
| `feed` | `directory` \| `policy_items` | The read it belongs to; a position from the other feed is `bad_data` |
| `organisationName` | string, only when `feed` is `directory` | A position from another organisation is `bad_data` |
| `since` | date-time | Not in the future (edge case) |
| `seenAtSince` | string[0..200] | `itemId`s already returned whose time equals `since`, from every earlier read at that time |

A caller starts with `startPosition(feed, since, organisationName?)`. The connector never stores a position; it returns `nextPosition` only on success. A page that cannot advance is `bad_data` `no_progress` (ports contract).

### 1.7 `FeedPage<T>` and `ReadReport`

`FeedPage<T>`: `items: T[]`, `nextPosition: ReadPosition`, `hasMore: boolean`, `report: ReadReport`. `ReadReport`: `duplicates: { itemId, position }[]` (FR-015), `rejected: { position, reason: "bad_data" }[]` (FR-016), `requestIdentifier`. `readOpenConsultations` returns `{ items: Consultation[], report }` with no position (a snapshot).

## 2. Pack items added (F-003 generator, pack 2.11.0)

Every item carries F-003's fields (**Observed** on pack items): `itemId`, `kind`, `dataClass`, `scope`, `sensitivity`, `permittedViewers`, `rebasingRuleId`, `dateOffsetDays`, `seedTargets`, `realInterfaceForm`, `mockSeedForm`, `simulatedMarking: true`, `sentiment: null`, `interaction: null`.

| Kind (new, ADR-F037-04) | `itemId` | `seedTargets` | SYN content type | `realInterfaceForm` (closed) | `mockSeedForm` (closed) |
|---|---|---|---|---|---|
| `directory-change` | `PACK-ITEM-71nnnn` | `["SYS-013"]` | 21 | §1.1 fields except `changedAt`, plus `simulatedMarking` | the same, plus `personId`, `feedMode`, `servedFrom` |
| `policy-item` | `PACK-ITEM-72nnnn` | `["SYS-013"]` | none (SIM 5.4; spec feedback 1 item 7) | `itemId`, `title`, `organisationName`, `link`, `simulatedMarking` | the same |
| `consultation` | `PACK-ITEM-73nnnn` | `["SYS-013"]` | 12 | `itemId`, `title`, `organisationName`, `closesOffsetDays`, `questions`, `paper {link, title, fileType}`, `paperFooter`, `simulatedMarking` | the same, plus `servedFrom` |
| `submission` | `PACK-ITEM-74nnnn` | `["SYS-023"]` | 13 (final form) | the lodging body: `consultationItemId`, `text` | `consultationItemId`, `consultationTitle`, `text`, `lodgedByPersonaId`, `servedFrom`, and for a seeded one `receiptId`, `status` |

The exact schemas are `contracts/public-sources-seed.schema.json`; an extra field in either form is refused (T-SEED-01). Forms hold no absolute date: `changedAt`, `publishedAt`, `opensAt` and `lodgedAt` come from the item's `dateOffsetDays` at re-basing, and `closesAt` from `closesOffsetDays`. `realInterfaceForm` and `mockSeedForm` carry the same content and expected result (SYN-PRN-09, FR-025, T-SEED-05). The mock serves only `mockSeedForm`.

**`servedFrom`**: `seed` is served from the start; `engine` is held back until a scenario step plays it.

**Identifier range** (plan feedback 2, B5): all four kinds use F-043's `PACK-ITEM-` form, in `PACK-ITEM-700000` to `PACK-ITEM-799999`, so the scenario engine's merged contracts (`^PACK-ITEM-[0-9]{3,6}$`) accept them unchanged. The second digit names the kind: `71` directory change, `72` policy item, `73` consultation, `74` submission, `79` made by the feeds mock at run time.

**How the range was checked as unused** (**Observed**, 2026-12-08):

- The simulation cast builds `PACK-ITEM-001` to `PACK-ITEM-031` only: 18 working items, then 6 sample items from number 19, then 7 probe targets (`data/synthetic/simulation-cast.ts`).
- A search for `PACK-ITEM-7` over `data`, `mocks`, `tests`, `connectors`, `scripts`, `apps`, `services`, `specs`, `infra`, `docs`, `governance` and `pipeline`, before this change, found nothing. The generated `pack.json` holds no `PACK-ITEM-` identifier at all.
- Existing tests use `PACK-ITEM-555`, `998` and `999` as identifiers that must not exist; all are outside the range.

T-SEED-09 keeps this true: it fails if a simulation-cast item enters the range or an F-037 item leaves it.

**Fixed identifiers** that tests, fixtures and samples name:

| Identifier | Item |
|---|---|
| `PACK-ITEM-710001` | the first seeded directory change; the item the feeds duplicate fixture repeats on the people read |
| `PACK-ITEM-718001`, `PACK-ITEM-718002` | engine items: role change and move of `official.004@gov-sim.example` |
| `PACK-ITEM-790001` upward | made by the mock for a departure step with no item (never in the pack) |
| `PACK-ITEM-720001`, `PACK-ITEM-720002` | policy items at −60 and −20 days |
| `PACK-ITEM-730001` | B4 consultation (open); also the item the duplicate fixture repeats on the policy reads |
| `PACK-ITEM-730002` | closed consultation |
| `PACK-ITEM-730003` | engine item: the consultation the `policy-publish` sample opens |
| `PACK-ITEM-740001`, `PACK-ITEM-740002` | seeded submissions (`under_review`, `received`) |
| `PACK-ITEM-740003` | engine item: the `user-action` sample's lodging, against `PACK-ITEM-730001` |

**Fault fixtures** (2 per seed, never served as items). `FAULT-SYS-013-DUPLICATE` and `FAULT-SYS-023-DUPLICATE` are F-003's copy of the first routed record with `duplicateOf` naming it (**Observed**, `derive-seeds.ts` `createFaultFixtures`), so they name `PACK-ITEM-710001` and `PACK-ITEM-740001`; the feeds one also gets `duplicateOfPolicy: PACK-ITEM-730001`. `FAULT-SYS-013-MALFORMED` and `FAULT-SYS-023-MALFORMED` keep their `payload` string of unfinished JSON. All four take the access values of §3 (A-06).

## 3. Access fields on every seed item (FR-025, Decision Q2, A-06)

| Item | `scope` | `sensitivity` | `responsiblePersonId` | `permittedViewers` |
|---|---|---|---|---|
| `directory-change`, `policy-item`, `consultation`, SYS-013 fault fixtures | `network` | `general` | the first seeded hub user with persona `data-steward` and the Network scope (DEC-F037-17; T002 records the id) | `["MOCK-FEEDS-SERVICE-PERSONA"]` |
| `submission` | the lodging user's scope | `general` | the lodging seeded hub user | `["MOCK-PORTAL-SERVICE-PERSONA"]` |
| SYS-023 fault fixtures | `network` | `general` | as SYS-013 | `["MOCK-PORTAL-SERVICE-PERSONA"]` |

Exactly one scope per item (FS-ACC-03). The mocks return an item only to a caller in its `permittedViewers` (`filterByPermittedViewers`, F-002) and refuse every other caller with 403 before any item is read (FR-023). A lodging by a seeded user is allowed (FR-020); it does not let that user read anything.

## 4. Seed minimums (FR-024; T-SEED-07 fails if any is short)

Offsets are days from T. Counts are of `servedFrom: seed` items and exclude the 2 fault fixtures per seed. The five `engine` items (§2) are extra. The directory also holds the `new_arrival` of the one mapped simulation-cast official, `PERSON-004` (feeds mock specification), at −380 days.

| Seed | What | Minimum | Offsets |
|---|---|---|---|
| sys-013 | `new_arrival` for every government person in the cast (current entry) | = count of government cast people (40 **Observed** in `cast-plan.json`; T002 recounts) | −400 to −366 |
| sys-013 | recent `new_arrival` | 1 | −20 |
| sys-013 | `role_change` | 1, at −5 (showcase step 13, beat C8) | −5 |
| sys-013 | `move` | 1 | −30 |
| sys-013 | `departure` | 1 | −14 |
| sys-013 | `acting_start` and `acting_end` of one person | 1 each | −21, −7 |
| sys-013 | `person_not_in_hub` mode change | 1 (DEC-F037-05) | −3 |
| sys-013 | `contradicts_confirmed_record` mode change | 1 | −2 |
| sys-013 | `policy-item` before and after T−42 | 1 each | −60, −20 |
| sys-013 | open consultation B4 with paper and questions | 1 | opens −243, closes +21 |
| sys-013 | closed consultation | 1 | opens −120, closes −30 |
| sys-023 | `submission` against a seeded consultation | ≥ 2, in at least 2 statuses of `received`, `under_review`, `closed` | lodged −10 (`under_review`), −2 (`received`) |
| each | fault fixtures | exactly 2 | 0 |

The pack counts and the seed counts match (US4-5, SYN-CHK-15). A consultation is counted once though it is read by two reads (A-07).

## 5. Answer-key entries (FR-026, SYN-KEY-06)

Shape: F-008's `ConnectorAnswerKeyEntry` (`itemId`, `seededBackends`, `expectedConnectorResults[] { test, expected }`). One entry per item, including the fault fixtures and the two feed-mode items.

| Item | `seededBackends` | `expectedConnectorResults` examples |
|---|---|---|
| `directory-change` | `["SYS-013"]`, plus `"SYS-006"` where the person is in the records seed | `T-DIR-01` "returned for organisation O from a position before {offset}; not returned from a position after it"; `T-DIR-02` "change kind role_change" |
| `policy-item` | `["SYS-013"]` | `T-POL-01` "returned from a position before −42; not after" |
| `consultation` | `["SYS-013"]` | `T-CNS-01` "closesAt +21; returned by an open read at T: yes"; `T-CNS-02` "returned in the policy-items read from opensAt, same itemId" |
| `submission` | `["SYS-023"]` | `T-RCP-01` "receipt RCPT-…, status under_review, consultation PACK-ITEM-730001" |
| fault fixture / feed-mode item | as above | `T-FLT-03` "rejected as bad_data at position n; other items returned"; `T-DIR-05` "returned unchanged in mode person_not_in_hub only" |

Never loaded by the hub or a mock (SYN-KEY-04; T-KEY-03).

## 6. States

### 6.1 `DirectoryChangeKind`

`role_change` | `move` | `departure` | `acting_start` | `acting_end` | `new_arrival`. Engine actions map: `role-change` → `role_change`, `move` → `move`, `departure` → `departure` (F-043 `directory.change` actions, **Observed**).

### 6.2 `SubmissionStatus` (P-07)

`received` → `under_review` → `closed`. A lodging starts at `received`. The mock moves a status only through its test-persona route `PUT /gov/submissions/{receiptId}/status` (test control, never faulted); the hub never changes it.

### 6.3 Feed mode (feeds mock run state)

`normal` (start and after reset) | `person_not_in_hub` | `contradicts_confirmed_record`. Set by `PUT /directory/feed-mode` with a `MOCK-TEST-PERSONA` credential issued on the run.

### 6.4 Connector mode

`simulated` | `live`. `sandbox` is refused (no sandbox exists, SIM-SBX-03). `live` is refused in the developer and simulation environments.

## 7. Settings (`infra/profiles/proposed/public-sources.simulation.json`, schema `contracts/public-sources-settings.schema.json`)

| Field | Meaning |
|---|---|
| `settingsVersion` | `1.0.0` |
| `connectors.CON-15.mode`, `connectors.CON-16.mode` | `simulated` (live is refused here) |
| `connectors.<id>.approvedSources[]` | `{ sourceId, baseAddress, processingLocation, locationDescription? }` |

**Address rule** (`settings.ts`, DEC-F037-09): the address is parsed as a URL; the scheme is `https`, or `http` with the host exactly `127.0.0.1` in simulated mode; a user name or password in it is refused. So `http://127.0.0.1:80@other.example/` is refused. **Location rule**: a source is enabled only when `processingLocation` is exactly `Australia`.

Simulation values: CON-15 → `SYS-013-feeds-mock` at `http://127.0.0.1:3448`, CON-16 → `SYS-023-portal-mock` at `http://127.0.0.1:3449`, each `processingLocation` `Australia`, `locationDescription` `loopback on the developer workstation or CI runner`.

### 7.1 Mock request log entry (both mocks; contracts `RequestLogEntry`)

`sequence`, `requestIdentifier`, `method`, `path` (receipt identifier written `{receiptId}`), `parameterNames[]`, `headerNames[]`, `bodyFieldNames[]`, `persona`, `status`, `origin` (`service_identity` | `seeded_user` | `scenario_engine` | `test_persona` | `other_persona` | `unauthenticated`). Names only. Per run, no entry limit, cleared on reset.

## 8. What is sent (outbound fields; FR-010, Decision Q3)

| Operation | Fields sent | Class |
|---|---|---|
| `readDirectoryChanges` | `org`, `changedSince`, `limit` | `public` |
| `readPolicyItems` | `since`, `limit` | `public` |
| `readOpenConsultations` | `status=open` | `public` |
| `readSubmissionReceipt` | `receiptId` in the path | `public` for sending only (OI-04) |
| every call | headers `Authorization` (service credential), `x-request-id` (UUID v4), `accept`, and Node's `host` and `connection` | not data |

Any other field a caller adds is dropped before sending by F-002's `filterDataClassFields`, and the drop is logged in a payload-free diagnostic (field name only).

## 9. Field mapping (one place: `connectors/public-sources/mapping.ts`)

The wire names in `contracts/*.openapi.yaml` are the hub names in §1, so the mapping is a checked copy, not a rename. It exists so that a real source with other names changes one file (CF-13). T-MAP-01 tests it.

## Sources used

See `plan.md` "Sources used".
