# Implementation Plan: Priority, relationship status and heat map

**Branch**: `sdd/F-025` | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md) (unchanged at this stage; G2-approved
text `917e7f28ce77`)

**Input**: Feature specification `specs/025-priority-relationship-status-and/spec.md`; G2 approval record
(`governance/approvals/025-priority-relationship-status-and/G2.yaml`, 9 Dec 2026, coordinator under DLG-001) with its
five accepted defaults (Q1 to Q5, option A each), the two items **not delegated** (Q2 and Q3 / D12 stay with the
product owner as security lead and compliance owner; restrictive interims stand) and five "carry into the plan" notes,
all applied below (table "G2 notes applied"). Brief: "Depends on: F-014, F-016. Technical approach: follow the
constitution tech stack."

**Plan documents updated**: none outside this folder except `docs/architecture/architecture.md` (new §19, proposed).
`spec.md` is not changed (`checklists/spec-changes.md`).

## Summary

**Source**: F-025 FR-001 to FR-028, NFR-001 to NFR-003, SC-001 to SC-010; G2 approval 9 Dec 2026.

1. **Relationship doors** (ADR-F025-01): one contract, `relationship-bff.openapi.yaml`, **13 operations (7 read, 6
   write)** in the backend-for-frontend, over F-006's read and change sequences, following F-013's record-door
   conventions. Every list, position, point, cell and reason is worked out over rows read **as the user** (at most
   1,000 per table, `complete: false` beyond). No new table, column, package, service or service identity.
2. **Relationship status** is the status of the latest assessment (`assessedOn`, then `createdOn`, then id), worked
   out by one function and never stored (R-02, R-03).
3. **Recording** (ADR-F025-02): only a current primary or secondary owner holding the column profile; assessments are
   append-only. F-006 gains the rule `owned-stakeholder-assessment` and refuses edit and delete on assessments for every
   role (CR-F025-01); the records mock refuses update and archive (RS-22, CR-F025-02). A retry gives one assessment
   (kept reply + UUID v5 id).
4. **Priority** (ADR-F025-03): ordered per request by the integer weighted sum with the current weights (= the
   weighted average order of FR-009, no rounding); **no score is ever returned or shown**; the stored `priorityScore`
   is never written or read (A-03 decided).
5. **Views**: priority list, power-against-interest map with table twin, heat map of organisations by their people's
   status, needs-attention list and Home row, person and organisation page parts, stakeholder list chip and filter.
   A caller without the column profile gets `assessmentAccess: false` and nothing derived from an assessment (Q2).
6. **Settings**: `relationships.priorityWeights` and `relationships.attentionStatuses` are new; the existing
   `stale.days` (FS 5.4) is reused (P3). Missing → fail closed.
7. **Pack**: 594 new assessments (600 with the 6 placeholders), every FR-025 case named, the relationship answer key
   first, by script (FR-025 to FR-028).

Seven change requests on merged features: CR-F025-01 (F-006), -02 (F-005 mock), -03 (F-014), -04 (F-051), -05 (F-010),
-06 (design reference and F-050 tones), -07 (F-023, a move).

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`, **Observed**) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8`; MSAL as F-004; no router or UI package (F-013 ADR-F013-03); no chart package (the map is inline SVG buttons, the trend is F-013's `TrendChart`) |
| Backend | `node:https` server in `services/bff` (F-004); existing `jose` `6.2.19`, `ajv` `8.17.1`, `ajv-formats` `3.0.1` |
| Primary dependencies | **None new.** Reused: CON-08 (`createRecord` with `callerId`, `readRecord`, `listRecords` with `whereIn`, `updateRecord`); F-006 `access-reads.ts`, `access-changes.ts`, `access-logging-steps.ts`, `decideAction`, `hiddenFieldsOf`, `createIdempotentReplies`, `Problem`; F-014 `createRegisterReader`, `currentAssignments`, `accessOfNamedUser`, `mayOpen`, `lastContactOf`, `contactOf`, `peopleSeenInRole`, `hubUserNamesOf`, `HubUserRef`, `Kind`, `OwnerPicker`; F-013 conventions, `Cursor`, `PageSize`, `TrendChart`, `RecordList`, `problem-messages.ts`, `startSystem`; F-010 `registerFeaturePage`; F-051 `registerHomeCard`; F-023 `SettingIfMatch` and `changeSetting` (moved, CR-F025-07); F-050 tokens and components; F-043 `DoorRegistry` |
| Dev tooling (existing pins) | Vitest `4.0.15`, `@playwright/test` `1.65.1`, `@axe-core/playwright` `4.14.1`, openapi-typescript `7.13.0`, tsx `4.20.6` |
| Storage | No new table or column. Two new setting rows; `stale.days` reused. Nothing kept by the backend beyond F-006's kept replies and F-013's cursor key |
| Testing | Vitest unit, contract, system, security, integration; Playwright e2e, accessibility, performance |
| Target platform | Developer workstation and CI runner, loopback only, no tenant, no internet. Hosting is F-011 |
| Project type | Web screens + backend doors + access-model rule + mock rule + generator extension |
| Performance goals | pages ≤ 3 s at the 95th percentile (NFR-PERF-02; NFR-001), quick checks here (WVR-PERF-01) |
| Constraints | Simulated only; live refused; no secret in code; no direct call; WCAG 2.1 AA; no colour, size or spacing literal; no score shown |
| Scale and scope | 13 doors; 4 screens (list, map, heat map, needs attention) + page parts + form + Home row + list chip; Local pack 600 assessments over its stakeholders, 44 seeded users |

No `NEEDS CLARIFICATION` remains (`research.md` R-01 to R-19).

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites) | `npm test` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run` with the reason if gitleaks is absent); this feature's security tests `npm test -- tests/security/relationship-` |
| Contract check (first task) | `npm test -- tests/contract/relationship-bff-contract.test.ts` |
| Regenerate, validate, reconcile pack | `npm run generate`, `npm run validate`, `npm run reconcile` |
| Start everything | `npm run start:local` |
| Door inventory | `npm test -- tests/system/door-inventory.test.ts tests/system/relationship-door-inventory.test.ts` |
| Access probe | `npm test -- tests/system/access-probe-relationships.test.ts`; `npm run probe` (its fixed doors) |
| Browser suites | `npm run test:e2e` (per WVR-E2E-01: the feature's own specs each round, the full run once in the G5 round) |
| Performance | `npm run test:perf:relationships` (**new script**: `playwright test --config tests/performance/playwright.relationships.config.ts`) |
| Web API types | `npm run generate:api-types` extended with `openapi-typescript specs/025-priority-relationship-status-and/contracts/relationship-bff.openapi.yaml -o apps/web/src/features/relationships/relationship-types.ts` |

## Constitution Check — by principle

Every principle (constitution **1.6.0**), its control in `governance/gates/gate-catalogue.yaml` 2.7.0, and the
evidence. "Open" means a named decision closes it; it is not marked as passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan) | Every FR, NFR and SC maps to a component and a test | "Requirement-to-design map"; `test-strategy.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | Small modules named for their job (`latest-assessment.ts`, `relationship-status.ts`, `priority-order.ts`, `map-points.ts`, `heat-map.ts`, `needs-attention.ts`, `assessment-rules.ts`, `relationship-settings.ts`); glossary terms from the spec's Terms; a "How to read this change" note per PR | "Project structure" |
| P3 Simplest solution; one definition | none in catalogue (E06) | Pass (plan) | **Reused**: F-006 rights matrix and `decideAction` (the owner rule is an F-006 condition, CR-F025-01; no role name in F-025, TS-31), `hiddenFieldsOf` for the column profile, logging steps, kept replies, `Problem` kinds (none added); F-013 conventions, `Cursor`, `PageSize`, `TrendChart`, messages; F-014 reader and caps, `currentAssignments`, `lastContactOf` (the one "last contact"), `peopleSeenInRole` (the one role filter), `HubUserRef`, `Kind`, `OwnerPicker`; F-023 `SettingIfMatch` and `changeSetting` (moved to a shared module, CR-F025-07); the existing `stale.days` setting; F-050 status tokens; mock rule ids continue at RS-22 (highest in use RS-21, **Observed**). **First definitions**: `relationshipStatus` view values incl. `not-assessed`, `latestAssessmentOf`, the two setting keys, the refusal reasons of `data-model.md` §5, `owned-stakeholder-assessment`, RS-22, `RELATIONSHIP_STATUS_TONES`, the scatter and count-grid patterns (CR-F025-06). **Changes to others' artifacts by CR only**: CR-F025-01 to -07 | "Cross-feature dependencies"; "Simplicity check" |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | Web → backend only; backend → CON-08 only; no direct call; Power BI not used | "Integration decisions"; architecture §19 |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (first task) | `relationship-bff.openapi.yaml`, `relationship-settings.schema.json`, `relationship-answer-key.schema.json`, `relationship-screens-ui.md` and the CR texts written before code. The two JSON schemas parse (`jq empty`, **Observed**). The OpenAPI file is **not yet machine-parsed with its `$ref`s**: the repository's parser is not run in the plan stage. **TS-01 is the first task** | `contracts/*`; TS-01 |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass (plan) | Every read and write as the signed-in user. **No new service-identity use.** The audit call context only in CON-08 contract tests (TS-28), as F-014 and F-023 do. No user-facing count uses the count-only identity. No secret in browser code | `connector-impact.md` |
| P7 One access rule on every surface | GTE-RF-01 | Pass (early warning only); D14 confirmation **Open** with an interim default (OI-F025-03) | F-006 decision on every door, a repeat decided again before a kept reply; counts over returned rows; hidden = unknown, one 404 body; non-holders get nothing derived from an assessment; missing assignment facts grant nothing; missing settings fail closed | `ring-fencing-residency.md`; TS-03 to TS-06, TS-10, TS-12 |
| P8 Privacy and accountable AI | GTE-PRV-01 | **Open** for the compliance owner (OI-F025-01): Q2 and Q3 not delegated at G2; restrictive interims stand (no score shown; opinion views to holders only). AI: no AI runs in the hub | D12 drafted; opinion column-secured and logged; no score | `privacy-assessment.md` |
| P9 Data stays in Australia | GTE-RES-01 | Pass (local only) | Loopback; Dataverse per catalogue; hosting F-011 | "Processing location" |
| P10 Test first, synthetic, served when started, answer key | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (plan) | Failing test first per TS row; pack by script; every door reached through `startSystem` (TS-02); every read door probed (TS-03); **every seeded-record test takes expected values from the relationship answer key, counts the cases it ran and fails on 0** (1.6.0) | `test-strategy.md` |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | Pass (plan) | Five fault modes per door; nothing half written; input kept; plain messages | "Performance and reliability"; TS-26 |
| P12 Performance within budget | GTE-PERF-01 | Pass for what F-025 measures; the 95% measure over many loads is **waived to the end-to-end pass** (WVR-PERF-01, approved 9 Dec 2026), not passed | quick loads, planted delay, store-call budgets; 200 users and load data to F-036 | `nfr-verification-plan.md`; TS-33 |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | WCAG 2.1 AA; map and heat map keyboard-reachable with table twins; contrast on coloured cells in three themes | TS-24, TS-25, TS-29 |
| P14 Cost is a design input | GTE-COST-01 | Pass | Zero new licence and cloud cost, with the reason; owner named | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | No new package or service | Technical Context |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | Weights, attention statuses and days are settings; no client value in code (P-01: client supplies weights) | R-08 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` §19: context, containers, trust boundaries, flows, six text sequences with failure paths | architecture §19 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | No new backend; CON-08 and the records mock changed together (CR-F025-02); live refused | `connector-impact.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | F-025 sends nothing; the Home row is inside the hub | — |
| P20 Records in approved homes | GTE-ARCH-02 | Pass | Assessments and settings are Dataverse rows; the backend keeps no business record; relationship status is worked out, not copied | `data-model.md` |
| P21 A screen is built when it is seen | none in catalogue (review-only) | Pass (plan); the two new patterns **Open** until the owner accepts CR-F025-06 (OI-F025-04) | screens, viewports (1440 × 900, 390 × 844), themes and states listed (`relationship-screens-ui.md` UI-05; `test-strategy.md` picture list); pictures compared with `design/design-system.md` before G5 | TS-30 |

Additional controls: **GTE-SEC-03** (`threat-model.md`), **GTE-AGT-01** (approved tools only; no web access),
**GTE-AGT-02** (no human-owned file edited; agent-context update skipped as `AGENTS.md` requires).

**Post-design re-check**: no constitution breach. One waiver applies, WVR-PERF-01 (P12, speed measure). Open and not
marked passed: P5 (first task), P7's D14 confirmation, P8 (Q2, Q3 for the compliance owner), P21's two new patterns,
and the DEC rows still "Open" below.

## G2 notes applied

| G2 note | Where |
|---|---|
| 1. Exactly the SYN 9.4 attention set (4: one At risk, three stale; the 61-day case is one of the three) | R-13; TS-36; DEC-F025-10 (the existing pack's stale count is not yet measured) |
| 2. A-02: 600 assessments in Local; why; generated | R-17 |
| 3. FR-013 "the heat map"; an organisation's own assessment not counted; its row shows its people only | R-12; contract `getHeatMap`; TS-15 |
| 4. Story 3 sc. 9 to 11 are cross-cutting | "Cross-cutting acceptance" below |
| 5. Screens follow `design-system.md` §12 and the concept-04 pattern, theme v3, status tokens with icon and word | R-16; `relationship-screens-ui.md` UI-01, UI-04; CR-F025-06 |
| Q2, Q3 / D12 not delegated | P8 Open; OI-F025-01; nothing shows a score or widens who sees opinion values |

### Cross-cutting acceptance (Story 3 scenarios 9 to 11, every F-025 screen)

- Sc. 9 (change history): every saved assessment and every settings change — TS-28.
- Sc. 10 (theme, navigation, screenshots): every F-025 screen — TS-30, TS-02 (navigation built).
- Sc. 11 (accessibility at each FS 9.7 width): every F-025 screen and the form — TS-25, TS-29, TS-24.

## Cross-feature dependencies

The brief says "Depends on: F-014, F-016". Both are merged and on the base of `sdd/F-025` (**Observed**: their code and
`specs/` folders are on this branch). F-025 also consumes earlier merged features.

| Feature | Consumed | Gap, and how it is handled |
|---|---|---|
| **F-014** (dependency) | register reader and caps (`register-reads.ts:117`), `currentAssignments` (`owners.ts:41`), `accessOfNamedUser`, `mayOpen`, `contactOf`, `lastContactOf` (`linked-records.ts:79`), org roll-up (≤ 300), `peopleSeenInRole` (`roles-seen.ts:27`), `hubUserNamesOf`, `HubUserRef`, `Kind`, `OwnerPicker`, the person and organisation pages, `listStakeholders` | No relationship status on the list chip or filter (F-014 A-03 hands it to F-025); no place for the pill, header fact or sections on the pages; two tests assert no assessment section: **CR-F025-03**. No "is the user a current owner" helper (**Observed**): F-025 composes it from `currentAssignments` in F-006's facts (CR-F025-01) |
| **F-016** (dependency) | interaction `status` draft/confirmed and `occurredAt`, links (person ↔ interaction), drafts owner-only (ADR-F016-04); used through F-014's `contactOf`/`lastContactOf` | none: the needs-attention rule reuses F-014's last-contact definition, which counts confirmed interactions only |
| F-005 | CON-08, records mock, `assessment`, `setting`, `relationship-assignment` schemas, `child-of` rule, the 6 placeholder assessments and their canaries | no append-only rule for assessments: **CR-F025-02** (RS-22). `priorityScore` left unwritten (ADR-F025-03) |
| F-006 | `decideAction`, `ROLE_RIGHTS`, `hiddenFieldsOf`, column profile, logging steps, kept replies, ring-fencing surfaces | rights do not match FR-001/FR-004 (**Observed**): **CR-F025-01** |
| F-008 | restricted-read logging through F-006 | none |
| F-010 | shell; navigation item `priority-map` (`built: false`) | **CR-F025-05** (one value) |
| F-013 | conventions, `Cursor`, `PageSize`, `TrendChart`, `RecordList`, messages, `startSystem`, served contracts, door inventory | none; the assessment table is not added to F-013's generic doors (TS-08) |
| F-023 | `SettingIfMatch` (contract `$ref`), `changeSetting` | `changeSetting` lives in a risk file: **CR-F025-07** (move, no behaviour change) |
| F-043 | `DoorRegistry` | read door ids added at its documented extension point |
| F-048, F-014, F-016, F-023 | generator, cast, `*-items.ts` pattern, screening, writing audit, answer-key pattern | `relationship-items.ts`, `relationship-answer-key.ts` (next free pack version; 2.15.0 now) |
| F-050, F-051, F-052 | tokens (`color.status.good`, `.steady`, `.cooling`, `.risk`; chart palettes; `component.card.*`), components, theme v3, Home row framework (`needs-attention` row exists, empty) | no reason words on a Home item: **CR-F025-04**; no scatter or count-grid pattern and no relationship status tone mapping: **CR-F025-06** |

**Handed to other features**: F-015 (role lens over these views); F-027 (dashboard's relationship status and
needs-attention areas read `relationship-status.ts` and `needs-attention.ts`; FS-RPT-01; OI-F025-11); F-030
(briefing: relationship status); F-031 (weekly digest); F-034 (admin screens over `changePriorityWeights`,
`changeAttentionStatuses`, `changeStaleDays`, bound by FR-024's theme rule); F-036 (load data 9,000 assessments, 200
users, the privacy review NFR-PRV-01, OI-F025-06).

**New shared modules named for later features**: `services/bff/src/relationships/latest-assessment.ts` (the one
"latest assessment"), `relationship-status.ts` (`relationshipStatusOf`, `relationshipStatusesOf` for many
stakeholders; used by F-014's list through CR-F025-03), `needs-attention.ts`, `services/bff/src/api/setting-change.ts`
(every settings door), `apps/web/src/shared/components/status-tones.ts` `RELATIONSHIP_STATUS_TONES` (the one colour
mapping).

## Project Structure

### Documentation (this feature)

```text
specs/025-priority-relationship-status-and/
├── spec.md                       # unchanged (checklists/spec-changes.md)
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── relationship-bff.openapi.yaml
│   ├── relationship-settings.schema.json
│   ├── relationship-screens-ui.md
│   └── relationship-answer-key.schema.json
├── architecture/
│   ├── ADR-F025-01 … ADR-F025-03
│   └── CR-F025-01 … CR-F025-07
├── threat-model.md               # D04
├── nfr-verification-plan.md      # D05
├── test-strategy.md              # D07
├── connector-impact.md           # D11
├── privacy-assessment.md         # D12
├── cost-model.md                 # D13
├── ring-fencing-residency.md     # D14
└── checklists/ requirements.md, spec-changes.md, open-items.md
```

### Source code (repository root)

```text
services/bff/src/
├── server.ts                              # relationship-read / relationship-write routes beside risk routes
├── api/relationship-doors.ts              # 7 read handlers; BUILT_RELATIONSHIP_DOORS
├── api/relationship-write-doors.ts        # recordAssessment; the two refusals
├── api/relationship-settings-doors.ts     # three settings changes (via setting-change.ts)
├── api/setting-change.ts                  # moved from risk-settings-doors.ts (CR-F025-07)
├── api/relationship-problems.ts           # refusal reason → problem (data-model §5)
└── relationships/
    ├── latest-assessment.ts               # the latest assessment (R-03)
    ├── relationship-status.ts             # status of one or many stakeholders; masked for non-holders
    ├── assessment-rules.ts                # column profile; input checks; UUID v5 id (FR-001 to FR-006)
    ├── relationship-settings.ts           # read and check the three settings; fail closed
    ├── priority-order.ts                  # weighted-sum order, ties, positions (FR-009, FR-011)
    ├── map-points.ts                      # points, urgency steps, shared points (FR-012)
    ├── heat-map.ts                        # rows and cells over people (FR-013)
    ├── needs-attention.ts                 # reasons, Canberra days, owned first (FR-014, FR-015)
    └── relationship-reads.ts              # the reads as the user, caps, filters

packages/access-model/ role-rights.ts, decide-action.ts                 # CR-F025-01
services/bff/src/access/record-facts.ts                                 # CR-F025-01 (assessment facts)
mocks/record-store/ table-privileges.ts, role-rights-copy.ts, SPEC.md, description.ts   # CR-F025-01, -02
packages/navigation-catalogue/navigation-catalogue.ts                   # CR-F025-05
services/bff/src/api/register-doors.ts, register/stakeholder-cards.ts   # CR-F025-03 part A

apps/web/src/features/relationships/
├── relationship-client.ts  relationship-types.ts  relationship-messages.ts  relationship-registrations.tsx
├── PriorityPage.tsx  PriorityList.tsx  PriorityMap.tsx  PriorityMapTable.tsx
├── HeatMapPage.tsx  HeatMapGrid.tsx  HeatMapTable.tsx  NeedsAttentionPage.tsx
├── RelationshipStatusPill.tsx  LatestAssessment.tsx  AssessmentHistory.tsx  RelationshipTrend.tsx  AssessmentForm.tsx
└── use-needs-attention-row.tsx
apps/web/src/features/register/ PersonRecordPage.tsx, OrganisationRecordPage.tsx, RegisterBadges.tsx, StakeholderCards.tsx   # CR-F025-03 part B
apps/web/src/shared/records/home-card-registry.ts, features/shell/.../HomeRowCards.tsx, HomeBoard.tsx   # CR-F025-04
apps/web/src/shared/components/status-tones.ts                          # CR-F025-06 part B

data/synthetic/
├── relationship-items.ts  relationship-answer-key.ts
├── config/relationship-plan.json      # comments (WVR-002, screened), case plan
└── answer-key/relationship-answer-key.json

scripts/local-system/served-contracts.ts       # relationship contract served
mocks/ring-fence-probe/door-registry.ts        # relationship read-door ids
tests/ contract/relationship-bff-contract.test.ts  contract/record-store-f025*.test.ts
       system/relationship-*.test.ts  system/access-probe-relationships.test.ts  security/relationship-*.test.ts
       unit/relationship-*.test.ts  integration/relationship-pack.test.ts
       e2e/relationship-*.spec.ts  performance/playwright.relationships.config.ts, relationship-pages.perf.ts
```

**Structure decision**: BE-03 layering: `api/` (HTTP, input limits) → `relationships/` (domain, no vendor import) →
F-006 access → CON-08. The web feature folder registers `/priority-map` with `registerFeaturePage("priority-map", …)`
and the Home row with `registerHomeCard`.

## Integration decisions

| Touchpoint | Target | Connector | Pattern | Matrix row (IA-01) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Assessment reads (page parts, list, map, heat map, cell, needs attention, stakeholder list) | SYS-006 | CON-08 | BFF + connector, as the user | "hub access rules applied to the result?" yes; "ring-fenced?" yes | Yes (records mock) | UST tenant, a person | `relationship-bff.openapi.yaml`; F-005 store contract | §19.4 S1, S2, S3, S4 |
| Record an assessment | SYS-006 | CON-08 `createRecord` (`callerId`) | BFF + connector, as the user | same | Yes, changed by CR-F025-02 | a person (OI-F025-02) | same | §19.4 S5 |
| Settings (weights, attention statuses, stale days) | SYS-006 | CON-08 | BFF + connector, as the hub administrator | "configuration?" yes | Yes | a person | `relationship-settings.schema.json` | §19.4 S6 |
| Dashboard relationship status area | SYS-008 | CON-10 | **not used by F-025** (F-027) | — | — | — | — | — |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Relationship screens and parts | radar frontend React + TypeScript | general, general-personal, opinion (holders only) | browser, loopback; hosted F-011 | Yes (local) |
| Relationship doors | radar backend runtime | as above | loopback; hosted F-011 | Yes (local) |
| CON-08, records mock | SYS-006 | as above | loopback; Dataverse per catalogue | Yes |
| Pack, answer key, CI | F-001 pipeline | synthetic | as approved at F-001 | As approved |

## Access design

- **Reads**: F-006 role step `view`; every table read as the user; a second check per row; refused = missing (404,
  one body); every total, position, point and cell over returned rows only; one access-log entry per request that
  opened opinion fields (field names, count; never a value), fail closed (`log_unavailable`).
- **Column profile** (Q2): `hiddenFieldsOf(user, "assessment")` non-empty ⇒ `assessmentAccess: false`; no assessment
  is read; nothing derived is returned; the stakeholder list's `relationshipStatus` filter is 400 (R-10).
- **Recording** (Q1; ADR-F025-02): read the stakeholder as the user (hidden → 404); F-006 `create` with
  `stakeholderOwners` from current assignments read as the user (`owned-stakeholder-assessment`); column profile
  check; input checks (`data-model.md` §5); change logged before the store call; `Idempotency-Key`, decided again
  before any kept reply (P7); id UUID v5 (R-06).
- **Append-only**: F-006 refuses `edit`/`delete` for every role; RS-22; refusal doors answer 403
  `assessments_are_kept` after the stakeholder is found.
- **Filters**: owner (current assignments), role (F-014 `peopleSeenInRole` over links read as the user), organisation,
  relationship status (holders only). A hidden or unknown id gives an empty result, never a different status.
- **Settings**: read by every role with configuration view; written by the hub administrator only (F-006); `If-Match`.
- **Web**: shows what the backend returned; "Record an assessment" from `canRecord`; no score, no "rating", no "scope".

Surface list and D14: `ring-fencing-residency.md`.

## Screens and the design foundation

Detail: `contracts/relationship-screens-ui.md`.

- Every F-025 screen composes the shared parts of `design/design-system.md` (version 3) in theme version 3: §8
  components and §13 rules everywhere; §9 for the priority and needs-attention lists; §12.1 for the person and
  organisation page parts (the pill on the roles line, far right, **Observed** line 476); §10 for the Home row.
- Status uses `color.status.good`, `.steady`, `.cooling`, `.risk` through one mapping (`RELATIONSHIP_STATUS_TONES`),
  always with an icon and a word; "Not assessed" and "Hidden" in the neutral card colour.
- The scatter map and the count grid are new patterns: CR-F025-06 adds them to `design/design-system.md` first (§13),
  for the owner before the tasks are approved (OI-F025-04).
- A browser review at 1440 × 900 and 390 × 844 of every screen and state of UI-05 comes before G5 (P21; TS-30).

## Threat model summary

`threat-model.md`: seven elements, eighteen STRIDE threats, five LINDDUN flows. The main ones are:
- an opinion value, or an order, placement, count or reason derived from one, reaching a non-holder (T-01, T-02;
  TS-05, TS-16, TS-20);
- a record the user may not open in a list, count, point, cell or Home row (T-03; TS-03, TS-04, TS-15);
- a non-owner, steward, former owner or non-holder recording an assessment (T-05; TS-07);
- a saved assessment changed or deleted (T-06; TS-08);
- duplicates from a retry (T-08; TS-10);
- a non-administrator changing weights or thresholds (T-10; TS-12);
- a score reaching the browser (T-16; TS-13, TS-22).

Residual risks for the security lead: store role and column security proved on the mock only until sandbox
(OI-F025-02); an assessment created directly in the store outside the hub door (T-18); column-profile holders are a
placeholder (A-06).

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: pages ≤ 3 s (95%; quick loads here, the 95% measure at the end-to-end pass, WVR-PERF-01) | store-call budgets per door (`nfr-verification-plan.md`: list ≤ 42, map ≤ 41, heat map ≤ 30, needs attention ≤ 62, page parts ≤ 6); only needed fields; caps; non-holders read no assessment | TS-33 |
| NFR-PERF-10 / IA-11 | calls counted per door | TS-33 |
| NFR-INT-09: start < 5 min | no start-time work added | TS-02 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records mock / Dataverse | shell, other pages | read: F-013's "Something went wrong getting these records. Try again."; save: F-013's save words, input kept, nothing saved |
| Store times out after the create was sent | — | F-013's "The hub could not confirm the change." + "Open the record again…" (`outcome_unknown`); a retry with the same key gives the one assessment |
| Store throttled | — | F-013's "The hub is busy right now…" with `Retry-After` |
| Access log | nothing that needs a logged read | F-013's `log_unavailable` words |
| Weights, statuses or days setting missing | page parts, heat map, stakeholder list | M-12 on the list, map and needs-attention list; nothing ordered or flagged |
| Backend | the shell's own pages | F-013's "The hub is not available right now…" |

## Cost, run and support impact

- **Cost model (D13)**: zero new licence, zero cloud cost; build effort only. Cost owner: product owner.
- **Proposed class**: build — feature development; run — licence reuse and hosting (F-011). Finance confirms.
- **Support and monitoring**: backend logs carry the request id; opinion reads, restricted reads and refusals in
  F-006's access log; every assessment and settings change in the store's change history.
- **Rollback**: revert the F-025 merge commits (the seven CRs with them), then `npm run generate` to rebuild the pack
  version that preceded F-025's and its seeds. **No data migration**: no table or column was added; assessments saved
  through F-025 stay as ordinary `srih_assessment` rows (append-only rows are business records and are not deleted);
  the two new setting rows are left in place and read by nothing (or removed by the hub administrator). After the
  revert, F-006 again allows its earlier rights on assessments (the append-only rule goes with CR-F025-01) — a person
  decides whether that is acceptable before reverting. F-014's list returns to the record-status chip. If F-027, F-030
  or F-034 have merged by then, their readers of `relationship-status.ts` and the settings doors must be reverted first.

## Decisions and waivers

| ID | Summary | Owner | Status |
|---|---|---|---|
| ADR-F025-01 | Relationship doors over F-006, worked out over rows read as the user | architect | Proposed |
| ADR-F025-02 | Assessments append-only; recorded by a current owner holding the column profile | architect; security lead consulted | Proposed |
| ADR-F025-03 | Priority worked out per request; score never shown or stored | architect; compliance owner consulted | Proposed |
| DEC-F025-01 | CR-F025-01 (F-006 rule `owned-stakeholder-assessment`; no edit or delete on assessments; surfaces) and CR-F025-02 (RS-22) | product owner as F-006 owner; architect as F-005 owner; security lead | **Open**, G3 |
| DEC-F025-02 | FR-002 "the plan confirms": status and four scores required; sentiment and comment optional | product owner | **Open**, G3 (Proposal) |
| DEC-F025-03 | CR-F025-03 (F-014 list chip and filter, page parts, two tests) | product owner | **Open**, G3 |
| DEC-F025-04 | CR-F025-04 (F-051 reason words), CR-F025-05 (navigation built), CR-F025-06 (two design patterns; one tone mapping), CR-F025-07 (move `changeSetting`) | product owner | **Open**, G3; CR-F025-06's patterns before the tasks are approved (OI-F025-04) |
| DEC-F025-05 | Settings: reuse `stale.days`; attention statuses 1 to 4, never empty; days 1 to 3,650; missing → fail closed | product owner | **Open**, G3 (Proposal) |
| DEC-F025-06 | A non-holder's list, map and heat map answer 200 with `assessmentAccess: false` (not 403) | security lead | **Open**, G3 (Proposal) |
| DEC-F025-07 | Orders: priority ties by name then id; needs attention owned first, then name, then id (never by status) | product owner | **Open**, G3 (Proposal) |
| DEC-F025-08 | Map: shared point sized by the highest urgency among its members; marker of the first member with "and N more"; 20 members per point | product owner | **Open**, G3 (Proposal) |
| DEC-F025-09 | Message wording `relationship-screens-ui.md` UI-06 | product owner | **Open**, G3 (Proposal) |
| DEC-F025-10 | SYN 9.4's exact 4 in the Local pack: measured by the first generator task (TS-36). If earlier items already make other stakeholders stale, the product owner chooses (a) the 4 hold over F-025's stakeholders and the key records the whole-pack number, or (b) the Local number stands and the Pilot pack carries SYN 9.4 | product owner (synthetic-data owner role) | **Open**: decided when TS-36 first runs, before G5. Recommended: (a) |
| DEC-F025-11 | Pack: next free minor version at this feature's rebase; every seed re-derived; the 6 placeholders and every earlier item unchanged | synthetic-data owner | **Open**, G3 (Proposal, as DEC-F023-07) |
| DEC-F025-12 | Speed (**WVR-PERF-01**): NFR-001 and SC-007 keep their budget; quick checks only here; the 95% measure at the end-to-end pass | product owner | **Decided** (waiver approved 9 Dec 2026) |
| OI-F025-01 | D12: Q2 (who sees opinion-derived views), Q3 (no score), the four places 1-to-5 values show, REG-004 profiling | compliance owner (product owner under WVR-001; not delegated at G2) | **Open**; restrictive interims stand until decided; before G7 at the latest |
| OI-F025-02 | Sandbox: store role gives create and read only on `srih_assessment`, create only for owners; column security on the eight opinion columns | architect; security lead; a person runs sandbox | Open, before the first sandbox run |
| OI-F025-03 | D14 confirmation that the surfaces meet FS-ACC-03 to 05 | compliance owner; security lead | Open: interim default as F-023's; not recorded as confirmed; before G7 |
| OI-F025-04 | CR-F025-06: the owner accepts the scatter and count-grid patterns into `design/design-system.md` | product owner | Open, **before the tasks are approved** (G4) |
| OI-F025-05 | E09: agent-written pack comments are logged in the writing audit and screened (spec flag). At G3 only the plan's provision can be checked (R-17, TS-34) | reviewer | Open: provision at G3, text at G5 |
| OI-F025-06 | Load data (9,000 assessments): beyond the 1,000-row cap; whether a store-side "latest assessment" view is needed | F-036 owner | Open, at F-036 G3 |
| OI-F025-07 | Proposed glossary terms (assessment, relationship status, priority score, priority weights, attention thresholds, needs attention, relationship owner) | glossary owner | Open, G7 batch |
| OI-F025-08 | `priorityScore` is a column no view uses: keep or remove (schema decision) | F-005 owner | Open, no gate (later) |
| OI-F025-09 | P-01: the client supplies the weights and confirms the thresholds | product owner | Open, before F-036 |
| OI-F025-10 | P-02: name the feature carrying NFR-PRV-05 (correcting an assessment) | product owner | Open |
| OI-F025-11 | F-027's plan reads `relationship-status.ts` and `needs-attention.ts` rather than reading assessments itself | product owner (F-027) | Open, at F-027 G3 |
| WVR-001 | Single approver (existing) | — | In force to 2027-03-31 |
| WVR-PERF-01 | Long speed runs in one end-to-end pass | product owner | In force (approved 9 Dec 2026) |
| WVR-E2E-01 | Full suites once per feature (G5 round) and nightly | product owner | In force |

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Relationship contract and 13 doors | FR-001 to FR-019 | F-013 generic doors: no derived views; would expose assessments to change (R-01) |
| `latest-assessment.ts`, `relationship-status.ts` | FR-006, FR-017, FR-018 | a stored status column: second definition and write (R-02) |
| `priority-order.ts` (integer weighted sum) | FR-009, FR-011 | stored score: stale on weight change (R-04) |
| `map-points.ts` | FR-012 | jitter: positions no longer exact (R-11) |
| `heat-map.ts` + `listHeatMapCell` | FR-013 | cell people in the grid reply: unbounded reply |
| `needs-attention.ts` | FR-014 to FR-016 | a second "last contact": P3 (R-09) |
| F-006 rule `owned-stakeholder-assessment`; append-only | FR-001, FR-004 | role-name check: P3 (R-05) |
| RS-22 | FR-004 | none: the mock must mirror the rule (P18) |
| Two refusal doors | FR-004, Story 1 sc. 4 ("the hub refuses with a message") | no route: a 404 would not say why |
| Two setting keys (+ reused `stale.days`) | FR-010, FR-014 | one combined row: second definition of the days (R-08) |
| `setting-change.ts` (moved) | FR-010, FR-014 | copy F-023's steps: P3 (R-18) |
| `RELATIONSHIP_STATUS_TONES`; two design patterns | FR-013, FR-020, FR-024 | local styling: forbidden by §13 (R-16) |
| `relationship-items.ts`, `relationship-answer-key.ts` | FR-025 to FR-028 | hand fixtures: forbidden by the brief |
| `test:perf:relationships` script | NFR-001 | run by hand: not repeatable |

## Requirement-to-design map

| ID | Plan section / component | Verification |
|---|---|---|
| FR-001 | `recordAssessment`; `assessment-rules.ts`; CR-F025-01 part A | TS-07 |
| FR-002 | `AssessmentInput`; reasons `out_of_range`, `not_on_scale`, `required`, `too_long`; DEC-F025-02 | TS-09 |
| FR-003 | backend sets `assessedBy`, `assessedOn`; store `child-of` scope; `not_settable` | TS-07, TS-09 |
| FR-004 | CR-F025-01 part B; RS-22; refusal doors | TS-08 |
| FR-005 | form M-01 | TS-21 |
| FR-006 | kept reply + UUID v5; `latest-assessment.ts` | TS-10, TS-11, TS-18 |
| FR-007 | `hiddenFieldsOf`; `assessmentAccess`; R-10 | TS-05 |
| FR-008 | F-006 logging steps | TS-06, TS-38 |
| FR-009 | `priority-order.ts`; ADR-F025-03 | TS-13, TS-18 |
| FR-010 | `relationships.priorityWeights`; `changePriorityWeights` | TS-12 |
| FR-011 | `listPriority` | TS-13 |
| FR-012 | `getPriorityMap`, `map-points.ts`, `PriorityMap`, `PriorityMapTable` | TS-14, TS-24 |
| FR-013 | `getHeatMap`, `listHeatMapCell`, `heat-map.ts`, `HeatMapGrid`, `HeatMapTable` | TS-15, TS-24, TS-29 |
| FR-014 | `needs-attention.ts`; `relationships.attentionStatuses`; `stale.days`; two change doors | TS-12, TS-16, TS-18 |
| FR-015 | `listNeedsAttention` | TS-16, TS-05 |
| FR-016 | Home row registration; CR-F025-04 | TS-23 |
| FR-017 | `getStakeholderAssessments`; page parts; CR-F025-03 part B | TS-11, TS-17, TS-21 |
| FR-018 | CR-F025-03 part A | TS-20 |
| FR-019 | every read door; surfaces; probe; canary | TS-03, TS-04 |
| FR-020 | UI-03; no score in any reply | TS-13, TS-22 |
| FR-021 | store change history | TS-28 |
| FR-022 | UI-06; F-013 messages | TS-26, TS-32 |
| FR-023 | served contracts, inventory, probe, contract and fault tests | TS-01, TS-02, TS-03, TS-26, TS-27 |
| FR-024 | "Screens and the design foundation"; tokens; CR-F025-05, -06; screenshots | TS-30, TS-02 |
| FR-025 | `relationship-items.ts`, `relationship-plan.json` | TS-34, TS-36 |
| FR-026 | `relationship-answer-key.ts` | TS-35 |
| FR-027 | seeds, pack version, determinism, reconciliation | TS-34 |
| FR-028 | screening, safety, writing audit | TS-34 |
| NFR-001 | performance config; budgets | TS-33 |
| NFR-002 | every screen | TS-24, TS-25, TS-29 |
| NFR-003 | offline config; pack only; sandbox file for a person | TS-37, TS-27 |
| SC-001 | TS-07, TS-08, TS-09, TS-10 | |
| SC-002 | TS-12, TS-13, TS-14, TS-22 | |
| SC-003 | TS-15, TS-04 | |
| SC-004 | TS-16, TS-23, TS-05 | |
| SC-005 | TS-11, TS-17, TS-21 | |
| SC-006 | TS-03, TS-04, TS-05, TS-06 | |
| SC-007 | TS-33 | |
| SC-008 | TS-34, TS-35, TS-36 | |
| SC-009 | TS-02, TS-26, TS-27 | |
| SC-010 | TS-30, TS-25 | |

## Agent context update

The Spec Kit step that updates an agent context file is **skipped**: `AGENTS.md` and `CLAUDE.md` are human-owned.

## Complexity Tracking

No constitution exception.

**Waiver applied: WVR-PERF-01** (approved by the product owner on 9 Dec 2026). F-025 keeps the budget of NFR-001 and
SC-007 but runs only quick speed checks; the 95% measure over many loads is done in the end-to-end performance pass
(DEC-F025-12).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/025-priority-relationship-status-and/spec.md` | G2-approved text | `917e7f28ce77` |
| `governance/approvals/025-priority-relationship-status-and/G2.yaml` | 2026-12-09 | `5ef1b4a98467` |
| `specs/025-priority-relationship-status-and/reviews/spec-review.md` | Pass 1 | `22b53585c28b` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | approved 9 Dec 2026 | `c9a8d9e1eefe` |
| `governance/decisions/WVR-E2E-01-full-test-runs.md` | approved 8 Dec 2026 | `6a84320bc91a` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `design/design-system.md` | Version 3 (8 Dec 2026) | `6f085aed772e` |
| `packages/canonical-model/schemas/assessment.schema.json` | merged F-005 | `589235d03ef5` |
| `packages/canonical-model/schemas/setting.schema.json` | merged F-005 | `ee881480877d` |
| `packages/canonical-model/schemas/relationship-assignment.schema.json` | merged F-005 | `891c845fa31c` |
| `packages/canonical-model/table-rules.ts` | merged F-005 | `54840f5ae285` |
| `connectors/record-store/port.ts` | merged F-005 + later | `6b3662098881` |
| `mocks/record-store/table-privileges.ts` | merged F-023 | `242dc93ff12f` |
| `mocks/record-store/SPEC.md` | merged (RS-01 to RS-21) | `3e3baa7eface` |
| `packages/access-model/role-rights.ts` | merged F-006 + F-016 | `d4737e6b37ed` |
| `packages/access-model/decide-action.ts` | merged F-006 | `26f70f3c91c9` |
| `packages/access-model/user-access.ts` | merged F-006 | `3d29006b9e33` |
| `services/bff/src/access/record-facts.ts` | merged F-006 | `e179421b0981` |
| `services/bff/src/access/access-reads.ts` | merged F-006 | `4a98df979640` |
| `services/bff/src/register/owners.ts` | merged F-014 | `2cb2919faf38` |
| `services/bff/src/register/linked-records.ts` | merged F-014 + F-016 | `a95408f0f867` |
| `services/bff/src/register/roles-seen.ts` | merged F-014 | `dc8466233810` |
| `services/bff/src/register/register-reads.ts` | merged F-014 | `00f82105a59e` |
| `services/bff/src/api/risk-settings-doors.ts` | merged F-023 | `5800d1ed5281` |
| `apps/web/src/shared/records/home-card-registry.ts` | merged F-051 + F-023 | `f883bf843286` |
| `apps/web/src/shared/records/record-page-slots.ts` | merged F-013 + later | `0434627be1d3` |
| `apps/web/src/shared/components/status-tones.ts` | merged F-050 | `55d65009ea89` |
| `packages/navigation-catalogue/navigation-catalogue.ts` | merged F-010 + later | `890c9f46fc6c` |
| `packages/design-tokens/tokens.ts` | merged F-050 | `3312fc35cf8e` |
| `data/synthetic/hub-records.ts` | pack 2.15.0 | `680e18560fd3` |
| `data/synthetic/config/pack.json` | 2.15.0 | `628dc447767b` |
| `data/synthetic/access-settings-seed.ts` | merged F-006 | `b5861b749646` |
| `tests/security/ring-fencing-surfaces.ts` | merged | `6908611a60db` |
| `specs/014-stakeholder-register-and-organisation/plan.md` | merged F-014 | `cfc6ea22e2c1` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | merged F-014 1.1.0 | `19c7947c6609` |
| `specs/016-interaction-history/plan.md` | merged F-016 | `5e1481453895` |
| `specs/023-risk-and-escalation-register/plan.md` | merged F-023 | `41caed86347a` |
| `specs/023-risk-and-escalation-register/contracts/risk-bff.openapi.yaml` | merged F-023 1.0.0 | `e24640e6265a` |
| `docs/architecture/architecture.md` | before this change | `9ab72681e73c` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/plan-template-governance.md` | governed-sdd 2.7.0 | `623b16a9509b` |
