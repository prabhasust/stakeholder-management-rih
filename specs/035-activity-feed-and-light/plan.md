# Implementation Plan: Activity feed and light social features

**Branch**: `sdd/F-035` | **Date**: 2026-12-10 | **Spec**: [spec.md](./spec.md) (unchanged at this stage; G2-approved
text `eb18ffd30520`)

**Input**: Feature specification `specs/035-activity-feed-and-light/spec.md`; G2 approval record
(`governance/approvals/035-activity-feed-and-light/G2.yaml`, 10 Dec 2026, coordinator under DLG-001, no conditions) and
its five "carried to the plan" notes, all applied below ("G2 notes applied"). Brief: "Depends on: F-016. Technical
approach: follow the constitution tech stack."

**Plan documents updated**: none outside this folder except `docs/architecture/architecture.md` (new §21, proposed).
`spec.md` is not changed (`checklists/spec-changes.md`). The Spec Kit setup script was not run (running it needs an
approval this session does not have); this plan was written directly from the template, with nothing lost.

## Summary

**Source**: F-035 FR-001 to FR-032, NFR-001 to NFR-003, SC-001 to SC-010; G2 approval 10 Dec 2026.

1. **Activity doors** (ADR-F035-01): one contract, `activity-bff.openapi.yaml`, **10 operations (5 read, 5 write)** in
   the backend-for-frontend, over F-006's read and change sequences, following F-013's record-door conventions. Every
   item is worked out per request over records read **as the user**; nothing is kept.
2. **Where changes come from** (ADR-F035-02): a new append-only table **`activity`**, one row per FR-003 change, written
   as the user **in the same change set** as the change by the F-014, F-016, F-018 and F-021 doors (CR-F035-03).
   Commitment changes are read from F-021's existing `commitment-history`; "became overdue" is worked out and is a system
   entry. **Observed**: the store history a user may read has no field names, and seeded rows have none (research R-01).
3. **Follows, mentions, noted marks** (ADR-F035-03): three new tables, **party-only** (F-006's owner-only rule widened to
   `x-party-columns`), with UUID v5 ids so a retry or a second tab gives one row. Mentions carry no text and reach only
   colleagues who may open the record; marks are seen by their noter and the item's author only (Q5).
4. **Screens**: the feed (`/feed`, "Activity feed" under My work), the Following list, a record's activity (the
   "Activity" tab and the reserved `/feed/for/…` quick link), Follow and Mention a colleague in the record header, the
   Noted toggle and "Noted by". New shared feed parts in `apps/web/src/shared/feed/`.
5. **Nothing leaves the hub**: no Teams or mail (F-032), no share or export; the privacy notice gains one paragraph.
6. **Pack 2.18.0**: every FR-029 case by script, the activity answer key first (FR-029 to FR-032).

Six change requests on merged features: CR-F035-01 (F-005), -02 (F-006), -03 (F-014, F-016, F-018, F-021 writers), -04
(F-013, F-014, F-021 pages), -05 (F-010), -06 (design reference).

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`, **Observed**) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8`; MSAL as F-004; no router or UI package (F-013 ADR-F013-03) |
| Backend | `node:https` server in `services/bff` (F-004); existing `jose` `6.2.19`, `ajv` `8.17.1`, `ajv-formats` `3.0.1` |
| Primary dependencies | **None new.** Reused: CON-08 (`createRecord` with `callerId`, `readRecord`, `listRecords` with `whereIn`/`orderBy`/`after`, `updateRecord`, `applyChangeSet`); F-006 `access-reads.ts`, `access-changes.ts`, `access-logging-steps.ts` (`withChangeLogged`, `refuseLogged`), `decideAction`, `createIdempotentReplies`, `Problem`; F-014 `currentAssignments`, `accessOfNamedUser`, `mayOpen`, `hubUserNamesOf`, `HubUserRef`; F-009 `groupsOfNamedUser`; F-021 `commitment-history`, `due-state.ts`; F-013 conventions, `Cursor`, `PageSize`, `registerRecordPageSlots`, `problemMessage`, `startSystem`; F-010 `registerFeaturePage`; F-050 tokens, `Avatar`, `SensitivityBadge`, `TrustStrip`, `buildTrustFacts`, `FilterPills`, `formatRelative`; F-016 system-entry look; `uuidVersion5` (`assistant/document-log-id.ts:15`); F-043 `DoorRegistry` |
| Dev tooling (existing pins) | Vitest `4.0.15`, `@playwright/test` `1.65.1`, `@axe-core/playwright` `4.14.1`, openapi-typescript `7.13.0`, tsx `4.20.6` |
| Storage | Four new Dataverse tables (`srih_activities`, `srih_follows`, `srih_mentions`, `srih_notedmarks`) via CR-F035-01; nothing kept by the backend beyond F-006's kept replies and F-013's cursor key |
| Testing | Vitest unit, contract, system, security, integration; Playwright e2e, accessibility, performance |
| Target platform | Developer workstation and CI runner, loopback only, no tenant, no internet. Hosting is F-011 |
| Project type | Web screens + backend doors + access-model rule + four tables and mock rules + writers in four features + generator extension |
| Performance goals | feed, "Activity" tab and Following ≤ 3 s at the 95th percentile (NFR-PERF-02; NFR-001), quick checks here (WVR-PERF-01); a mention in the colleague's feed within 5 minutes (NFR-PERF-08) |
| Constraints | Simulated only; live refused; no secret in code; no direct call; WCAG 2.1 AA; no colour, size or spacing literal; no opinion field named or shown; nothing sent outside the hub |
| Scale and scope | 10 doors; 3 screens (feed, Following, record activity) + header actions + picker + toggle; Local pack 2.18.0, 44 seeded users |

No `NEEDS CLARIFICATION` remains (`research.md` R-01 to R-20).

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites) | `npm test` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run` with the reason if gitleaks is absent); this feature's security tests `npm test -- tests/security/activity-` |
| Contract check (first task) | `npm test -- tests/contract/activity-bff-contract.test.ts` |
| Regenerate, validate, reconcile pack | `npm run generate`, `npm run validate`, `npm run reconcile` |
| Start everything | `npm run start:local` |
| Door inventory | `npm test -- tests/system/door-inventory.test.ts tests/system/activity-door-inventory.test.ts` |
| Access probe | `npm test -- tests/system/access-probe-activity.test.ts`; `npm run probe` |
| Browser suites | `npm run test:e2e` (per WVR-E2E-01: the feature's own specs each round, the full run once in the G5 round) |
| Performance | `npm run test:perf:activity` (**new script**: `playwright test --config tests/performance/playwright.activity.config.ts`) |
| Web API types | `npm run generate:api-types` extended with `openapi-typescript specs/035-activity-feed-and-light/contracts/activity-bff.openapi.yaml -o apps/web/src/features/activity/activity-types.ts` |

## Constitution Check — by principle

Every principle (constitution **1.6.0**), its control in `governance/gates/gate-catalogue.yaml` 2.7.0, and the evidence.
"Open" means a named decision closes it; it is not marked as passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan) | Every FR, NFR and SC maps to a component and a test | "Requirement-to-design map"; `test-strategy.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | Small modules named for their job (`activity-writes.ts`, `feed-window.ts`, `feed-sources.ts`, `feed-merge.ts`, `item-access.ts`, `noted-views.ts`, `mention-send.ts`, `colleagues.ts`, `feed-words.ts`); glossary terms from the spec's Terms; a "How to read this change" note per PR | "Project structure" |
| P3 Simplest solution; one definition | none in catalogue (E06) | Pass (plan) | **Reused**: F-006 decisions, logging steps, kept replies, `Problem` (no type or property added); the owner-only rule **widened, not copied** (CR-F035-02 A); F-014 `accessOfNamedUser`/`mayOpen` (the one "may this colleague open it"), `currentAssignments` (the one "owner"); F-021 `commitment-history` and `due-state.ts` (the one "overdue"); F-013 conventions, cursor, page size, messages; F-050 `buildTrustFacts`, `TrustStrip`, `SensitivityBadge`; F-016's system-entry look; `uuidVersion5`; the reserved `feed` key, Follow icon and word; mock rule ids continue at RS-25 (highest in use RS-24, **Observed**). **First definitions**: `ChangeKind`, `ItemKind` (data-model §2, §3), `x-party-columns`, `activityWriteOf`, `FIELD_WORDS`/`feed-words.ts`, `registerRecordHeaderAction`, the shared feed parts, RS-25, RS-26. **Changes to others' artifacts by CR only**: CR-F035-01 to -06 | "Cross-feature dependencies"; "Simplicity check" |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | Web → backend only; backend → CON-08 only; no direct call; CON-02 and CON-04 not used | "Integration decisions"; architecture §21 |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (first task) | `activity-bff.openapi.yaml`, `activity-answer-key.schema.json`, `activity-screens-ui.md` and the CR texts written before code. The JSON schema parses (`jq empty`, **Observed**). The OpenAPI file is **not machine-parsed**: running a parser needed an approval this session did not have. Counted by text search (**Observed**): 10 operations, 5 read doors each with an access-probe id, 20 of 20 object schemas closed. **TS-01 is the first task** | `contracts/*`; TS-01 |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass (plan); writer choice **Open** (DEC-F035-05) | Every read and write as the signed-in user, activity entries included. **No new service-identity use.** Not-sent mention outcomes go through F-006's existing access-log append. The audit call context only in CON-08 contract tests (TS-15). No secret in browser code | `connector-impact.md` |
| P7 One access rule on every surface | GTE-RF-01 | Pass (early warning only); D14 confirmation **Open** (OI-F035-06) | F-006 decision on every door; a repeat decided again before a kept reply; every record an item names read as the user; party-only rows in F-006 and the mock; no counts; one 404 body; unreadable level → most restrictive | `ring-fencing-residency.md`; TS-03, TS-04, TS-08, TS-13 |
| P8 Privacy and accountable AI | GTE-PRV-01 | **Open** for the compliance owner (OI-F035-01; G2 note 1); restrictive interim stands. AI: none runs; nothing unconfirmed shown | D12 drafted; no score, rank or count of a person; opinion never shown | `privacy-assessment.md` |
| P9 Data stays in Australia | GTE-RES-01 | Pass (local only) | Loopback; Dataverse per catalogue; hosting F-011 | "Processing location" |
| P10 Test first, synthetic, served when started, answer key | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (plan) | Failing test first per TS row; pack by script; every door reached through `startSystem` (TS-02); every read door probed (TS-03); every seeded-record test takes expected values from the activity answer key, counts the cases it ran and fails on 0 | `test-strategy.md` |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | Pass (plan) | Five fault modes per door; entry and change all or nothing; a large interaction's entries go in separate sets of 2 to 60 written first, shown only when its own set is written last (R-03, OI-F035-11 decided); nothing shown as saved that was not; plain messages | "Performance and reliability"; TS-14, TS-20 |
| P12 Performance within budget | GTE-PERF-01 | Pass for what F-035 measures; the 95% measure **waived to the end-to-end pass** (WVR-PERF-01), not passed | quick loads, planted delay, store-call budgets; 200 users to F-036 | `nfr-verification-plan.md`; TS-27 |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | WCAG 2.1 AA; keyboard picker, toggles, filters; icon and word on badge, system entry, noted state | TS-22, TS-23 |
| P14 Cost is a design input | GTE-COST-01 | Pass | Zero new licence and cloud cost, with the reason; owner named | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | No new package or service | Technical Context |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | No client value in code; the notice words are a profile setting; limits are named constants (DEC-F035-06) | R-17 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` §21: context, containers, trust boundaries, flows, seven text sequences with failure paths | architecture §21 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | No new backend; CON-08 and the records mock changed together (CR-F035-01); live refused | `connector-impact.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | No sender; mentions stay in the hub; IT-127 run (TS-16) | TS-16, TS-25 |
| P20 Records in approved homes | GTE-ARCH-02 | Pass (plan); the fourth table **Open** (DEC-F035-05) | All four tables in Dataverse (G2 note 3); the backend keeps no business record; feed items are worked out, not copied | `data-model.md` |
| P21 A screen is built when it is seen | none in catalogue (review-only) | Pass (plan); the new patterns **Open** until the owner accepts CR-F035-06 (OI-F035-03) | screens, viewports (1440 × 900, 390 × 844), themes and states listed (`activity-screens-ui.md` UI-05; `test-strategy.md` picture list); pictures compared with `design/design-system.md` before G5 | TS-26 |

Additional controls: **GTE-SEC-03** (`threat-model.md`), **GTE-AGT-01** (approved tools only; no web access),
**GTE-AGT-02** (no human-owned file edited; agent-context update skipped as `AGENTS.md` requires).

**Post-design re-check**: no constitution breach. One waiver applies, WVR-PERF-01 (P12, speed measure). Open and not
marked passed: P5 (first task), P6's writer and P20's fourth table (DEC-F035-05), P7's D14 confirmation, P8 (OI-F035-01),
P21's new patterns, and the DEC rows still "Open" below.

## G2 notes applied

| G2 note | Where |
|---|---|
| 1. Privacy: treat "records behaviour about a person" as Yes; draft D12; restrictive interim | `privacy-assessment.md`; P8 Open; OI-F035-01; `notedBy` only to the author, only colleagues who may still open the record; no counts across records |
| 2. The 30-day window in Canberra calendar days; T stated in tests | R-07; data-model §4; `windowStart` in the contract; TS-05, TS-18; injected clock |
| 3. Follows, mentions, marks in SYS-006 (confirmed) | ADR-F035-03; CR-F035-01. The `activity` table is a fourth: DEC-F035-05 |
| 4. "May still open the record" for "Noted by"; a pack case | data-model §3; TS-12; pack case `FEED-7-4` (noter who lost access); spec text at next edit (OI-F035-08) |
| 5. FR-004 repeat; the leaver case; the measured user | leaver `CHG-SIM-007` (R-18); measured user `FEED-9-1` (TS-27, WVR-PERF-01); FR-004 repeat at next spec edit (OI-F035-08) |

### Cross-cutting acceptance (every F-035 screen)

- Story 1 sc. 9 (theme, screenshots): TS-26. Sc. 10 (accessibility at each FS 9.7 width): TS-23. Sc. 11 (speed): TS-27.
- Story 6 sc. 8 (change history): TS-15. Sc. 10 (notice): TS-31.

## Cross-feature dependencies

The brief says "Depends on: F-016". F-016 is merged and on the base of `sdd/F-035` (**Observed**: its code and `specs/`
folder are on this branch). F-035 also consumes earlier merged features.

| Feature | Consumed | Gap, and how it is handled |
|---|---|---|
| **F-016** (dependency) | interaction `status` draft/confirmed and `removal` (data-model §1.1); drafts owner-only (ADR-F016-04); links person ↔ interaction; the system-entry look (`TimelineEntry.tsx:45, 60, 77`); the timeline merge and keyset pattern (`timeline-merge.ts`, as a model); `confirmedInteractionWrites` (`interactions/confirmed-write.ts:79`) | the timeline shows dated records, not changes, and covers persons and organisations only (`entry-kinds.ts:14`), so the feed is its own door set, not a timeline kind (R-08). No hook when an interaction is confirmed: **CR-F035-03 part C** |
| F-005 | CON-08, records mock, canonical schemas, `child-of`, `applyChangeSet`, `callerId`, fault switch | no table for changes, follows, mentions or marks: **CR-F035-01** (RS-25, RS-26) |
| F-006 | `decideAction`, owner-only rule, rights, logging steps, kept replies, surfaces registry, probe | owner-only covers one column; four tables have no class: **CR-F035-02** |
| F-009 | `groupsOfNamedUser` (leaver = no access), movers re-decided per request | none |
| F-010 | shell, `registerFeaturePage`, privacy notice setting | no `feed` navigation item; notice paragraph: **CR-F035-05** |
| F-013 | conventions, `Cursor`, `PageSize`, `RecordPage` slots, `problemMessage`, `startSystem`, served contracts, door inventory; the read-only generic doors | no header-action registry; `activity` tab order: **CR-F035-04 A** |
| F-014 | person and organisation pages, register write and owner doors, `currentAssignments`, `accessOfNamedUser`, `mayOpen`, `hubUserNamesOf`, `HubUserRef`, internal people | pages ignore `slots.tabs` and hard-code actions: **CR-F035-04 B**; doors write no entry: **CR-F035-03 A, B** |
| F-018 | capture confirmation through `confirmedInteractionWrites` | entry written through the shared writer (CR-F035-03 C); capture items never a source |
| F-021 | `commitment-history`, `due-state.ts`, commitment page, `removeCommitment` | no tabs or header actions on the page: **CR-F035-04 C**; archive writes no entry: **CR-F035-03 D** |
| F-022 (not merged) | — | issue writes and the issue page do not exist: handed over (OI-F035-07); issues followed from feed items until then (A-03) |
| F-043 | `DoorRegistry` | five read door ids at its extension point (CR-F035-02 E) |
| F-048, F-014, F-016, F-021, F-025 | generator, cast, `*-items.ts` pattern, screening, writing audit, answer-key pattern | `activity-items.ts`, `activity-answer-key.ts` (pack 2.18.0) |
| F-050, F-051, F-052 | tokens, components, theme v3, `TrustStrip`, reserved Follow icon, word and quick link | no feed patterns in the design reference: **CR-F035-06** |

**Handed to other features**: F-022 (call `activityWriteOf` from issue doors; the issue page shows the tab and Follow
through CR-F035-04's registries); F-031 (the weekly digest may read the same sources and words); F-032 (deliver mention
notices by Teams or mail under FR-010, FR-011, FR-016, building text with `feed-words.ts`); F-036 (load at 200 users;
year-3 volumes; the end-to-end speed pass; NFR-PRV-01).

**New shared modules named for later features**: `services/bff/src/activity/activity-writes.ts` (`activityWriteOf`, the
one writer of activity entries), `apps/web/src/shared/feed/` (`FeedCard`, `NotedToggle`, `RelativeTime`,
`ColleaguePicker`, `feed-words.ts`), `apps/web/src/shared/records/record-header-actions.ts`
(`registerRecordHeaderAction`), and the F-006 `x-party-columns` rule.

## Project Structure

### Documentation (this feature)

```text
specs/035-activity-feed-and-light/
├── spec.md                       # unchanged (checklists/spec-changes.md)
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── activity-bff.openapi.yaml
│   ├── activity-screens-ui.md
│   └── activity-answer-key.schema.json
├── architecture/
│   ├── ADR-F035-01 … ADR-F035-03
│   └── CR-F035-01 … CR-F035-06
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
├── server.ts                              # activity routes beside the relationship routes (apiRouteOf, BODY_ROUTES, QUERY_ROUTES)
├── api/activity-doors.ts                  # 5 read handlers; BUILT_ACTIVITY_DOORS
├── api/activity-write-doors.ts            # 5 write handlers (kept replies, withChangeLogged)
└── activity/
    ├── activity-writes.ts                 # activityWriteOf(change) — shared writer (CR-F035-03)
    ├── feed-window.ts                     # Canberra window start (R-07)
    ├── record-set.ts                      # followed and owned records, read as the user, caps (R-09)
    ├── feed-sources.ts                    # the five sources, keyset reads (data-model §4)
    ├── feed-merge.ts                      # sort key, merge, de-duplicate, cursor (R-08)
    ├── item-access.ts                     # record + related read as the user; higher level; removal (FR-008, FR-011)
    ├── feed-items.ts                      # FeedItem views; field names filtered (R-12)
    ├── noted-views.ts                     # myMark, notedBy, mention recipients (FR-020)
    ├── mention-send.ts                    # colleague checks, sent / notSent, rows, log (FR-015 to FR-018)
    ├── colleagues.ts                      # picker search (R-11)
    └── activity-ids.ts                    # UUID v5 ids (R-05)

packages/canonical-model/schemas/ activity, follow, mention, noted-mark (.schema.json); types.ts; table-rules.ts   # CR-F035-01 A
packages/access-model/ visibility.ts, decide-action.ts, kind-classes.ts, role-rights.ts                          # CR-F035-02
services/bff/src/access/record-facts.ts                                                                         # CR-F035-02 A
mocks/record-store/ table-privileges.ts, role-rights-copy.ts, record-rules.ts, SPEC.md, description.ts            # CR-F035-01 C
services/bff/src/api/register-write-doors.ts, register-owner-doors.ts, commitment-write-doors.ts;
  services/bff/src/interactions/confirmed-write.ts                                                              # CR-F035-03
apps/web/src/shared/records/record-header-actions.ts, record-page-slots.ts;
  features/register/PersonRecordPage.tsx, OrganisationRecordPage.tsx; features/commitments/CommitmentRecordPage.tsx  # CR-F035-04
packages/navigation-catalogue/navigation-catalogue.ts; environment profiles                                     # CR-F035-05
design/design-system.md; packages/design-tokens/component-tokens.ts                                             # CR-F035-06

apps/web/src/shared/feed/ FeedCard.tsx  NotedToggle.tsx  RelativeTime.tsx  ColleaguePicker.tsx  feed-words.ts
apps/web/src/features/activity/
├── activity-client.ts  activity-types.ts  activity-messages.ts  activity-registrations.tsx
├── FeedPage.tsx  FollowingPage.tsx  RecordActivityPage.tsx  RecordActivityTab.tsx
└── FollowAction.tsx  MentionAction.tsx  NotedBy.tsx

data/synthetic/
├── activity-layout.ts  activity-items.ts  activity-answer-key.ts
├── config/activity-plan.json          # case plan (WVR-002 text, screened)
└── answer-key/activity-answer-key.json

scripts/local-system/served-contracts.ts       # activity contract served
mocks/ring-fence-probe/door-registry.ts        # five read door ids
tests/ contract/activity-bff-contract.test.ts  contract/record-store-f035.test.ts
       system/activity-*.test.ts  system/access-probe-activity.test.ts  security/activity-*.test.ts
       unit/activity-*.test.ts  unit/feed-*.test.ts  integration/activity-pack.test.ts
       e2e/activity-*.spec.ts  performance/playwright.activity.config.ts, activity-pages.perf.ts
```

**Structure decision**: BE-03 layering: `api/` (HTTP, input limits) → `activity/` (domain, no vendor import) → F-006
access → CON-08. The web feature folder registers `/feed` with `registerFeaturePage("feed", …)`, the "Activity" tab
with `registerRecordPageSlots(table, {tabs})` and the header actions with `registerRecordHeaderAction`.

## Architecture views

`docs/architecture/architecture.md` §21 (proposed in this plan): context and container deltas, trust boundaries, data
flows and seven text sequences, each with its failure path (S1 open the feed, S2 a record's activity, S3 follow and stop,
S4 send a mention, S5 mark noted and "Noted by", S6 a change writes its entry, S7 the colleague picker).

## Integration decisions

| Touchpoint | Target | Connector | Pattern | Matrix row (IA-01) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Feed, record activity, Following, social state, colleagues | SYS-006 | CON-08 | BFF + connector, as the user | "hub access rules applied to the result?" yes; "joins or reshapes?" yes; "ring-fenced?" yes | Yes (records mock), changed by CR-F035-01 | UST tenant, a person | `activity-bff.openapi.yaml`; F-005 store contract | §21.4 S1, S2, S7 |
| Follow, stop, mention, mark, unmark | SYS-006 | CON-08 (`createRecord` with `callerId`, `updateRecord`, `applyChangeSet`) | BFF + connector, as the user | same | Yes, changed by CR-F035-01 | a person (OI-F035-02) | same | §21.4 S3, S4, S5 |
| Activity entries written with each change | SYS-006 | CON-08 `applyChangeSet` | BFF + connector, as the user (inside the owning door) | same | Yes | a person | F-005 store contract | §21.4 S6 |
| Not-sent mention outcomes | SYS-006 | CON-08 (F-006 access-log append) | as F-006 | as F-006 | Yes | a person | F-006 | §21.4 S4 |
| Mention delivery by Teams or mail | SYS-003, SYS-002 | CON-04, CON-02 | **not used by F-035** (F-032) | — | — | — | — | — |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Activity screens and shared feed parts | radar frontend React + TypeScript | general, general-personal | browser, loopback; hosted F-011 | Yes (local) |
| Activity doors and writers | radar backend runtime | general, general-personal | loopback; hosted F-011 | Yes (local) |
| CON-08, records mock, four new tables | SYS-006 | general, general-personal | loopback; Dataverse per catalogue | Yes |
| Pack, answer key, CI | F-001 pipeline | synthetic | as approved at F-001 | As approved |

## Access design

- **Reads**: F-006 role step `view`; every table read as the user; a second check per row; the record set and every
  record an item names read as the user, items without them dropped; party-only rows returned only to their parties;
  no counts; one 404 body; F-006's access-log entry where its read sequence requires one (restricted or ring-fenced
  records), failing closed (`log_unavailable`).
- **Opinion and sensitive fields** (FR-010): never read for the feed; entries hold field names only, opinion names
  dropped at write and at read; sensitive names shown as words, never their text.
- **Writes**: F-006 `decideAction` (`create` or `edit` on the four tables, `party-is-caller` / `actor-is-caller`) on
  facts with the parties from the token; the record read as the user first (hidden → 404, nothing saved); change logged
  before the store call (`withChangeLogged`); `Idempotency-Key` decided again before any kept reply (P7); UUID v5 ids.
- **Mentions**: each colleague checked with `accessOfNamedUser` + `mayOpen`; not-sent outcomes logged with
  `refuseLogged`; nothing sent outside the hub.
- **Web**: shows what the backend returned; "Follow" from `follow.offered`, "Noted" from `mayNote`, "Mention a
  colleague" from `mayMention`; the word "scope" never appears.

Surface list and D14: `ring-fencing-residency.md`.

## Screens and the design foundation

Detail: `contracts/activity-screens-ui.md`.

- Every F-035 screen composes the shared parts of `design/design-system.md` (version 3) in theme version 3: §4 page header
  with pill filters for the feed; §8 components; §12.1 record page tabs for the "Activity" tab; §13 rules everywhere.
- The feed card, system entry, noted toggle and colleague picker are new patterns: CR-F035-06 adds them to
  `design/design-system.md` first, for the owner before the tasks are approved (OI-F035-03).
- A browser review at 1440 × 900 and 390 × 844 of every screen and state of UI-05 comes before G5 (P21; TS-26).

## Pack cases (FR-029; `activity-plan.json`; research R-18)

| FR-029 item | Cases (`FEED-<item>-<n>`) | Reused rows |
|---|---|---|
| 1 Changes | every `ChangeKind` on each record kind, both scopes, three levels; `FEED-1-30D` (30 days before T, listed), `FEED-1-31D` (31 days, not); a system entry; two authors on one record; the equal-time pair | persons, organisations, issues, commitments of pack 2.17.0; `commitment-history` rows added for owned commitments |
| 2 Hidden fields | opinion-only interaction change; assessment-only change; state of play, summary and closure note changes | interactions; F-025 assessments |
| 3 Never appear | draft linked to a followed stakeholder; capture item for a followed stakeholder; soft-deleted commitment | `PACK-INT-7011`, `PACK-CAI-8001`, `PACK-COM-8035` |
| 4 Follows | person, organisation, issue; owned and followed; refused (hidden); kept after a move (`CHG-SIM-004`); follow then stop; follow twice | seeded users |
| 5 Ownership | primary, secondary, steward only; issue owner; commitment owner | relationship assignments |
| 6 Mentions | four record kinds; sent; another scope, not cleared, leaver (`CHG-SIM-007`); 10 and 11; twice (same colleague, record and Canberra day, two sends with different keys: one row, one notice; a later day: a second row); sensitivity rises after sending | seeded users |
| 7 Noted | by one, several, none; noted then un-noted; system entry; a mention; `FEED-7-4` noter who lost access (G2 note 4) | — |
| 8 Access | restricted record changes; Retail-facing changes; a new interaction whose **subject** carries `CANARY-FEED-RET-7F3A`; two levels on one item; column-profile holders and non-holders in each scope | `PACK-INT-7009` (`CANARY-INT-RET-7F3A`) |
| 9 Volume | `FEED-9-1`: one user with ≥ 45 items under "all" (three pages of 20) — the measured user (TS-27) | — |

Row counts are fixed by the plan file and recorded in the key's `counts`; TS-28 asserts the pack equals them. The Local
reconciliation is unchanged (only kind `interaction` counts; the one new interaction is a hub row, **Observed**
`reconcile-local-pack.ts:116-130`).

## Threat model summary

`threat-model.md`: six elements, eighteen STRIDE threats, five LINDDUN flows. The main ones:
- a hidden record in an item, name, count or paging gap (T-01; TS-03, TS-04, TS-05);
- an opinion field or sensitive text in an item (T-02; TS-07, TS-17);
- another user's marks, follows or mentions seen (T-03; TS-08, TS-12);
- a mention reaching a colleague who may not open the record, or saying why not (T-05, T-06; TS-11);
- drafts, capture items or soft-deleted records shown (T-07; TS-09);
- an entry changed or saved without its change (T-10, T-11; TS-14);
- anything leaving the hub (T-16; TS-16).

Residual risks for the security lead: party-only and append-only proved on the mock only until sandbox (OI-F035-02); an
entry created directly in the store (T-17; DEC-F035-05 option b).

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: feed, tab, Following ≤ 3 s (95%; quick loads here, the 95% measure at the end-to-end pass, WVR-PERF-01) | store-call budgets per door (`nfr-verification-plan.md`: feed ≤ 45, tab ≤ 10, Following ≤ 7); keyset reads stop at the window; caps | TS-27 |
| NFR-PERF-08: mention ≤ 5 min | written before the send answers | TS-11 |
| NFR-PERF-10 / IA-11 | calls counted per door | TS-27 |
| NFR-INT-09: start < 5 min | no start-time work added | TS-02 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records mock / Dataverse | shell, other pages | read: F-013's read words with "Try again" (M-05); save: F-013's save words (M-06), the control returns to its earlier state |
| Store times out after a write was sent | — | F-013's `outcome_unknown` words; a retry with the same key gives the one row |
| Store throttled | — | F-013's busy words with `Retry-After` |
| Access log | nothing that needs a logged read or change | F-013's `log_unavailable` words |
| A change set with an entry fails | — | the owning door's existing failure words; neither the change nor the entry saved |
| One of the sets of a large interaction fails after its own retries (R-03) | the interaction is not saved (its set is written last); entry sets already written stay hidden; the next door call derives the same entry ids (no call time in the id), finds them and writes none again | the door's existing failure words; no item shown (OI-F035-11, decided) |
| Backend | the shell's own pages | F-013's "not available" words |

## Cost, run and support impact

- **Cost model (D13)**: zero new licence, zero cloud cost; four tables in the existing environment; build effort only.
  Cost owner: product owner.
- **Proposed class**: build — feature development; run — licence reuse and hosting (F-011). Finance confirms.
- **Support and monitoring**: backend logs carry the request id; refusals and not-sent outcomes in F-006's access log;
  every follow, mention and mark in the store's change history.
- **Rollback**: revert the F-035 merge commits (the six CRs with them), then `npm run generate` to rebuild pack 2.17.0
  and its seeds. **Data**: the four tables stay in the store with any rows saved while F-035 was live; nothing reads
  them after the revert (the read doors, the party-only rule and the rights go with CR-F035-02). A person decides whether
  to drop the tables (a schema change in the client environment, not done by an agent). The F-014, F-016, F-018 and
  F-021 doors stop writing entries; their behaviour is otherwise unchanged. The F-014 and F-021 pages return to their
  hard-coded tabs and actions. If F-022, F-031 or F-032 have merged and call `activityWriteOf` or `feed-words.ts`, they
  must be reverted first.

## Decisions and waivers

| ID | Summary | Owner | Status |
|---|---|---|---|
| ADR-F035-01 | Activity doors over F-006, worked out per request as the user | architect | Proposed |
| ADR-F035-02 | Activity entries: append-only table written in the change set | architect; security lead consulted | Proposed |
| ADR-F035-03 | Follows, mentions, marks as party-only rows with deterministic ids | architect; security lead consulted | Proposed |
| DEC-F035-01 to DEC-F035-09 | CRs, the fourth table and its writer, limits, wording, pack version, interaction entries on organisations | as `checklists/open-items.md` | **Open**, G3 (DEC-F035-04 before G4) |
| DEC-F035-10 | Speed (**WVR-PERF-01**) | product owner | **Decided** (waiver approved 9 Dec 2026) |
| DEC-F035-11 | One mention notice per colleague per record per Canberra day (FR-016) | product owner | **Decided** 10 Dec 2026 (coordinator, DLG-001); G3 to re-approve |
| OI-F035-11 | A large interaction's entries: sets of 2 to 60, each retried alone, shown only when every set is written (R-03) | architect | **Decided** 10 Dec 2026 (coordinator, DLG-001); G3 to re-approve |
| OI-F035-01 to OI-F035-10 | D12; sandbox; design patterns; DC-10 and retention; E09; D14; hand-overs; spec text at next edit; glossary; roadmap brief | as `checklists/open-items.md` | Open, by the gate named there |
| WVR-001 | Single approver (existing) | — | In force to 2027-03-31 |
| WVR-002 | Build-time writer for pack text (existing) | — | Applies to `activity-plan.json` text (OI-F035-05) |
| WVR-PERF-01 | Long speed runs in one end-to-end pass | product owner | In force (approved 9 Dec 2026) |
| WVR-E2E-01 | Full suites once per feature (G5 round) and nightly | product owner | In force |

**Assumptions** (most restrictive where a source is silent):
- ASSUMPTION: a new canary may be planted in a Retail-facing interaction subject (SYN 9.6 lists canaries per pack) (R-18).
- ASSUMPTION: no count is shown on the feed (FR-005 asks only that any count be over visible items) (data-model §4).
- ASSUMPTION: the mentions a user sent appear in their own feed under "All" only, so Story 4 sc. 5 can be met (data-model §3).

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Activity contract and 10 doors | FR-001 to FR-020 | F-013 generic doors: no merge, no two-record check, marks leak (ADR-F035-01) |
| `activity` table + `activityWriteOf` | FR-003, FR-004 | read the store audit (P6) or record fields (no who or what) (ADR-F035-02) |
| `follow`, `mention`, `noted-mark` tables | FR-012 to FR-020, FR-026 | backend memory: lost at restart, P20 |
| `x-party-columns` (widened owner-only rule) | FR-020, Q5 | door filtering only: other surfaces leak (P7) (ADR-F035-03) |
| RS-25, RS-26 | FR-026 | none: the mock must mirror the rules (P18) |
| Merge of five sources with keyset paging | FR-001, Story 1 sc. 4 | offset paging: repeats and skips |
| `listColleagues` | FR-015 | reuse `OwnerPicker`: lists the caller and leavers (R-11) |
| `getRecordSocial` | FR-012, FR-015 | follow state on every record view: changes F-014 and F-021 contracts |
| `record-header-actions.ts`; pages read `slots.tabs` | FR-006, FR-012, FR-015 | F-035 code inside each page: three features' files changed for each later action |
| Shared feed parts | FR-004, FR-019, FR-028 | feature-local parts: F-031 and F-032 would copy them |
| `activity-items.ts`, answer key | FR-029 to FR-032 | hand fixtures: forbidden by the brief |
| `test:perf:activity` script | NFR-001 | run by hand: not repeatable |

## Requirement-to-design map

| ID | Plan section / component | Verification |
|---|---|---|
| FR-001 | `listFeed`; `FeedPage.tsx`; `feed-window.ts`; navigation item (CR-F035-05) | TS-05, TS-02, TS-22 |
| FR-002 | `record-set.ts`; `FollowKind` enum | TS-05, TS-10 |
| FR-003 | `activityWriteOf`; data-model §2; CR-F035-03; `commitment-history`; overdue | TS-14, TS-05, TS-07 |
| FR-004 | `FeedItem`; `FeedCard`; `feed-words.ts`; `TrustStrip` | TS-05, TS-17, TS-22 |
| FR-005 | `FeedFilter`; `FilterPills`; filter words | TS-05, TS-22 |
| FR-006 | `listRecordActivity`; "Activity" tab (CR-F035-04) | TS-06, TS-24 |
| FR-007 | `actor.kind = you`; `mayNote` | TS-05 |
| FR-008 | `item-access.ts`; surfaces; probe; canaries | TS-03, TS-04, TS-13 |
| FR-009 | entries at confirmation only; `removal` check | TS-09 |
| FR-010 | field names only; `FIELD_WORDS` | TS-07, TS-17, TS-32 |
| FR-011 | higher level in `item-access.ts`; `SensitivityBadge` | TS-13, TS-22 |
| FR-012 | `followRecord`, `stopFollowing`, `getRecordSocial`; `FollowAction` | TS-10, TS-22 |
| FR-013 | record read first; follows kept, filtered at read | TS-10, TS-04 |
| FR-014 | `listFollowing`; `FollowingPage` | TS-10, TS-22 |
| FR-015 | `listColleagues`, `sendMention`, `MentionInput`; `ColleaguePicker` | TS-11, TS-22 |
| FR-016 | `mention-send.ts`; `MentionResult` | TS-11 |
| FR-017 | mention source in `listFeed`; no sender | TS-11, TS-16 |
| FR-018 | recipient access re-checked at read | TS-11 |
| FR-019 | `markNoted`, `removeNotedMark`; `NotedToggle` | TS-12, TS-22 |
| FR-020 | `noted-views.ts`; party-only marks | TS-12, TS-08 |
| FR-021 | only Noted and Follow; scan | TS-25 |
| FR-022 | no share or export; nothing-leaves | TS-16, TS-25 |
| FR-023 | store history; `refuseLogged` | TS-15 |
| FR-024 | notice paragraph (CR-F035-05 C) | TS-31 |
| FR-025 | UI-07; F-013 messages; fault handling | TS-20, TS-17 |
| FR-026 | four tables (CR-F035-01); served contract; probe; contract and fault tests | TS-01, TS-02, TS-03, TS-20, TS-21 |
| FR-027 | "Screens and the design foundation"; tokens; CR-F035-06; screenshots | TS-26 |
| FR-028 | system entry look | TS-05, TS-22, TS-23 |
| FR-029 | `activity-items.ts`, `activity-plan.json` | TS-28 |
| FR-030 | `activity-answer-key.ts`; schema | TS-29 |
| FR-031 | seeds, `child-of`, pack version, determinism, reconciliation | TS-28 |
| FR-032 | cast, screening, safety, writing audit | TS-28 |
| NFR-001 | performance config; budgets | TS-27, TS-11 |
| NFR-002 | every screen | TS-22, TS-23 |
| NFR-003 | offline config; sandbox file for a person | TS-30, TS-21 |
| SC-001 | TS-05, TS-06 | |
| SC-002 | TS-10 | |
| SC-003 | TS-11, TS-16 | |
| SC-004 | TS-12, TS-25 | |
| SC-005 | TS-03, TS-04, TS-07, TS-09, TS-13 | |
| SC-006 | TS-16, TS-25 | |
| SC-007 | TS-15 | |
| SC-008 | TS-27 | |
| SC-009 | TS-28, TS-29 | |
| SC-010 | TS-02, TS-20, TS-21, TS-23, TS-26 | |

## Agent context update

The Spec Kit step that updates an agent context file is **skipped**: `AGENTS.md` and `CLAUDE.md` are human-owned.

## Complexity Tracking

No constitution exception.

**Waiver applied: WVR-PERF-01** (approved by the product owner on 9 Dec 2026). F-035 keeps the budget of NFR-001 and
SC-008 but runs only quick speed checks; the 95% measure over many loads is done in the end-to-end performance pass
(DEC-F035-10).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/035-activity-feed-and-light/spec.md` | G2-approved text | `eb18ffd30520` |
| `governance/approvals/035-activity-feed-and-light/G2.yaml` | 2026-12-10 | `34278d11d772` |
| `specs/035-activity-feed-and-light/reviews/spec-review.md` | Pass 1 | `5faf51581d1d` |
| `specs/035-activity-feed-and-light/clarifications-pending.md` | Q1 to Q5 | `4056cbb93dae` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | approved 9 Dec 2026 | `c9a8d9e1eefe` |
| `governance/decisions/WVR-E2E-01-full-test-runs.md` | approved 8 Dec 2026 | `6a84320bc91a` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `design/design-system.md` | Version 3 | `1dc9985ed4ab` |
| `docs/architecture/architecture.md` | before this change | `8cc8d729a27c` |
| `specs/016-interaction-history/spec.md` | merged F-016 | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | merged F-016 | `5e1481453895` |
| `specs/016-interaction-history/data-model.md` | merged F-016 | `bcb85a320c3d` |
| `specs/016-interaction-history/contracts/timeline-building-block.md` | merged F-016 | `be03fd2a1346` |
| `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` | merged F-016 | `8b321ef30e59` |
| `specs/021-commitments-and-obligations/data-model.md` | merged F-021 | `cfce3d19a34b` |
| `specs/025-priority-relationship-status-and/plan.md` | merged F-025 (format reference) | `e983596a04c1` |
| `specs/051-design-system-families-for/review/moved-out.md` | feed family hand-over | `7e50e984910d` |
| `specs/013-record-screens-framework/contracts/record-door-conventions.md` | merged F-013 | `40440ee1ef3a` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | merged F-006 + CRs | `d60ebd37cc5a` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | merged F-014 | `ce867376c95c` |
| `services/bff/src/timeline/entry-kinds.ts` | merged F-016 | `3ff081dad527` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/plan-template-governance.md` | governed-sdd 2.7.0 | `623b16a9509b` |

Code read in this session (merged, **Observed**; paths and lines cited in `research.md`): `connectors/record-store/port.ts`,
`mapping.ts`, `record-store-connector.ts`; `mocks/record-store/store.ts`, `SPEC.md`, `table-privileges.ts`,
`role-rights-copy.ts`, `columns.ts`; `packages/canonical-model/schemas/*`, `types.ts`, `table-rules.ts`;
`packages/access-model/decide-action.ts`, `role-rights.ts`, `kind-classes.ts`, `user-access.ts`;
`services/bff/src/access/access-logging-steps.ts`, `access-reads.ts`, `record-facts.ts`; `services/bff/src/register/owners.ts`;
`services/bff/src/interactions/confirmed-write.ts`; `services/bff/src/capture/confirm-capture.ts`;
`services/bff/src/api/record-doors.ts`, `relationship-doors.ts`, `relationship-write-doors.ts`;
`services/bff/src/records/trust-facts.ts`; `services/bff/src/assistant/document-log-id.ts`;
`apps/web/src/shared/records/record-page-slots.ts`, `RecordPage.tsx`, `QuickLinkRow.tsx`, `home-card-registry.ts`;
`apps/web/src/shared/components/TrustStrip.tsx`, `quick-actions.ts`; `apps/web/src/shared/timeline/*`;
`apps/web/src/features/register/PersonRecordPage.tsx`, `OrganisationRecordPage.tsx`;
`apps/web/src/features/commitments/CommitmentRecordPage.tsx`; `packages/navigation-catalogue/navigation-catalogue.ts`;
`data/synthetic/config/pack.json`, `hub-records.ts`, `generate-pack.ts`; `tests/security/ring-fencing-surfaces.ts`;
`mocks/ring-fence-probe/door-registry.ts`; `package.json`.
