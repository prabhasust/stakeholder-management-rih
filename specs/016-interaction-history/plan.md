# Implementation Plan: Interaction history

**Branch**: `sdd/F-016` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md) (unchanged at this stage; G2-approved
text, SHA-256 `5e899892bce6`)

**Input**: Feature specification from `specs/016-interaction-history/spec.md`; G2 approval record
(`governance/approvals/016-interaction-history/G2.yaml`, 2026-12-06) and its four conditions.

**G2 conditions, where each is met**:
1. The restore list (FR-035) is a new surface → in the ring-fencing test pack, the access probe and the canary sweep:
   `ring-fencing-residency.md` (row "Restore list"), TS-03, TS-08, TS-25.
2. How the acting role is recorded for restore, and what happens when the person changes role → ADR-F016-05,
   `data-model.md` §2 "Acting role".
3. Spec reorders and the wording correction → **not done at this stage** (G2: "the next time spec.md is edited"; the
   plan needs no spec edit): OI-F016-07.
4. A-05 comparison with the approved F-013 Story 5 and FR-029 → "A-05 comparison" below; the verbatim part is
   OI-F016-03.

## Summary

**Source**: F-016 FR-001 to FR-035, NFR-001 to NFR-003, SC-001 to SC-013; Q1 to Q6 (assumed defaults; Q6 pending the
product owner).

1. **Timeline building block** (ADR-F016-02): a backend entry-kind registry (`services/bff/src/timeline/`) and one
   door `getTimeline` that merges kinds with keyset paging; a web block (`apps/web/src/shared/timeline/`) shown in
   the person and organisation pages' timeline column through F-013's slot. Later features add a kind, not plumbing.
2. **Interaction doors** (ADR-F016-01): 12 operations in `interaction-bff.openapi.yaml` over F-006, following F-013's
   record-door conventions and F-014's write conventions (`once()`, `If-Match`, change sets).
3. **Drafts owner-only everywhere** (ADR-F016-04): one rule in F-006 (CR-F016-02 A) plus a store filter and the mock
   copy RS-20, so every surface, old and new, hides another user's draft.
4. **Archive and soft delete** (ADR-F016-05): one removed state with its kind; the kind records the acting role;
   restore by a current holder of that kind's right; a restore list for those holders. Never a hard delete.
5. **Types as a setting** (ADR-F016-03): `interaction.types` (codes kept); topics through F-014's reference doors.
6. **View source** (ADR-F016-06): through CON-02, CON-03 and CON-05 as the user; header only; nothing kept.
7. **Pack 2.8.0**: the 500 planned links built by script, plus every FR-031 case and the interaction answer key.

Six change requests on merged features (CR-F016-01 to CR-F016-06), all additive except CR-F016-01 part A (an enum
becomes a pattern that accepts every earlier value).

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8`; MSAL as F-004; no router or UI package (F-013 ADR-F013-03) |
| Backend | `node:https` server in `services/bff` (F-004); existing `jose`, `ajv`, `yaml` |
| Primary dependencies | **None new.** Reused: F-005 CON-08 and records mock; F-006 `access-reads`, `access-changes`, `decideAction`, `ROLE_RIGHTS`, `grantHeld`, `canSee`, `Problem`, settings; F-007 documents gateway and CON-05; F-013 record-door conventions, cursor, `PageSize`, `RecordPage`, `registerRecordPageSlots`, `StatusChip`, `RoleChip`, `SensitivityBadge`, `SourceLink`, `MaskedValue`, `EmptyState`, `ErrorState`, `formatDate`/`formatTime`, `problemMessage`, quick-create registry, `startSystem`, served contracts, door inventory; F-014 `once()`, `IfMatch`, `WriteResult`, `HubUserRef`, `ReferenceValueRef`, `searchStakeholders`, `visible-organisation.ts`, roll-up, reference-value doors; F-017 mail and calendar gateways; F-043 `DoorRegistry`; F-048/F-014 generator pattern |
| Dev tooling (existing pins) | Vitest `4.0.15`, Playwright `1.65.1`, openapi-typescript `7.13.0`, tsx `4.20.6` |
| Storage | None new. Records in Dataverse (records mock in simulated mode); idempotent replies and cursor key in backend memory (F-006, F-013); view and filter state in browser memory |
| Testing | Vitest unit, contract, system, security; Playwright e2e, accessibility, performance |
| Target platform | Developer workstation and CI runner, loopback only, no tenant, no internet; hosting is F-011 |
| Project type | Web building block and screens + backend doors + access-model change + connector/mock change + generator extension |
| Performance goals | page with first timeline page ≤ 3 s, keyword filter ≤ 5 s at the 95th percentile (NFR-PERF-02, -03; NFR-001) |
| Constraints | Simulated only; live refused; no secret in code; no copy of source content; no direct call; WCAG 2.1 AA |
| Scale and scope | 12 operations; 1 shared block; 5 screens (page, form, restore list, view-source panel, timeline column); Local pack (150 interactions, ~500 links, 40 people, 10 organisations) |

No `NEEDS CLARIFICATION` remains: research R-01 to R-16 resolve every unknown.

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites) | `npm test` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run` with the reason if gitleaks is not installed); this feature's security tests `npm test -- tests/security` |
| Contract check (first task) | `npm test -- tests/contract/interaction-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` |
| Regenerate, validate, reconcile pack | `npm run generate`, `npm run validate`, `npm run reconcile` |
| Start everything | `npm run start:local` |
| Door inventory | `npm test -- tests/system/door-inventory.test.ts` |
| Access probe | `npm run probe` |
| Browser suites | `npm run test:e2e` |
| Performance | `npm run test:perf:interactions` (**new script**: `playwright test --config tests/performance/playwright.interactions.config.ts`) |
| Web API types | `npm run generate:api-types` extended to generate `apps/web/src/features/interactions/interaction-types.ts` from `interaction-bff.openapi.yaml` |

## Constitution Check — by principle

Every principle (constitution 1.4.0), its control in `governance/gates/gate-catalogue.yaml` 2.7.0, and the evidence.
"Open" means a named decision closes it; it is not marked as passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan) | Every FR, NFR and SC maps to a component and a test | "Requirement-to-design map"; `test-strategy.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | Small modules named for their job (`entry-kinds.ts`, `interaction-entry-kind.ts`, `timeline-merge.ts`, `entry-people.ts`, `confirm-rules.ts`, `removal.ts`, `source-view.ts`), glossary terms, "How to read this change" per PR | "Project structure" |
| P3 Simplest solution; one definition | none in catalogue (E06) | Pass (plan) | **Reused**: F-006 rights matrix (draft, removal and owned-stakeholder rules added there, not beside it), `Problem`, `RequestId`, `IdempotencyKey`; F-013 conventions, cursor, page size, blocks, slot; F-014 write conventions, `IfMatch`, views, roll-up, reference doors, people search; F-017/F-007 gateways. **First definitions** (shared, named for later features): `services/bff/src/timeline/entry-kinds.ts`, `apps/web/src/shared/timeline/`, setting `interaction.types`, `removal` field, `interaction-answer-key` schema. **Changes to others' artifacts by CR only**: CR-F016-01 (F-005), -02 (F-006), -03 (F-014), -04 (F-010, F-013), -05 (backend body limit), -06 (F-017) | "Cross-feature dependencies"; "Simplicity check" |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | Web → backend only; backend → CON-08, CON-02, CON-03, CON-05 as the user; no direct call | "Integration decisions"; architecture §12 |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (first task) | `interaction-bff.openapi.yaml`, `timeline-building-block.md`, `interaction-screens-ui.md`, `interaction-answer-key.schema.json` and the CR contract changes are written before code. **The OpenAPI contract has not been machine-parsed**: running a parser needed a permission this run did not have (refused). The answer-key schema passed `jq empty` (**Observed**). **TS-01 is the first task**: it parses the contract and resolves every cross-file `$ref`; any finding is fixed before any other task | `contracts/*`; TS-01 |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass (plan) | Every read and write as the signed-in user; **no service identity used**; owner, status and scope never taken from a body; no secret in browser code; Graph scopes delegated and already proposed (no new scope) | `connector-impact.md`; T-06, T-11, T-14 |
| P7 One access rule on every surface | GTE-RF-01 | Pass (early warning only) | F-006 decision on every door; the draft, removal and owned-stakeholder rules go into F-006 (CR-F016-02), so F-013's and F-014's surfaces get them too; visible people only; filters over visible links; restore list in probe and sweep (G2 condition 1). Store-level draft enforcement is OI-F016-01 | `ring-fencing-residency.md`; TS-03, TS-07, TS-08, TS-09, TS-25 |
| P8 Privacy and accountable AI | GTE-PRV-01 | Pass (plan) for privacy; AI not applicable (no AI runs; the agent's pack text is under WVR-002, OI-F016-06); calendar read without opt-in **Open** (DEC-F016-09); REG-004 profiling view **Open** (OI-F016-09) | D12 drafted; opinion masked and logged; header-only source; no copy | `privacy-assessment.md` |
| P9 Data stays in Australia | GTE-RES-01 | Pass (local only) | Loopback; hosting F-011; SYS-002/SYS-021 residency placeholder is REG-002 (compliance owner) | "Processing location" |
| P10 Test first, synthetic, served when started | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (plan) | Failing test first per TS; pack by script; every door reached through `startSystem`; read doors probed | `test-strategy.md`; TS-02, TS-03, TS-29 |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | Pass (plan) | Change sets all or nothing; never a partial timeline as complete; plain messages; "View source" failure changes nothing else | "Performance and reliability"; TS-28, TS-21 |
| P12 Performance within budget | GTE-PERF-01 | Pass for what F-016 can measure | 3 s and 5 s measured in simulated mode; store-call budgets per door; year-3 scale to F-036 | `nfr-verification-plan.md` |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | WCAG 2.1 AA; keyboard expand and filters; icon + word on every status | TS-33 |
| P14 Cost is a design input | GTE-COST-01 | Pass | Zero new licence and cloud cost with the reason; owner named | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | No new package or service | Technical Context |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | Types and topics are settings and reference rows; words are settings | ADR-F016-03 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` §12: context, containers, trust boundaries, flows, seven sequences with failure paths | architecture §12 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | No new backend; CON-08 and records mock changed together (CR-F016-01); CON-03 and calendar mock together (CR-F016-06); live refused | `connector-impact.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | Nothing is sent; "View source" only reads | — |
| P20 Records in approved homes | GTE-ARCH-02 | Pass | Records only in Dataverse; no source content kept; the backend keeps only idempotent replies and the cursor key in memory | `data-model.md` |

Additional controls: **GTE-SEC-03** (`threat-model.md`), **GTE-AGT-01** (approved tools only; no web access used),
**GTE-AGT-02** (no human-owned file edited; the agent-context update is skipped as `AGENTS.md` requires).

**Post-design re-check**: no breach, no waiver needed. Open and not marked passed: P5 (first task), DEC-F016-01 to -06,
-09, -11, -12 and OI-F016-01 to OI-F016-11 ("Decisions and waivers").

## Cross-feature dependencies

The brief says "Depends on: F-014". F-016 consumes merged features only (`spec.md` Dependencies, all merged).

| Feature (merged) | Consumed | Gap, and how it is handled |
|---|---|---|
| F-014 | person and organisation pages; `visible-organisation.ts`; roll-up (`rollUpOf`, 300 cap, hierarchy fallback); `once()`, `keyOf`, `versionOf`, `problemOfWrite`; `IfMatch`, `WriteResult`, `HubUserRef`, `ReferenceValueRef`, `Date`; `searchStakeholders` (form people search, internal people by `personType`); reference-value doors; `earlierName`/`nameChangedOn` (name on the day); Roles seen and last contact (already leave every draft out, `linked-records.ts:70-76`) | pages bypass F-013's `RecordPage`, so no timeline column; no `topic` list; roll-up is inside a door module: **CR-F016-03** A, B, D; register answer key regenerated over the new links (C) |
| F-013 | record-door conventions RDC-01 to RDC-13, cursor, `PageSize`, `RecordPage`, `registerRecordPageSlots` (`timeline` slot), building blocks, problem messages, quick-create registry, `startSystem`, served contracts, door inventory | generic doors and record fields: **CR-F016-04** B, C; GAP: none |
| F-006 | `access-reads`, `access-changes`, `decideAction`, `ROLE_RIGHTS`, `grantHeld`, `canSee`, `hiddenFields`, access log, setting-change door, `Problem` | no draft rule, removal kinds, owned-stakeholder grant, associate, types setting validator; probe and surfaces registry need F-016 entries: **CR-F016-02** A to F; body limit: **CR-F016-05** |
| F-005 | CON-08, records mock, canonical schemas, `associate(topics)`, `applyChangeSet`, `archiveRecord` | fixed type enum, no restore, no removal kind, list options, topic read and remove, RS-20, change-set size: **CR-F016-01** A to F |
| F-017 | mail and calendar gateways (no route yet), CON-02 `readSavedMessage`, CON-03 | `readEvent` needs capture opt-in: **CR-F016-06** (DEC-F016-09); on-behalf-of for sandbox: OI-F017-03 (F-017's) |
| F-007 | documents gateway (`listFolders`, `listDocuments`, `readDocumentDetails`), CON-05 | none (no list by parent, so the chooser lists the user's folders) |
| F-010 | shell, navigation item `interactions` (`built: false`), `registerFeaturePage` | **CR-F016-04** A |
| F-004 | seeded users, identity mock, token checks | none |
| F-043 | `DoorRegistry`, `RECORD_DOORS` | six read door ids added at its extension point (CR-F016-02 F) |
| F-003, F-048, F-014 | generator, cast, `local-generation-plan.json`, screening, writing audit, answer-key pattern | 500 planned links not written; no topics, sources, upcoming items, types setting: `interaction-items.ts` (pack 2.8.0) |

**Handed to other features**: F-018 ("Save an email" quick action and capture-made interactions with `sourceType`),
F-021 (commitment entry kind; "Add commitment" place), F-022 and F-023 ("Add issue", "Add risk"), F-027 (status and
removal on every interaction: reports leave drafts and removed out), F-028 (same for AI), F-034 (administrator screens
over `interaction.types` and the `topic` list), F-035 (activity feed reuses the block), F-036 (load and year-3).

**New shared modules named for later features**: `services/bff/src/timeline/entry-kinds.ts`
(`registerTimelineEntryKind`), `apps/web/src/shared/timeline/` (`Timeline`, `registerEntryKindDisplay`,
`registerTimelineQuickAction`), `services/bff/src/register/roll-up.ts` (CR-F016-03 D), setting `interaction.types`.

## A-05 comparison (G2 condition 4)

The approved F-013 text (SHA-256 `169a5981ac32`) is not in any git ref of this checkout (research R-16, **Observed**).
What survives of it, and where F-016 has it:

| Element of the approved F-013 Story 5 / FR-029 (where it survives) | F-016 | Difference |
|---|---|---|
| Story 5 had seven scenarios (F-013 spec line 134) | Stories 1, 2, 8 (21 scenarios) | Cannot compare verbatim (OI-F016-03) |
| Entry frame with "who"; G2 item "people and role chips on timeline entries" (F-013 spec review line 39; SCH-10) | FR-002, Story 1 sc. 2, 3 | None found: people and role chips are in |
| T used in Story 5 sc. 1 (review line 42) | Terms (SYN-TIM-01), FR-031 item 10 | None |
| Framework answer key held "timeline groups" (F-013 G2 pack line 24) | FR-032 (groups and order) | None |
| Timeline slot, stacking key details → timeline → assistant (F-013 FR-016) | FR-005 | None |
| FS-INT-04 "newest first" (F-013 coverage row) | FR-001 History newest first | None; F-016 adds the "Upcoming and overdue" group from the F-016 brief |

## Project Structure

### Documentation (this feature)

```text
specs/016-interaction-history/
├── spec.md                       # unchanged at this stage
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── interaction-bff.openapi.yaml
│   ├── timeline-building-block.md
│   ├── interaction-screens-ui.md
│   └── interaction-answer-key.schema.json
├── architecture/
│   ├── ADR-F016-01 … ADR-F016-06
│   └── CR-F016-01 … CR-F016-06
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
├── server.ts                              # mount timeline and interaction routes; per-route body limit (CR-F016-05)
├── api/interaction-doors.ts               # 6 read handlers: input limits → domain → F-006 → views
├── api/interaction-write-doors.ts         # 6 write handlers (once, If-Match, change sets, refuseHardDelete)
├── timeline/
│   ├── entry-kinds.ts                     # registry (TB-01) — shared
│   └── timeline-merge.ts                  # sort key, merge, de-duplicate, cursor
├── interactions/
│   ├── interaction-entry-kind.ts          # the interaction kind: queries, groups, post-filters
│   ├── entry-people.ts                    # visible people, role chips, name on the day
│   ├── filter-choices.ts                  # choices over visible entries
│   ├── interaction-writes.ts              # change sets for create and update
│   ├── confirm-rules.ts                   # FR-021 (I-INV-1)
│   ├── removal.ts                         # remove, restore, restore list
│   ├── interaction-types.ts               # read the interaction.types setting
│   └── source-view.ts                     # SourceView over the gateways (ADR-F016-06)
└── register/roll-up.ts                    # CR-F016-03 D

connectors/record-store/  mocks/record-store/        # CR-F016-01
connectors/outlook-calendar/  mocks/outlook-calendar/ # CR-F016-06
packages/access-model/                               # CR-F016-02
packages/canonical-model/schemas/interaction.schema.json   # CR-F016-01 A, B

apps/web/src/
├── shared/timeline/  Timeline.tsx  TimelineEntry.tsx  TimelineFilters.tsx  entry-kind-display.ts  timeline-place.ts  timeline-client.ts
├── features/register/PersonRecordPage.tsx, OrganisationRecordPage.tsx     # CR-F016-03 A
└── features/interactions/
    ├── interaction-client.ts  interaction-types.ts  interaction-messages.ts  interaction-registrations.tsx
    ├── InteractionRecordPage.tsx  InteractionForm.tsx  PeopleGrid.tsx  SourceChooser.tsx  SourcePanel.tsx
    └── RemovedInteractionsPage.tsx

data/synthetic/
├── interaction-items.ts  interaction-answer-key.ts
├── config/interaction-plan.json          # cases, topics, types, sources (WVR-002 text, screened)
└── answer-key/interaction-answer-key.json

scripts/local-system/served-contracts.ts     # interaction contract served
mocks/ring-fence-probe/door-registry.ts      # six read door ids
tests/security/ring-fencing-surfaces.ts      # builtBy "F-016" surfaces

tests/ contract/  system/interaction-*.test.ts  security/interaction-*.test.ts  unit/interaction-*.test.ts  unit/timeline-*.test.ts
      e2e/interaction-*.spec.ts  performance/playwright.interactions.config.ts
```

**Structure decision**: BE-03 layering: `api/` (HTTP) → `interactions/`, `timeline/` (domain, no vendor import) →
F-006 access → CON-08; the source door → gateways → CON-02/03/05. The web feature folder registers its pages through
CR-F016-04, the timeline slot through F-013, its quick action through `timeline-place.ts`.

## Architecture views

`docs/architecture/architecture.md` §12 (proposed in this plan): context and container deltas, trust boundaries, data
flows and seven text sequences, each with its failure path (S1 person timeline, S2 organisation timeline, S3 log and
confirm, S4 conflicting saves, S5 soft delete and restore, S6 View source, S7 a second entry kind).

## Integration decisions

| Touchpoint | Target | Connector | Pattern | Matrix row (IA-01) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Timeline, interaction reads, filter choices, restore list | SYS-006 | CON-08 | BFF + connector, as the user | "hub access rules applied?" yes; "joins or reshapes?" yes; "ring-fenced?" yes | Yes (records mock) | UST tenant, a person | `interaction-bff.openapi.yaml`; F-005 store contract (CR-F016-01) | §12.4 S1, S2 |
| Interaction writes (create, update, confirm, remove, restore, topics) | SYS-006 | CON-08 (`applyChangeSet`, `restoreRecord`) | BFF + connector, as the user | same | Yes, changed by the CR | a person | same | §12.4 S3, S4, S5 |
| View source / pasted email | SYS-002 | CON-02 | BFF + connector, as the user | "hub access rules applied?" yes (the interaction first); "sensitive?" yes | Yes (mail mock) | a person, after OI-F017-03 | F-017 CON-02 spec | §12.4 S6 |
| View source / pasted event | SYS-021 | CON-03 (`readEventOpenedByUser`, CR-F016-06) | BFF + connector, as the user | same | Yes, changed by the CR | a person | F-017 CON-03 spec + CR | §12.4 S6 |
| View source / document chooser | SYS-004 | CON-05 | BFF + connector, as the user | "sensitive or restricted?" yes | Yes (documents mock) | a person | F-007 connector spec | §12.4 S6 |
| Access-log entries | SYS-006 | CON-08 (F-006) | as F-006 | as F-006 | Yes | a person | F-006 | F-006 sequences |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Timeline block, interaction screens | radar frontend React + TypeScript | general, general-personal, sensitive, opinion (profile holders), public | browser, loopback; hosted F-011 | Yes (local) |
| Interaction and timeline doors | radar backend runtime | as above | loopback; hosted F-011 | Yes (local) |
| CON-08, records mock | SYS-006 | as above | loopback; Dataverse per catalogue | Yes |
| CON-02, CON-03, mocks | SYS-002, SYS-021 | header fields in transit only | loopback; Outlook per catalogue (residency placeholder, REG-002) | To confirm (compliance owner) |
| CON-05, documents mock | SYS-004 | header fields only | loopback; SharePoint per catalogue | Yes |
| Pack, answer key, CI | F-001 pipeline | synthetic | as approved at F-001 | As approved |

## Access design

- **Reads**: F-006 role step `view`; store read as the user with `draftOwner` on interactions; second check per row
  (draft rule, removal, scope, level); masked fields `null`; refused = missing (404, one body); no counts; one
  access-log entry per request for restricted, ring-fenced or opened opinion reads, fail closed (FR-011).
- **People on entries and pages**: links and people read as the user; a hidden link or person is absent, never
  counted (FR-010). Organisation names through `nearestVisible`, by the name on the day.
- **Organisation timeline**: F-014's roll-up as the user; the same hierarchy fallback outside simulated mode (503).
- **Filters**: role and person matched over visible links only; choices from visible entries only (data-model §4).
- **Request ids**: every person id (people grid, person filter) and topic id is read as the user first; hidden and
  missing give one 400 body.
- **Writes**: F-006 `decideAction` per action on facts read as the user (proposed facts for create); change logged
  before the store call; `If-Match`; one `Idempotency-Key` per action, decided before replay; one change set.
- **Rules on top** (domain, data-model §6): FR-021 confirm rules; role side; retired values; source must open now.
  Draft owner-only, removal kinds and owned stakeholders are **in F-006** (CR-F016-02), so no F-016 code tests a role
  name (TS-25 scan).
- **Restore list**: right holders of the kind only, in scope (G2 condition 1).
- **Web**: shows what the backend returned; buttons from `interactionActions`; no scope word.

Surface list and assessment: `ring-fencing-residency.md`.

## Threat model summary

`threat-model.md`: seven elements, twenty-one STRIDE threats, four LINDDUN flows. The main ones: another user's draft
seen on any surface (T-03; CR-F016-02 A, RS-20; TS-07); a hidden person revealed by a count or gap (T-02; TS-08); a
hidden role inferred through a filter (T-04; TS-09); a restore with the wrong right or after a role change (T-07;
TS-25); "View source" opening someone else's mail or acting as an existence oracle (T-14, T-15; TS-21); a hard delete
(T-08; TS-02). Residual risks for the security lead: post-filter timing (OI-F016-10), store-level draft enforcement
(OI-F016-01), sandbox "View source" after OI-F017-03.

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: page ≤ 3 s (95%) | keyset queries with `linkedPersonIn`; ≤ 8 store calls (person), ≤ 14 (organisation) per timeline page; roll-up ≤ 300 people in ≤ 3 chunks | TS-32 |
| NFR-PERF-03: keyword ≤ 5 s (95%) | store-side `textContains` over subject and summary | TS-32 |
| NFR-PERF-10 / IA-11 | calls counted per door; `getInteraction` ≤ 8 store calls (coordinator decision, 7 Dec 2026, under DLG-001) | TS-32 |
| NFR-INT-09: start < 5 min | gateways constructed at start; no new seeding step beyond the pack | TS-02 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records mock / Dataverse | shell, other pages | timeline: M-02 with "Try again"; save: F-013's save messages, input kept, nothing half saved |
| Store times out after a change set was sent | — | F-013's "The hub could not confirm the change." + "Open the interaction again to check." |
| Access log | nothing that needs a logged read or change | F-013's `log_unavailable` words |
| Mail, calendar or documents mock / service | everything else on the interaction page | M-12 "The original can't be opened right now. Try again later." |
| Backend | the shell's own pages | F-013's "The hub is not available right now…" |

## Cost, run and support impact

- **Cost model (D13)**: zero new licence, zero cloud cost, zero new usage charge (with reasons); build effort only.
  Cost owner: product owner.
- **Proposed class**: build — feature development; run — licence reuse and hosting (F-011). Finance confirms.
- **Support and monitoring**: backend logs carry the request id; access log as F-006; payload-free gateway diagnostics
  (F-017).
- **Rollback**: revert the F-016 merge commits (the six CRs with them), then `npm run generate` to rebuild pack 2.7.0
  and its seeds. No data migration, cloud resource or tenant change: `removal` is optional, and CR-F016-01 part A's
  pattern accepts every value the enum did. Interactions created while F-016 was live keep valid type codes.

## Decisions and waivers

| ID | Summary | Owner | Status |
|---|---|---|---|
| ADR-F016-01 | Interaction and timeline doors over F-006 | architect | Proposed |
| ADR-F016-02 | One timeline building block with entry kinds and keyset paging | architect | Proposed |
| ADR-F016-03 | Interaction types as one setting; the interaction keeps a code | architect, product owner | Proposed |
| ADR-F016-04 | Drafts owner-only in F-006 for every surface | architect, security lead | Proposed |
| ADR-F016-05 | Archive and soft delete as one removed state; the kind records the acting role; restore by the same right | architect, product owner | Proposed |
| ADR-F016-06 | View source through the connectors as the user; header only | architect, privacy and compliance owner | Proposed |
| DEC-F016-01 | Approve CR-F016-01 (F-005 record store, parts A to F) | architect (F-005 owner, WVR-001) | **Open**, G3 |
| DEC-F016-02 | Approve CR-F016-02 (F-006: drafts, removal rights, owned stakeholders, associate, types setting, registries) | product owner as F-006 owner, security lead | **Open**, G3 |
| DEC-F016-03 | Approve CR-F016-03 (F-014: timeline column, `topic` list, regenerated answer key, roll-up module) | product owner (F-014 owner) | **Open**, G3 |
| DEC-F016-04 | Approve CR-F016-04 (F-010 interactions item; F-013 fields and quick create) | product owner; architect | **Open**, G3 |
| DEC-F016-05 | Approve CR-F016-05 (32,000-character body for the two form writes) | architect, security lead consulted | **Open**, G3 |
| DEC-F016-06 | Pack 2.8.0 (additive minor), every seed re-derived | synthetic-data owner (product owner role) | **Open**, G3 |
| DEC-F016-07 | Engager "own and shared" read as own only (most restrictive; OI-F016-11) | product owner | **Open**, G3 (applied as assumed default) |
| DEC-F016-08 | Limits (**Proposal**): ≤ 40 links and ≤ 10 topics per interaction; ≤ 40 types; filter-choice scan ≤ 1,000 entries; ≤ 3 store pages per post-filtered call | product owner | **Open**, G3 (applied as assumed default) |
| DEC-F016-09 | Approve CR-F016-06 (calendar read of one event the user opened, no capture opt-in). Until then event sources answer `source_unavailable` | privacy and compliance owner; security lead consulted | **Open**, before G5 |
| DEC-F016-10 | Source outcome rule: non-owner + `not_found` → "not yours" whatever the truth; document `not_found` → one combined message (R-12) | product owner, security lead | **Open**, G3 (applied as assumed default) |
| DEC-F016-11 | Message wording UI-07 (**Proposal**) | product owner | **Open**, G3 |
| DEC-F016-12 | `/interactions` shows only the restore-list links the user's rights allow (no interaction list in the spec) | product owner | **Open**, G3 (applied as assumed default) |
| OI-F016-01 to OI-F016-11 | See `checklists/open-items.md` (store-level drafts, Dataverse query forms, A-05 verbatim comparison, **Q6 confirmation due at G3**, glossary, E09, spec wording at next edit, Graph register uses, REG rows, timing residual, Engager "shared") | as listed | as listed |
| WVR-001 | Single approver (existing) | — | In force to 2027-03-31 |
| WVR-002 | Build-time writer for pack text (existing) | — | Applies to `interaction-plan.json` text (OI-F016-06) |

**Assumptions** (most restrictive where a source is silent):
- ASSUMPTION: the Relationship Owner's owned stakeholder counts the linked person and that person's own organisation
  record, not its ancestors (R-09).
- ASSUMPTION: a calendar-event source answers `source_unavailable` until DEC-F016-09.
- ASSUMPTION: an organisation timeline above 300 visible people is incomplete and says so (M-04); complete roll-up is
  F-036 (as F-014).

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Interaction contract and doors | FR-001 to FR-035 | generic doors: no person filter, hidden people reach the browser (R-01) |
| Entry-kind registry and merge | FR-003, FR-004; Story 8 | per-kind doors: inexact paging, repeated access steps (ADR-F016-02) |
| Keyset and list options (CR-F016-01 C) | FR-004, FR-008, FR-012 | fetch all then filter: breaks IA-13 and NFR-001 |
| Draft rule in F-006 (CR-F016-02 A) + RS-20 | FR-020 | doors-only check: other surfaces leak (P7) |
| `removal` field + `restoreRecord` (CR-F016-01 B) | FR-035 | two new `state` values: changes every table's `statecode` |
| Removal grants (CR-F016-02 B) | FR-035 | role-name checks in F-016: a second rights table (P3) |
| Owned-stakeholder grant (CR-F016-02 C) | FR-014 (Q6) | — (no existing grant covers it) |
| `interaction.types` setting (ADR-F016-03) | FR-026 | category rows: changes every stored type value |
| `listRelated`, `disassociate` (CR-F016-01 D) | FR-027 | none: topics cannot be shown or removed otherwise |
| Change set to 60 writes (CR-F016-01 F) | FR-017 | separate writes: an interaction without its people after a failure |
| Body limit per route (CR-F016-05) | FR-013, FR-016 | split saves: not all or nothing |
| Calendar read opened by the user (CR-F016-06) | FR-023, FR-024 | opt-in for every read: event sources fail for most users |
| Restore list door | FR-035 (Proposal) | none: a removed item cannot be found otherwise |
| Timeline column in F-014 pages (CR-F016-03 A) | FR-005 | rebuild F-014 pages on `RecordPage`: a larger change |
| `interaction-items.ts`, answer key | FR-030 to FR-034 | hand fixtures: forbidden by the brief |
| `test:perf:interactions` script | NFR-001 | run by hand: not repeatable |

## Requirement-to-design map

| ID | Plan section / component | Verification |
|---|---|---|
| FR-001 | `timeline-merge.ts`; `Timeline.tsx` groups, empty state | TS-04, TS-19 |
| FR-002 | `TimelineEntry.tsx`; `entry-people.ts`; `TimelineEntry` schema | TS-04, TS-19, TS-33 |
| FR-003 | `entry-kinds.ts`; `entry-kind-display.ts` | TS-19 |
| FR-004 | keyset cursor (R-02); CR-F016-01 C | TS-04, TS-28 |
| FR-005 | slot registration; CR-F016-03 A | TS-05 |
| FR-006 | `Timeline.tsx` states; Unavailable response | TS-28 |
| FR-007 | `interaction-entry-kind.ts`; draft rule | TS-04, TS-07 |
| FR-008 | roll-up (CR-F016-03 D); chunked `linkedPersonIn` | TS-06 |
| FR-009 | group rule (data-model §3) | TS-20 |
| FR-010 | `entry-people.ts`; name on the day | TS-04, TS-08 |
| FR-011 | F-006 read sequence; access log; surfaces registry; probe; canary sweep | TS-03, TS-08 |
| FR-012 | `TimelineFilters`; `filter-choices.ts`; post-filters | TS-09 |
| FR-013 | `createInteraction`; `interaction-writes.ts`; CR-F016-05 | TS-10 |
| FR-014 | F-006 decisions; CR-F016-02 B, C; `refuseHardDelete` | TS-11, TS-14, TS-02 |
| FR-015 | link rules (data-model §1.2) | TS-12 |
| FR-016 | `hiddenFields`; entry without opinion; UI-02 reminder | TS-15, TS-10 |
| FR-017 | `once()`, `If-Match`, change set; change log | TS-13, TS-37 |
| FR-018 | `InteractionRecordPage.tsx`; `getInteraction` | TS-18 |
| FR-019 | `updateInteraction` on confirmed; `confirm-rules.ts` | TS-17, TS-37 |
| FR-020 | CR-F016-02 A; CR-F016-01 E | TS-07 |
| FR-021 | `confirm-rules.ts`; `confirmInteraction` | TS-16 |
| FR-022 | `status` carried; drafts left out (FR-020) | TS-07 |
| FR-023 | `source-view.ts`; `getInteractionSource`; CR-F016-06 | TS-21 |
| FR-024 | `listSourceDocuments`; `SourceChooser.tsx`; source check on save | TS-22 |
| FR-025 | `followUpPlaces`; `timeline-place.ts`; quick create (CR-F016-04 C) | TS-18 |
| FR-026 | `interaction.types` (ADR-F016-03; CR-F016-01 A; CR-F016-02 E) | TS-23 |
| FR-027 | topics relationship (CR-F016-01 D); `topic` list (CR-F016-03 B) | TS-23, TS-26 |
| FR-028 | `interaction-messages.ts` (UI-07); date format | TS-27, TS-28 |
| FR-029 | served contract, inventory, probe, contract and fault tests | TS-01, TS-02, TS-03, TS-28, TS-34 |
| FR-030 | `interaction-items.ts` (links from the plan); F-014 key regenerated | TS-29, TS-31 |
| FR-031 | `interaction-items.ts`, `interaction-plan.json` | TS-29 |
| FR-032 | `interaction-answer-key.ts`; schema | TS-30 |
| FR-033 | seeds, pack version, determinism, reconciliation | TS-29 |
| FR-034 | screening, safety, writing audit | TS-29 |
| FR-035 | `removal.ts`; CR-F016-01 B; CR-F016-02 B; restore list | TS-24, TS-25, TS-37 |
| NFR-001 | performance config; budgets | TS-32 |
| NFR-002 | every screen and the block | TS-33, TS-27 |
| NFR-003 | offline config | TS-35 |
| SC-001 | TS-04, TS-06, TS-08 | |
| SC-002 | TS-07 | |
| SC-003 | TS-16 | |
| SC-004 | TS-09 | |
| SC-005 | TS-10 to TS-13, TS-17 | |
| SC-006 | TS-15 | |
| SC-007 | TS-21, TS-22 | |
| SC-008 | TS-19 | |
| SC-009 | TS-23 | |
| SC-010 | TS-32 | |
| SC-011 | TS-29 to TS-31 | |
| SC-012 | TS-02, TS-28, TS-34 | |
| SC-013 | TS-24, TS-25 | |

## Agent context update

The Spec Kit step that updates an agent context file is **skipped**: `AGENTS.md` and `CLAUDE.md` are human-owned.

## Complexity Tracking

No constitution exception. No waiver requested.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/016-interaction-history/spec.md` | G2-approved, unchanged | `5e899892bce6` |
| `governance/approvals/016-interaction-history/G2.yaml` | 2026-12-06 | `c265f1491c9b` |
| `specs/016-interaction-history/reviews/spec-review.md` | Pass 2 | `f4e7a4b1d74e` |
| `specs/016-interaction-history/review/spec-feedback-1.md` | Feedback 1 | `9691467c35c7` |
| `specs/016-interaction-history/clarifications-pending.md` | Q1 to Q6 | `5b691dd5f0d1` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/technology-radar.yaml` | as on this branch | `9f509be5d13a` |
| `governance/standards/graph-permission-register.yaml` | as on this branch | `d3ee08d550c9` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `specs/014-stakeholder-register-and-organisation/plan.md` | merged F-014 | `cfc6ea22e2c1` |
| `specs/014-stakeholder-register-and-organisation/data-model.md` | merged F-014 | `653e07ee11c2` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | merged F-014 | `122511091703` |
| `specs/013-record-screens-framework/plan.md` | merged F-013 | `9b1632e95216` |
| `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` | merged F-013 | `5d03cbf76fe9` |
| `specs/013-record-screens-framework/contracts/record-door-conventions.md` | merged F-013 | `40440ee1ef3a` |
| `specs/013-record-screens-framework/reviews/spec-review.md` | F-013 spec review | `3725f96d67cf` |
| `governance/packs/013-record-screens-framework/G2-pack.md` | F-013 G2 pack | `f53151a85176` |
| `docs/architecture/architecture.md` | before this change | `74297e6fb559` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/plan-template-governance.md` | governed-sdd 2.7.0 | `623b16a9509b` |

Code read in this session (merged, **Observed**; paths and lines cited in `research.md`): `connectors/record-store/port.ts`,
`mapping.ts`, `record-store-connector.ts`; `mocks/record-store/record-rules.ts`, `SPEC.md`;
`packages/canonical-model/schemas/interaction.schema.json`, `setting.schema.json`, `types.ts`;
`packages/access-model/vocabulary.ts`, `decide-action.ts`, `role-rights.ts`; `services/bff/src/server.ts`,
`api/register-*.ts`, `register/linked-records.ts`, `register/visible-organisation.ts`, `outlook/*-gateway.ts`,
`documents/documents-gateway.ts`; `connectors/outlook-mail/port.ts`; `apps/web/src/features/register/PersonRecordPage.tsx`;
`apps/web/src/shared/records/record-page-slots.ts`; `packages/navigation-catalogue/navigation-catalogue.ts`;
`tests/security/ring-fencing-surfaces.ts`.
