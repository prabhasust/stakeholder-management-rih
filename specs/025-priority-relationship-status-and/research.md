# Research and decisions (Phase 0) — F-025 Priority, relationship status and heat map

**Ready for review.** Each entry: **Decision**, **Rationale**, **Alternatives considered**. Facts read in this session
are marked **Observed** with the file; reasoning is **Inferred**; choices no approved source makes are **Proposal**.
No `NEEDS CLARIFICATION` remains: the spec's A-03 is decided in R-04, FR-002's "the plan confirms" in R-05, and the
G2 approval's five carry-over notes in R-13 (attention set), R-17 (600 assessments), R-12 (heat map wording, people
only), the plan's "Cross-cutting acceptance" section (Story 3 sc. 9 to 11) and R-16 (screens).

## R-01 — One contract of relationship doors in the backend-for-frontend

- **Decision**: one contract, `contracts/relationship-bff.openapi.yaml`, 13 operations (7 read, 6 write) under
  `/api/v1/relationships`, served by `services/bff`, following F-013's record-door conventions RDC-01 to RDC-13 and
  F-006's read and change sequences (`services/bff/src/access/access-reads.ts`, `access-changes.ts`,
  `access-logging-steps.ts`; **Observed**). Every list, count, point and cell is worked out in the backend over rows
  read **as the signed-in user** (CON-08, P6), never with a store aggregate or the count-only service identity.
- **Rationale**: the derived views (order, points, cells, reasons) do not exist in any store operation (**Observed**:
  `RecordStorePort` has no aggregate; `countRecords` is service-identity only, `record-store-connector.ts:760`).
  Counting only over rows the user received is how F-014 and F-023 meet FR-019 (`risk-lists.ts:2-3`).
- **Alternatives**: F-013's generic record doors (no derived views, and they would expose assessment rows for
  change); store-side aggregates (no port operation; a count over rows the user may not open would breach P7).

## R-02 — Relationship status is worked out, never stored

- **Decision**: a stakeholder's relationship status is the `statusRating` of its latest assessment (R-03), worked out
  on each read by one function, `latestAssessmentOf` in `services/bff/src/relationships/latest-assessment.ts`. No
  column is added to `srih_person` or `srih_organisation`.
- **Rationale**: the spec's Key Entities proposal ("worked out and not stored"); a stored copy would be a second
  definition (P3) and a second write per save, and would need its own column security.
- **Alternatives**: a stored `relationshipStatus` column on each stakeholder (schema change, ADR, CR on F-005, and a
  write that can fail after the assessment is saved).

## R-03 — Which assessment is the latest

- **Decision**: order a stakeholder's assessments by `assessedOn` descending, then `createdOn` descending (store-set,
  `common.schema.json`), then `id` descending. The first is the latest (FR-006: "of two with the same time, the one
  saved later"). The same order is the history order (newest first, FR-017).
- **Rationale**: `assessedOn` is set by the backend (FR-003); `createdOn` is the store's own save time, so a later save
  wins on an equal `assessedOn`; `id` makes the order total and repeatable for the answer key.
- **Alternatives**: `assessedOn` alone (not total); `version` (per row, not across rows).

## R-04 — The priority score is worked out per request; the stored `priorityScore` is never written or read (A-03)

- **Decision**: `services/bff/src/relationships/priority-order.ts` orders stakeholders by the weighted sum
  `Σ weight × score` of the four scores of the latest assessment, with the weights in force at that request. Because
  the divisor `Σ weight` is the same for every stakeholder in one request, ordering by the integer weighted sum gives
  exactly the order of the weighted average of FR-009 with no rounding. Ties: display name (en-AU collation), then id
  (FR-011, **Proposal** confirmed by DEC-F025-07). The score is never returned by any door (Q3). `priorityScore` in
  the store is **left as it is**: F-025 never writes it (the connector already skips read-only columns,
  `connectors/record-store/mapping.ts:107`, **Observed**) and never reads it. The 6 placeholder rows keep their
  stored value 3 (FR-025: placeholders unchanged).
- **Rationale**: FS-PRI-02's acceptance ("Changing weights in settings changes the ranked list") requires the order to
  follow the current weights; a stored score goes stale on every weight change, and rewriting 600 rows on a weight
  change would be a bulk write by the hub administrator on opinion rows they may not open (P6, P7).
- **Alternatives**: keep the stored score current (stale between rewrites; bulk write); a store calculated column
  (Dataverse cannot read the setting row in a calculated column; schema change).

## R-05 — Who may record: an F-006 rule for assessments, plus the column profile; assessments are append-only

- **Facts (Observed)**: `ROLE_RIGHTS` (`packages/access-model/role-rights.ts:39-118`) lets a Relationship Owner create
  **any** business record, lets an Engager create only a record with `responsiblePerson = user` (an assessment has no
  `responsiblePerson`, so an Engager can never create one), and lets an S&E Lead and a Data Steward delete business
  records. None of these is FR-001 or FR-004.
- **Decision**: CR-F025-01 changes F-006 for the `srih_assessment` table only:
  - part A, **create** needs a new condition `owned-stakeholder-assessment`. The caller is a current primary or
    secondary owner of the assessment's stakeholder (`RecordFacts.stakeholderOwners`, read as the user from
    `srih_relationshipassignment` with F-014's `currentAssignments`, `register/owners.ts:41`). It applies to every
    role that holds `create` on business (Engager, Relationship Owner, S&E Lead, Data Steward);
  - part B, **edit and delete are refused for every role** on `srih_assessment` (append-only);
  - part C, the mock's copy (`role-rights-copy.ts`) and **RS-22** in the records mock (CR-F025-02): create and read
    only, as RS-21 is for F-023's tables.
  On top, F-025's own rule (`assessment-rules.ts`) asks that none of the assessment's opinion fields is hidden from the
  caller (`hiddenFieldsOf(user, "assessment")` is empty, F-006 `record-facts.ts:87`). This is the column-profile test,
  with no role name in F-025 code (P3; TS-31).
- **Required fields (FR-002 "the plan confirms")**: relationship status, power, proximity, interest and urgency are
  required; sentiment and comment may be empty, as the spec proposes. Confirmed for the product owner as
  DEC-F025-02.
- **Rationale**: a role-name check in F-025 would be a second rights table (P3). F-014's `owned-stakeholder` uses
  `responsiblePerson` (primary owner only) and misses secondary owners, so it is not reused for this.
- **Alternatives**: a role check in F-025 code (P3 breach); re-use `owned-stakeholder` (secondary owners refused,
  against Q1); leave F-006 as is and refuse in F-025 only (the store and other doors would still allow change and
  delete).

## R-06 — A retried save gives one assessment

- **Decision**: `recordAssessment` takes F-006's `Idempotency-Key` and keeps the first reply (F-006
  `createIdempotentReplies`, 24 h, decided again before any kept reply, P7). The new record id is a UUID v5 of
  (stakeholder id, caller object id, idempotency key) and is passed to `createRecord` as `callerId`
  (`connectors/record-store/port.ts:319-320`, **Observed**). A repeat after the kept replies were lost (backend
  restart) reaches the store with the same id: the store answers a conflict, and the door reads that id back as the
  user and returns it (write-once read-back, as F-023's event id).
- **Two owners at once**: different callers give different ids, so both are kept; the later `assessedOn` (then
  `createdOn`) is the latest (R-03).
- **Alternatives**: kept replies only (lost on restart: two rows); a natural key on (stakeholder, assessedOn) (would
  merge two owners' saves, against FR-006).

## R-07 — Reads, caps and what a list reads

- **Decision**: every door reads through F-014's register reader (`createRegisterReader`,
  `register/register-reads.ts:117`): `listAll` reads at most 1,000 rows of a table (100 a page, 10 pages) as the user;
  `listIn` reads by id in batches of 100. Applied caps: at most 1,000 people, 1,000 organisations and **1,000
  assessments** per request. Beyond any cap the reply says `complete: false` and the screen says so in words (as
  F-023's M-14). Only the fields a view needs are read. For a caller without the column profile **no assessment is
  read at all** (R-10).
- **Rationale**: the Local and Pilot packs hold 600 assessments (SYN 9.2), inside the cap; the cap is the same
  pattern as F-014, F-016 and F-023 (**Observed**).
- **Carried**: the load data set (9,000 assessments, SIM 6.4) and 200 users are F-036's. Whether F-036 needs a
  store-side "latest assessment" view is OI-F025-06.
- **Alternatives**: read only each stakeholder's latest with one call per stakeholder (up to 1,000 calls); a store
  view (schema change, not needed at 600).

## R-08 — Settings: two new rows, and the existing `stale.days`

- **Decision**:
  - `relationships.priorityWeights`: `{"power":1,"proximity":1,"interest":1,"urgency":1}`, integers 0 to 10, at least
    one above 0 (FR-010).
  - `relationships.attentionStatuses`: `["at-risk"]`, a non-empty set of relationship statuses (FR-014). Empty is
    refused (**Proposal**: an empty set would silently switch the status reason off; DEC-F025-05).
  - **`stale.days` is reused** for the attention days (**Observed**: `hub-records.ts:245`, value `60`, "A relationship
    is stale with no confirmed interaction in this many days (FS 5.4)"). Integer, at least 1. Upper bound 3,650
    (**Proposal**, input limit only; DEC-F025-05).
  - Each has its own door and `If-Match` (F-023's `SettingIfMatch`, referenced): `changePriorityWeights`,
    `changeAttentionStatuses`, `changeStaleDays`. Written only by the hub administrator (F-006 `create`/`edit` on
    configuration, **Observed** `role-rights.ts:94-101`), through F-023's `changeSetting` steps
    (`api/risk-settings-doors.ts:63-85`; F-025 moves that function to a shared module, R-18).
  - **Missing or unreadable row: fail closed** (P7; spec edge case). The list, the map and the needs-attention list
    reply `settingsReady: false` and show nothing ordered or flagged by guesswork. The screens say "This view needs a
    setting the hub administrator has not set yet." (UI-06 M-12). The pack seeds the defaults.
- **Rationale**: P3 forbids a second definition of the stale threshold; one row per setting keeps each change small
  and its `If-Match` simple.
- **Alternatives**: one new `relationships.attentionThresholds` row holding statuses and days (a second definition of
  `stale.days`); one door for all three (a version conflict on one row blocks the others).

## R-09 — "Needs attention": last confirmed interaction

- **Decision**: the last confirmed interaction of a person is F-014's `lastContactOf`
  (`register/linked-records.ts:79`, **Observed**: confirmed interactions only, by the link's `linkDate`). Reused, not
  re-defined (P3), so the page's "last contact" and the reason always agree. An organisation's is the latest of its
  people the user may open (F-014's roll-up, at most 300 people, `linked-records.ts:66`). Days = whole calendar days
  in Canberra time (`Australia/Sydney`) from that date to today. Needs attention when days **>** `stale.days`. A
  stakeholder with no confirmed interaction ever is not flagged for this reason (FR-014). Drafts never count.
- **Order** (FR-015): stakeholders the caller owns (current primary or secondary) first; then display name; then id.
  No order uses a status (so a caller without the profile learns nothing from it, FR-007).
- **Alternatives**: `interaction.occurredAt` (a second definition of "last contact", P3); order by days (fine, but
  owners asked for "owned first"; name order is easier to check).

## R-10 — A caller without the column profile

- **Decision**: decided by `hiddenFieldsOf(user, "assessment")` (non-empty = no profile), never by a role name. Then:
  - `getStakeholderAssessments`: `assessmentAccess: false`, `relationshipStatus: null`, `latest: null`,
    `history: []`, `trend: []`, and `maskedFields` names the opinion fields. `assessedBy`/`assessedOn` are not
    returned either (nothing to attach them to). The pill shows "Hidden" with a lock.
  - `listPriority`, `getPriorityMap`, `getHeatMap`, `listHeatMapCell`: 200 with `assessmentAccess: false` and no
    rows, points, cells, `total` or `complete`. No assessment is read. A 200 (not a 403) because opening a page you
    may open is not a refused action, and a 403 would raise an `access.denied` security event every time an executive
    opened the map.
  - `listNeedsAttention`: the stale reason only; no status is read (FR-015).
  - `listStakeholders` (CR-F025-03): `relationshipStatus` null and named in `maskedFields`; the `relationshipStatus`
    filter is 400 naming it, as F-006 refuses any filter on a hidden field (`access-reads.ts:85-99`, **Observed**).
- **Alternatives**: 403 per view (security-event noise; the UI would need to tell refusal from failure); returning
  rows with masked values (the order and placement would still leak the hidden values, against Q2).

## R-11 — The map: points, sizes, shared points

- **Decision**: one point per (power, interest) cell that holds at least one stakeholder of the priority list (with
  the same filters). A point holds `count` and up to 20 members, ordered as the priority list; with more than 20 the
  point says how many and links to the list filtered by `power` and `interest` (spec edge case). The point's size step
  is the **highest urgency among its members** (**Proposal**, DEC-F025-08), and each member's urgency is listed. The
  legend gives the five steps in words ("Urgency 1" to "Urgency 5"). The relationship status marker of a shared point
  is shown per member in the member list; the point itself shows the status of its first member and "and N more"
  (**Proposal**, DEC-F025-08).
- **Rationale**: FS-PRI-03 sizes points by urgency; a shared point needs one size, and the highest keeps an urgent
  stakeholder from being hidden by a less urgent one at the same place.
- **Alternatives**: jitter overlapping points (positions no longer exact; keyboard order unclear); size by count
  (against FS-PRI-03).

## R-12 — The heat map (G2 note 3 applied)

- **Decision**: **the heat map** (the scatter is "the map") has one row per organisation the user may open that has at
  least one person the user may open whose current `person.organisation` is that organisation. **An organisation's own
  assessment is not counted; its row shows its people only.** Five columns: Strong, Steady, Cooling, At risk, Not
  assessed. Each cell counts people only, each in their current organisation only. Rows are ordered by organisation
  name. Filters: `role` (F-014's `peopleSeenInRole`, over links the user may open, **Observed**
  `register/roles-seen.ts:27`) and `owner` (people of whom the chosen hub user is a current primary or secondary
  owner). A cell's colour is its status token when its count is at least 1, else the neutral card colour; "Not
  assessed" is always neutral (FR-013). The people of a cell come from `listHeatMapCell` (paged).
- **Alternatives**: count an organisation's own assessment in its row (mixes the organisation with its people; G2 note
  3 says no); a fixed list of organisations (would show organisations the user may not open).

## R-13 — The SYN 9.4 attention set in the Local pack (G2 note 1 applied)

- **Decision**: the Local pack holds **exactly 4** stakeholders needing attention at T under the default thresholds,
  for a user who may open every stakeholder (the S&E Lead with both scopes): **one** whose latest status is At risk
  (`ASM-ATRISK`), and **three** stale. The 61-day boundary stakeholder (`ASM-STALE-61`) is one of the three, the
  draft-only stakeholder (`ASM-DRAFT-ONLY`, last confirmed 75 days before T, a draft 10 days before T) is the second,
  and `ASM-STALE-74` is the third. `ASM-STALE-60` (exactly 60 days) and `ASM-NEVER` (never contacted, assessed) are
  present and **not** flagged. Every other assessed stakeholder's latest status is not At risk (older At risk
  assessments may exist in history).
- **Open (DEC-F025-10)**: whether the stakeholders that earlier features seeded already have a last confirmed
  interaction more than 60 days before T is **not known in this session**: counting it needs a script run, which this
  stage did not make (**Inferred** risk). The generator's first task (TS-36) counts them from the pack, answer key
  first. If more than zero exist and they cannot be brought inside 60 days without changing earlier items (forbidden
  by FR-025), the stop rule applies and the product owner chooses: (a) SYN 9.4's 4 holds over the F-025 stakeholders
  only and the key records the whole-pack number; (b) the Local pack's number is what the key records and SYN 9.4's 4
  is carried by the Pilot pack (F-048 / F-036). Recommended: (a).
- **Alternatives**: "at least" counts as FR-025 first said (the review showed this lets 5 or more appear).

## R-14 — Stakeholder list and pages: changes to F-014 by change request

- **Decision**: CR-F025-03 (F-014 owner):
  - part A, `listStakeholders` gains the query `relationshipStatus` (`strong`, `steady`, `cooling`, `at-risk`,
    `not-assessed`), and `StakeholderCard` gains `relationshipStatus` (value or null) and `maskedFields`. The door
    calls F-025's shared `relationship-status.ts`. With the filter, the matching ids are worked out over the people
    and organisations already read (at most 1,000) before paging. F-014's `status` query (record status) stays in the
    contract; the web stops offering it (FR-018);
  - part B, the person and organisation pages draw F-025's parts: the pill on the roles line, far right
    (`design/design-system.md` §12.1, **Observed** line 476), the organisation header fact (design reference §5), and,
    in the Summary tab, the "Latest assessment", trend and "Assessment history" sections. The data comes from F-025's
    `getStakeholderAssessments`; F-014's page views do not change;
  - part C, the two F-014 tests that assert no assessment section (`tests/system/register-person-page.test.ts:57-60`,
    `tests/e2e/register-list-and-pages.spec.ts:109-121`, **Observed**) change to assert F-025's sections.
- **Alternatives**: a separate F-025 door the web calls per card page (the filter cannot page correctly); a new record
  page tab (`design-system.md` §12.1 lists the tabs; a new tab is a design change).

## R-15 — Home "Needs your attention" row: a change request on F-051

- **Facts (Observed)**: the row exists (`home-card-registry.ts:6`, `HomeRowCards.tsx:21`) and no feature fills it.
  `HomeCardItem.statusWord` allows only "Overdue" or "Due soon" (`home-card-registry.ts:10-22`); the row shows at most
  5 items (`:46`).
- **Decision**: CR-F025-04 (F-051 owner) adds an optional `reasonWords` (one or two plain-English reasons, each at most
  60 characters) to `HomeCardItem`, drawn under the title. F-025 registers
  `{row: "needs-attention", id: "relationships-needs-attention", load}`; `load` calls `listNeedsAttention?pageSize=5`.
  The row's link to the full list goes to `/priority-map/needs-attention`. With none, F-051's empty state shows with
  no count (FR-016).
- **Alternatives**: widen `statusWord` with free text (breaks its closed set); a new Home card (Home's layout is
  F-051's).

## R-16 — Screens and the design reference (G2 note 5 applied)

- **Decision**: every F-025 screen composes the shared parts of `design/design-system.md` in theme version 3: §8
  components and §13 rules everywhere, the §9 list pattern for the priority and needs-attention lists, §12.1 for the
  person and organisation pages, §10 for the Home row; status with the existing `color.status.good`, `.steady`,
  `.cooling`, `.risk` tokens, always with an icon and a word. The trend reuses F-013's `TrendChart`
  (`shared/records/`, inline SVG with a hidden table). **The scatter map and the heat grid are new patterns**:
  `design-system.md` §13 says a new pattern is added to that file first (**Observed** lines 566-568), so CR-F025-06
  proposes both (§1.6-based scatter with table twin; a count grid like F-023's matrix, with table twin) for the
  product owner before the tasks are approved. The grid follows F-023's `RiskMatrixGrid` behaviour (buttons, arrow
  keys, words in `aria-label`, "Show as a table"), built as F-025's own `HeatMapGrid` (the F-023 parts are
  risk-specific, **Observed**; generalising them would change F-023 for no requirement of F-025).
- **One status-to-tone mapping**: CR-F025-06 part B adds `RELATIONSHIP_STATUS_TONES` (strong → good, steady → steady,
  cooling → cooling, at-risk → risk) beside `PERSON_STATUS_TONES` in `apps/web/src/shared/components/status-tones.ts`,
  so F-027 and F-030 reuse it.
- **Alternatives**: draw the map and grid with local styling (forbidden by §13); a charting package (new dependency,
  ADR; not needed).

## R-17 — The pack: 600 assessments in the Local pack (G2 note 2 applied)

- **Decision**: `data/synthetic/relationship-items.ts` makes **594** new assessments (600 with the 6 placeholders), by
  script from the fixed seed, dated within the 24 months before T, over the stakeholders of the Local pack: about 12
  per stakeholder, so that every assessed stakeholder has enough history for a trend and the answer key can state
  every latest status, order, point and cell. Every case of FR-025 items 2 to 9 is a named item. The answer key
  (`relationship-answer-key.ts` → `answer-key/relationship-answer-key.json`) is written before the items (SYN-KEY-06;
  generation log order). Comments come from `config/relationship-plan.json`, written by the coding agent under
  WVR-002, logged in the writing audit and screened (FR-028). Pack version: the next free minor version at this
  feature's rebase (2.15.0 now, **Observed** `config/pack.json`). No steward assignment exists (**Observed**); the
  generator adds the ones FR-025 item 6 needs.
- **Why 600 in Local** (A-02, accepted at G2): SYN 9.2's 600 is the Pilot figure; F-025 meets it in Local because the
  trend (at least five assessments for `ASM-COOLING`, several for others), the map and the heat map need history
  across 24 months, and Local is the pack every test runs on. It is generated, never hand-written.
- **Alternatives**: a smaller Local count (then SYN 12.2's FS-PRI row would be met only in the Pilot pack, which no
  F-025 test runs on).

## R-18 — One `changeSetting` for every settings door

- **Decision**: F-023's `changeSetting` steps (`api/risk-settings-doors.ts:63-85`) move, unchanged in behaviour, to
  `services/bff/src/api/setting-change.ts`, and both F-023's and F-025's settings doors call it (CR-F025-07 on F-023,
  a move with no behaviour change; F-023's TS-06 must still pass).
- **Alternatives**: copy it (P3 breach).

## R-19 — Performance (WVR-PERF-01)

- **Decision**: quick checks only inside the feature (`npm run test:perf:relationships`, a new script): a few loads of
  the priority list, the map, the heat map, the needs-attention list and one person page in simulated mode with the
  Local pack, each within 3 s; the planted-delay case; store-call budgets per door (`nfr-verification-plan.md`). The
  95% measure over many loads is done in the end-to-end performance pass (waiver WVR-PERF-01, **Observed**
  `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md`).

## Sources used

As `plan.md` "Sources used".
