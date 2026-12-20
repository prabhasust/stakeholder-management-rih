# Implementation Plan: Commitments and obligations

**Branch**: `sdd/F-021` | **Date**: 2026-12-09 (the day of the G2 record; corrected at plan gate feedback 1) | **Spec**: [spec.md](./spec.md), changed at this stage by SCH-01 to
SCH-07 (`checklists/spec-changes.md`), which apply the G2 conditions. The G2 record covers the earlier text,
`9c3694f2d906`. Approving G3 re-approves the spec as changed (DEC-F021-12).

**Input**: Feature specification from `specs/021-commitments-and-obligations/spec.md`, and the G2 approval record
(`governance/approvals/021-commitments-and-obligations/G2.yaml`, 9 Dec 2026). The record sets five conditions, all
applied below:

1. Reminders for a commitment above general sensitivity carry only its reference and a link. Recipients are class
   general only.
2. Story 8 refers to FR-032.
3. FR-032 item 12 states its case count.
4. Q1 to Q5 are confirmed, with Cancelled on no board column and P-05 (this week only).
5. F-032 sends the reminders and will depend on F-021.

The brief: "Follow `prompts/plan-context.md`. Depends on: F-016. Technical approach: follow the constitution tech
stack."

**Plan documents updated**: `spec.md` (SCH-01 to SCH-07 only).

## Summary

**Source**: F-021 FR-001 to FR-036, NFR-001 to NFR-003, SC-001 to SC-011; G2 approval 9 Dec 2026.

1. **Commitment doors** (ADR-F021-01): one contract, `commitment-bff.openapi.yaml`, with 15 operations (5 read, 10
   write) in the backend-for-frontend. They run over F-006's read and change sequences, with F-013's record-door
   conventions and F-014's `If-Match`. The list, board, pinned groups and totals are worked out over at most 1,000
   commitments read as the user.
2. **One rules package** (ADR-F021-03): `packages/commitment-rules/` is the single definition of "today in
   Canberra", open, overdue, due soon, this week, the board column, the reminder schedule and the reminders due on a
   date. It is pure, with no I/O, and the backend, the background service and later features (F-026, F-027, F-030,
   F-031) use it.
3. **Status and history** (ADR-F021-02, ADR-F021-06):
   - The status becomes the list `open`, `in-progress`, `done` and `cancelled`. Overdue is worked out, never stored.
   - Done needs a closure note, and Cancelled needs a reason, held in the same field.
   - A new history table keeps every due-date, owner and status change with the note, so a reopen loses nothing.
   - Soft delete, archive and restore reuse F-016's removal pattern.
4. **Consulted and informed** (ADR-F021-05): the existing store relationships, each name resolved to the hub user's
   internal person record. One refusal body serves an unknown name and a hidden one, and naming gives no access.
5. **Reminders** (ADR-F021-04, ADR-F021-07):
   - The schedule is the existing setting `commitment.reminders`, now JSON with the FS 5.4 default.
   - `dueRemindersOn(day)` answers which reminders are due on a day, to whom and with what content. For a commitment
     above general it gives the reference and link only: no kind, no days, no title, no description (security lead,
     plan gate feedback 1).
   - The background service needs a second listed CON-08 service use to read commitments with no user present.
     **DEC-F021-01 is decided: option A, narrowed** (security lead, plan gate feedback 1). The read is two-step: it
     returns `title` only where sensitivity is `general`; for other commitments it reads only id, owner, due date,
     status and sensitivity. The catalogue listing is a change for the owner, who will edit
     `integration-catalogue.yaml` with the wording in `connector-impact.md` before G4. Until it is listed, FR-016's
     service read is not built and is not marked satisfied.
6. **Screens**: the commitments list (with pinned "Overdue" and "Due soon"), the board (with a keyboard "Move to…"
   menu), the commitment page (with the highlights header), the form, the close, cancel, owner and consulted dialogs,
   the removed list, and Home's "Due soon" card, hero count and tile. F-021 also fills F-016's "Add commitment" place
   and "New commitment" quick action, the timeline commitment entry, and the person and organisation lists, tab and
   "Next steps". All screens are composed from `design/design-system.md`. Three new shared web parts are named for
   later features: `Board`, `PinnedGroups` and `WorkRecordHighlights`.
7. **Pack 2.15.0**: 64 named commitments and 20 refusal and schedule cases with the commitment answer key, by script.
   The three stored "overdue" words are regenerated as open statuses with past due dates.

Ten change requests on merged features:

| Change request | Owning feature |
|---|---|
| CR-F021-01 | F-005 |
| CR-F021-02 | F-006 |
| CR-F021-03 | F-014 |
| CR-F021-04 | F-010 |
| CR-F021-05 | F-051 |
| CR-F021-06 | F-012 (conditional on DEC-F021-01) |
| CR-F021-07 | backend routing |
| CR-F021-08 | F-023 |
| CR-F021-09 | F-050 |
| CR-F021-10 | F-048 |

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`, **Observed**) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8`; MSAL as F-004; no router or UI package (F-013 ADR-F013-03) |
| Backend | `node:https` server in `services/bff` (F-004); existing `jose`, `ajv` `8.17.1`, `ajv-formats`, `yaml` |
| Background | `services/background` (F-012): `SupportAlertSink`, job declarations with `identityByConnector` |
| Primary dependencies | **None new**. See the reuse list below |
| Dev tooling (existing pins) | Vitest `4.0.15`, `@playwright/test` `1.65.1`, `@axe-core/playwright` `4.14.1`, openapi-typescript `7.13.0`, tsx `4.20.6` |
| Storage | One new Dataverse table (`srih_commitmenthistory`), four commitment columns, a status enum (CR-F021-01), and a new JSON value for the existing setting row. The backend keeps nothing beyond F-006's idempotent replies and F-013's cursor key |
| Testing | Vitest unit, contract, system, security and integration; Playwright e2e, accessibility, pictures and quick performance |
| Target platform | Developer workstation and CI runner, loopback only, no tenant, no internet. Hosting is F-011 |
| Project type | Web screens, backend doors, a shared rules package, connector and mock changes, an access-model change, a background job (conditional), and a generator extension |
| Performance goals | Pages ≤ 3 s and search ≤ 5 s at the 95th percentile (NFR-PERF-02, -03; NFR-001). Quick checks only here (WVR-PERF-01) |
| Constraints | Simulated only; live refused; no secret in code; no direct call; WCAG 2.1 AA; no colour, size or spacing literal; nothing sent (F-032 sends) |
| Scale and scope | 15 doors. Screens: 6 (list, board, page, form, removed list, Home parts) plus 3 dialog kinds. Local pack: 98 commitments (34 existing + 64), 43 seeded users (**Observed** `seeded-hub-users.json`) |

Reused dependencies:

| Feature | What is reused |
|---|---|
| F-005 | CON-08 (`readRecord`, `listRecords` with `whereIn` and `hasRole`, `createRecord`, `updateRecord`, `associate`, `disassociate`, `restoreRecord`, `hasHiddenLinks`, `applyChangeSet`) and the records mock |
| F-006 | `access-reads.ts`, `access-changes.ts`, `withChangeLogged`, `refuse`, `decideAction`, `ROLE_RIGHTS`, the idempotent replies, `Problem` |
| F-014 | `accessOfNamedUser`, `mayOpen`, `HubUserRef`, `IfMatch`, `OwnerPicker`, `LinkedRecordsSection` |
| F-016 | `registerTimelineEntryKind`, `registerEntryKindDisplay`, `registerTimelineQuickAction`, `registerFollowUpPlace` (both halves), `Removal`, `PersonRef` |
| F-023 | `RoleRef`, the owner rule (moved, CR-F021-08), the risk doors' pattern |
| F-013 | conventions, `Cursor`, `PageSize`, `ListPager`, `problem-messages.ts`, `startSystem`, served contracts, door inventory |
| F-010 | `registerFeaturePage`, `registerQuickCreate` |
| F-050 and F-051 | primitives, tokens, `StatusPill`, `Card` kind `commitment`, `SensitivityBadge`, `Avatar`, `registerHomeCard` |
| F-043 | `DoorRegistry` |
| F-048 and F-023 | the generator pattern |

No `NEEDS CLARIFICATION` remains. A-04 is decided in R-09, A-07 in R-16, and A-01's schema change in CR-F021-01.
FR-016's service read waits on DEC-F021-01, a named decision with an owner and a gate.

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites) | `npm test` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run` with the reason if gitleaks is absent); this feature's security tests: `npm test -- tests/security/commitment-` |
| Contract check (first task) | `npm test -- tests/contract/commitment-bff-contract.test.ts` |
| Regenerate, validate, reconcile pack | `npm run generate`, `npm run validate`, `npm run reconcile` |
| Start everything | `npm run start:local` |
| Door inventory | `npm test -- tests/system/door-inventory.test.ts tests/system/commitment-door-inventory.test.ts` |
| Access probe | `npm test -- tests/system/access-probe-commitments.test.ts` (commitment read doors); `npm run probe` |
| Browser suites | `npm run test:e2e` (WVR-E2E-01 limits full runs to the G5 round) |
| Performance (quick) | `npm run test:perf:commitments` (**new script**: `playwright test --config tests/performance/playwright.commitments.config.ts`) |
| Web API types | `npm run generate:api-types`, extended with `openapi-typescript specs/021-commitments-and-obligations/contracts/commitment-bff.openapi.yaml -o apps/web/src/features/commitments/commitment-types.ts` |

## Constitution Check (by principle)

Each row gives the principle (constitution **1.6.0**), its control in `governance/gates/gate-catalogue.yaml` 2.7.0,
and the evidence. "Open" means a named decision closes it; it is not marked as passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan) | Every FR, NFR and SC maps to a component and a test | "Requirement-to-design map"; `test-strategy.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | Small modules named for their job (`due-state.ts`, `board-column.ts`, `due-reminders.ts`, `commitment-lists.ts`, `commitment-page.ts`, `consulted-informed.ts`, `commitment-status.ts`, `commitment-removal.ts`); glossary terms from the spec's Terms; a "How to read this change" note per PR | "Project structure" |
| P3 Simplest solution; one definition | none in catalogue (E06) | Pass (plan) | See "P3 reuse" below the table | "Cross-feature dependencies"; "Simplicity check" |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | Web → backend only; backend → CON-08 only; background service → CON-08 under the listed use only (once decided); no direct call; Teams and mail not used (F-032) | "Integration decisions"; architecture §18 |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (first task) | `commitment-bff.openapi.yaml`, `commitment-reminders.md`, `reminder-schedule.schema.json`, `commitment-screens-ui.md`, `commitment-answer-key.schema.json` and the CR texts are written before code. The OpenAPI file is not machine-parsed with its `$ref`s in this session (the repository's parser is not run at plan stage); the JSON schemas parse (`jq empty`, **Observed**). TS-01 is the first task | `contracts/*`; TS-01 |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass for the doors; **Open** for the reminder read (DEC-F021-01) | Every door reads and writes as the signed-in user. **One new service-identity use is proposed**: the background service's read-only reminder read, a two-step read (listed columns without the title, the title only for a `general` commitment, the informed relationship, one setting, named users' access facts; DEC-F021-01 decided as option A, narrowed). P6 requires it to be listed; the catalogue says CON-08 has one service use only (**Observed**). It is not built until the owner lists it before G4, and it is refused to user tokens. No user-facing count uses a service identity. No secret in browser code | R-05; ADR-F021-04; `connector-impact.md` |
| P7 One access rule on every surface | GTE-RF-01 | Pass (early warning only); D14 confirmation **Open** (OI-F021-04) | F-006 decides every door, and every repeat again before a kept reply. Counts are over returned rows. Hidden = unknown for every id in a request (people, consulted, informed, source, filters). Reminder recipients are only users who may open the commitment, decided with their current access. A missing or unreadable schedule means no reminder. A missing table class grants nothing (CR-F021-02 B). Unknown sensitivity is treated as restricted (no title in a reminder) | `ring-fencing-residency.md`; TS-03, TS-04, TS-10, TS-16, TS-26 |
| P8 Privacy and accountable AI | GTE-PRV-01 | Pass (plan); "not profiling" **Open** (OI-F021-05); AI not applicable in the hub (no AI runs) | D12 drafted. No opinion field. The owner filter gives no per-person count or ranking. Agent-written pack text is under WVR-002 | `privacy-assessment.md` |
| P9 Data stays in Australia | GTE-RES-01 | Pass (local only) | Loopback; Dataverse per the catalogue; hosting is F-011 | "Processing location" |
| P10 Test first, synthetic, served when started, answer key | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (plan) | A failing test first per TS row. Pack by script. Every door is reached through `startSystem` (TS-02), and every read door is probed (TS-03). Every seeded-record test takes its expectations from the commitment answer key, counts the cases it ran and fails at zero (1.6.0 rule) | `test-strategy.md` |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | Pass (plan) | Change sets all or nothing; five fault modes per door; input kept; plain messages; unreadable schedule → no reminder and a support alert, never a user error | "Performance and reliability"; TS-17, TS-32, TS-33 |
| P12 Performance within budget | GTE-PERF-01 | Pass for what F-021 measures; the 95% measure over many loads goes to the end-to-end pass (WVR-PERF-01, draft, DEC-F021-13), **not passed** | Quick loads at 3 s and 5 s; store-call budgets per door; 1,000-commitment cap; 200 users and 3,000 commitments to F-036 | `nfr-verification-plan.md`; TS-36 |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | WCAG 2.1 AA; every board move by keyboard ("Move to…"); icon and word for every status, overdue and sensitivity | TS-34 |
| P14 Cost is a design input | GTE-COST-01 | Pass | Zero new licence and cloud cost, with the reason; owner named | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | No new package or service. `packages/commitment-rules` is a workspace folder of plain TypeScript, not a dependency | Technical Context |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | The reminder schedule is a setting; words are in the screen contract; no client value in code | ADR-F021-07 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` §18: context, containers, trust boundaries, flows, seven text sequences with failure paths | architecture §18 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | No new backend; CON-08 and the records mock change together (CR-F021-01); live refused | `connector-impact.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | F-021 sends nothing. The reminder answer names hub users only (by reference); F-032 delivers to hub users only | `commitment-reminders.md` |
| P20 Records in approved homes | GTE-ARCH-02 | Pass | Commitments, history and associations are Dataverse rows; reminders are worked out, never kept | `data-model.md` |
| P21 A screen is built when it is seen | none in catalogue (review only, E06/G5) | Pass (plan) | Screens, viewports (1440 × 900, 1024 × 768, 390 × 844), themes (light for every screen; dark and contrast for list, board and page) and named states are listed in `commitment-screens-ui.md`. Pictures are taken from the started system and compared with `design/design-system.md` before G5 | TS-35 |

**P3 reuse.** Reused:
- the F-006 rights matrix and `decideAction` (no second rights table);
- `Problem` kinds (none added);
- the refusal reasons of F-016 and F-023 (data-model §5);
- F-016's `removal` field and rights pattern, `RemovalRequest` and `PersonRef`;
- F-023's `RoleRef` and the owner rule (moved to `access/may-own.ts`, CR-F021-08);
- F-014's `IfMatch`, `HubUserRef`, `accessOfNamedUser`, `mayOpen` and `OwnerPicker`;
- F-013's conventions, `Cursor`, `PageSize` and messages;
- the F-050 board column rule;
- the existing relationships `consulted` and `informed`, and the existing setting key `commitment.reminders`;
- mock rule ids continue at RS-22 (highest in use RS-21; RS-20 is used twice, **Observed** `mocks/record-store/SPEC.md`, not fixed here).

**First definitions**: `CommitmentStatus` (enum), `DueState`, `BoardColumn`, the reminder kinds, the reminder
schedule shape, "today in Canberra" as a date, the new refusal reasons (`name_not_allowed`, `closure_note_required`,
`cancel_reason_required`, `commitment_removed`, `not_on_this_commitment`, `bad_date`), RS-22, RS-23 and the history
table.

**Changes to others' artifacts by CR only**: CR-F021-01 to CR-F021-10.

Additional controls:
- **GTE-SEC-03**: `threat-model.md`.
- **GTE-AGT-01**: approved tools only; no web access.
- **GTE-AGT-02**: no human-owned file edited. The agent-context update was skipped, as `AGENTS.md` requires. The
  catalogue change is proposed, not made.

**Post-design re-check**: no constitution breach. The speed rule applies under a waiver that is **not yet recorded**
(WVR-PERF-01; see "Complexity Tracking"), so this plan does not claim "no new waiver". The following are open and not
marked passed:
- P5 (first task);
- P6 for the reminder read (the owner's catalogue listing, DEC-F021-01);
- P7's D14 confirmation (OI-F021-04);
- P8's profiling confirmation (OI-F021-05);
- P12's 95% measure and the recorded waiver for WVR-PERF-01 (owner, expiry and compensating control are pending with
  the owner);
- the DEC rows still "Open" below (DEC-F021-01's listing and DEC-F021-13's waiver record).

## Cross-feature dependencies

The brief says "Depends on: F-016". F-016 is merged (**Observed**: its code is on this branch, for example
`services/bff/src/timeline/entry-kinds.ts` and `apps/web/src/shared/timeline/`). F-021 also uses the earlier merged
features in the spec's Dependencies table.

| Feature | Consumed | Gap, and how it is handled |
|---|---|---|
| **F-016** (dependency) | `registerTimelineEntryKind` (TB-01) and the `TimelineEntry` groups `overdue`, `upcoming` and `history`; `registerEntryKindDisplay`, `registerTimelineQuickAction` and `registerFollowUpPlace` (TB-02; `follow-up-places.ts:21`); `interactionActions.followUpPlaces` with the hand-over of people and roles; `Removal`, `RemovalRequest`, `PersonRef`; the removal rights pattern (ADR-F016-05); `hasHiddenLinks` (ADR-F016-09); `restoreRecord`; `listRelated` | `restoreRecord` and RS-12 allow interactions only, `listRelated` covers topics only, and removal conditions decide interactions only: **CR-F021-01** D and E, **CR-F021-02** A. F-016's block tests register a test-only `commitment` kind, so they must unregister F-021's real one first (TS-38). The empty-timeline words "No interactions yet." stay F-016's |
| F-005 | CON-08 port and connector, records mock, `commitment`, `link`, `person`, `setting` schemas, the relationships `consulted` and `informed` | Free-text status, due date and status not required, no `removal`, `dueDateSetOn`, `closedBy` or `closedOn`, no history table, no commitment restore, no service read: **CR-F021-01** A to F |
| F-006 | access reads and changes, `decideAction`, `ROLE_RIGHTS`, logging steps, idempotent replies, setting-change door, ring-fencing registries (`builtBy`) | Removal conditions, history class, schedule validator, registries: **CR-F021-02** |
| F-008 | restricted-read logging through F-006 | none |
| F-010 | shell, navigation item `my-commitments` (`built: false`), `registerFeaturePage`, `registerQuickCreate` | **CR-F021-04** (built; title "Commitments") |
| F-012 | job declarations, `SupportAlertSink`, run history, `start:background` | No job may read records (**Observed**): **CR-F021-06**, conditional on DEC-F021-01 |
| F-013 | conventions, `Cursor`, `PageSize`, `ListPager`, `RecordPage` slots (`commitments` tab order), messages, `startSystem`, served contracts, door inventory | none |
| F-014 | `accessOfNamedUser`, `mayOpen`, `HubUserRef`, `IfMatch`, `OwnerPicker`, `listStakeholders` (internal people), `LinkedRecordsSection`, person and organisation pages | No overdue marking or "open" filter on the commitments list; pages build tabs by hand; no "Next steps" on the organisation page: **CR-F021-03** |
| F-023 | `mayOwnRisk`, `RoleRef`, the door pattern (`risk-door-registry.ts`) | The owner rule lives in a risk module: **CR-F021-08** (move, no behaviour change) |
| F-043 | `DoorRegistry`, `RECORD_DOORS` | The 5 read door ids are added at its extension point (CR-F021-02 D) |
| F-048, F-014, F-016, F-023 | generator, cast, `userFitting`, screening, writing audit, answer-key order | Stored "overdue" word and reconciliation rule: **CR-F021-10**; new `commitment-*` generator files (pack 2.15.0) |
| F-050 | primitives, tokens (`color.alert.overdue`, `component.strip.commitment`), `StatusPill` tones, `OVERDUE_WORD`, `DUE_SOON_WORD`, `QuickLinkRow` | No board, pinned groups, highlights or "Move to…" part (**Observed**): F-021 adds three shared parts. "Next steps" points at an unregistered `next-steps` page: **CR-F021-09** |
| F-051, F-052 | `design/design-system.md` (version 2 + theme version 3 §0), `registerHomeCard` (`due-soon` row), `HomeTiles` `check-commitments`, `Card` kind `commitment` | No hero or summary registry: **CR-F021-05** |

**Handed to other features**:

| Feature | What it takes |
|---|---|
| F-020 | Creates draft commitments through `createCommitment` |
| F-026, F-027, F-030, F-031 | Use `packages/commitment-rules` for overdue (FR-012) |
| F-028 | Search by meaning |
| **F-032** | Reads `dueRemindersOn`, re-decides recipients at delivery, applies mute choices, keeps its own delivery state and meets 5 minutes (OI-F021-07; G2 condition 5) |
| F-034 | Admin screen over the setting `commitment.reminders`, bound by FR-030's theme rule |
| F-035 | Feed of commitment changes |
| F-036 | 200 users, 3,000 commitments, the 95% speed measure, IT-12 end to end |
| F-049 | A scope change moves `commitment-history` with its commitment (`child-of`) |

**New shared modules named for later features**:
- `packages/commitment-rules/` (`canberra-date.ts`, `due-state.ts`, `board-column.ts`, `reminder-schedule.ts`,
  `due-reminders.ts`);
- `services/bff/src/access/may-own.ts` (`mayOwnRecord`);
- `apps/web/src/shared/records/Board.tsx`, `PinnedGroups.tsx` and `WorkRecordHighlights.tsx`;
- the Home hero part registry (CR-F021-05).

## Project Structure

### Documentation (this feature)

```text
specs/021-commitments-and-obligations/
├── spec.md                       # SCH-01 to SCH-07 at this stage (checklists/spec-changes.md)
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── commitment-bff.openapi.yaml
│   ├── commitment-reminders.md
│   ├── reminder-schedule.schema.json
│   ├── commitment-screens-ui.md
│   └── commitment-answer-key.schema.json
├── architecture/
│   ├── ADR-F021-01 … ADR-F021-07
│   └── CR-F021-01 … CR-F021-10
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
packages/commitment-rules/                 # NEW shared package (pure; no I/O)
├── canberra-date.ts  due-state.ts  board-column.ts  reminder-schedule.ts  due-reminders.ts  index.ts

services/bff/src/
├── server.ts                              # commitment-read / commitment-write route kinds (CR-F021-07)
├── access/may-own.ts                      # mayOwnRecord (CR-F021-08)
├── api/commitment-doors.ts                # 5 read handlers; BUILT_COMMITMENT_DOORS
├── api/commitment-write-doors.ts          # create, update, delete (refused), status, owner, consulted-informed
├── api/commitment-link-doors.ts           # add and end person links
├── api/commitment-removal-doors.ts        # remove, restore
├── api/commitment-problems.ts             # refusal reason → F-006 problem kind (data-model §5)
└── commitments/
    ├── commitment-lists.ts                # filters, cap, order, groups, totals, cursor offset, board columns
    ├── commitment-page.ts                 # CommitmentRecordView, madeTo, masking, counts
    ├── commitment-status.ts               # status changes, close/cancel/reopen rules, history rows
    ├── consulted-informed.ts              # name resolution, name_not_allowed, association change set
    ├── commitment-removal.ts              # removal kind and restore over F-006
    ├── commitment-summary.ts              # Home summary
    ├── commitment-entry-kind.ts           # timeline kind (F-016 TB-01)
    └── commitment-follow-up.ts            # registers the "add-commitment" place (F-016)

services/background/src/jobs/commitment-reminders-check.ts   # CR-F021-06, only after DEC-F021-01
services/background/src/adapters/commitment-reminder-reader.ts

connectors/record-store/  mocks/record-store/              # CR-F021-01
packages/canonical-model/schemas/ commitment.schema.json, commitment-history.schema.json
packages/access-model/ decide-action.ts, kind-classes.ts, setting validators   # CR-F021-02
packages/navigation-catalogue/navigation-catalogue.ts                          # CR-F021-04

apps/web/src/features/commitments/
├── commitment-client.ts  commitment-types.ts  commitment-messages.ts  commitment-registrations.tsx
├── CommitmentsPage.tsx  CommitmentTable.tsx  CommitmentBoardView.tsx  CommitmentFilterBar.tsx
├── CommitmentRecordPage.tsx  CommitmentPeople.tsx  CommitmentHistory.tsx  RemovedCommitmentsPage.tsx
├── CommitmentForm.tsx  CloseDialog.tsx  CancelDialog.tsx  OwnerDialog.tsx  ConsultedInformedDialog.tsx
└── use-due-soon-card.tsx  commitment-hero-part.ts  commitment-timeline-display.ts
apps/web/src/shared/records/ Board.tsx  PinnedGroups.tsx  WorkRecordHighlights.tsx   # new shared parts
apps/web/src/features/register/ LinkedRecordsSection.tsx, PersonRecordPage.tsx, OrganisationRecordPage.tsx  # CR-F021-03
apps/web/src/shared/records/QuickLinkRow.tsx                                   # CR-F021-09
apps/web/src/shared/records/home-hero-registry.ts, HomeBoard.tsx               # CR-F021-05

data/synthetic/
├── commitment-layout.ts  commitment-items.ts  commitment-answer-key.ts
├── config/commitment-plan.json     # titles, descriptions, notes, reasons (WVR-002, screened)
└── answer-key/commitment-answer-key.json
data/synthetic/types.ts, reconcile-local-pack.ts, local-interactions.ts, hub-records.ts                 # CR-F021-10

scripts/local-system/served-contracts.ts   # commitment contract served by the backend
mocks/ring-fence-probe/door-registry.ts    # commitment read-door ids
tests/ contract/commitment-bff-contract.test.ts  contract/record-store-f021*.test.ts
       unit/commitment-*.test.ts  system/commitment-*.test.ts  system/access-probe-commitments.test.ts
       security/commitment-*.test.ts  integration/commitment-pack.test.ts
       e2e/commitment-*.spec.ts  performance/playwright.commitments.config.ts, commitment-pages.perf.ts
```

**Structure decision**: BE-03 layering: `api/` (HTTP, input limits) → `commitments/` (domain, no vendor import) →
`packages/commitment-rules` (pure rules) and F-006 access → CON-08. The web feature folder registers its pages through
`registerFeaturePage("my-commitments", …)` with `ownsSubPaths`.

## Integration decisions

| Touchpoint | Target | Connector | Pattern | Matrix row (IA-01) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Commitment reads (list, board, page, summary, removed) | SYS-006 | CON-08 | BFF + connector, as the user | "hub access rules applied to the result?" yes; "ring-fenced?" yes | Yes (records mock) | UST tenant, a person | `commitment-bff.openapi.yaml`; F-005 store contract | §18.4 S1, S2, S3 |
| Commitment writes (create, update, status, owner, consulted and informed, links, remove, restore) | SYS-006 | CON-08 (`applyChangeSet`, `associate`, `restoreRecord`) | BFF + connector, as the user | same | Yes, changed by CR-F021-01 | a person (OI-F021-02, -03) | same | §18.4 S4, S5, S6 |
| Timeline entries, register lists, Home summary | SYS-006 | CON-08 | BFF + connector, as the user (through F-016's and F-014's doors and `getMyCommitmentsSummary`) | same | Yes | a person | F-016 `interaction-bff.openapi.yaml` (`getTimeline`); F-014 register contract; this contract | §18.4 S1 |
| Reminder schedule change | SYS-006 | CON-08 | BFF + connector, as the hub administrator (F-006's setting door) | "configuration?" yes | Yes | a person | `reminder-schedule.schema.json` | §18.4 S7 |
| Reminder answer for the background service | SYS-006 | CON-08 | background service + connector, as a **listed service use** (read only) | "no user present?" yes, so a listed service identity (P6) | Yes, after CR-F021-01 F (RS-23) | a person (OI-F021-01) | `commitment-reminders.md` | §18.4 S7 |
| Reminder delivery in Teams and mail | SYS-003, SYS-002 | CON-04, CON-02 | **not used by F-021** (F-032, Q1) | — | — | — | — | — |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Commitment screens | radar frontend React + TypeScript | general, general-personal, sensitive (masked per F-006) | browser, loopback; hosted F-011 | Yes (local) |
| Commitment doors, `packages/commitment-rules` | radar backend runtime | as above | loopback; hosted F-011 | Yes (local) |
| Background reminder check (after DEC-F021-01) | F-012 background service | general (listed columns), general-personal (user ids) | loopback; hosted F-011 | Yes (local) |
| CON-08, records mock, history table | SYS-006 | as above | loopback; Dataverse per the catalogue (Australia geography) | Yes |
| Pack, answer key, CI | F-001 pipeline | synthetic | as approved at F-001 | As approved |

## Access design

- **Reads**:
  - F-006 role step `view`; store read as the user; a second check per row.
  - Masked fields are `null` and named in `maskedFields`: `description`, `closureNote`, and `historyClosureNote` (every
    history note) whenever `description` is hidden.
  - A refused commitment is treated as missing: 404 with one body.
  - Totals, column totals, pinned-group totals, Home counts and related-list counts are over returned rows only.
  - A restricted read writes an access-log entry first and fails closed (`log_unavailable`).
- **Names on the page**: consulted, informed, history owners and `closed.by` are shown only when the viewer may open
  that user's internal person record. Otherwise they are left out of the lists, and history shows "Hidden". People
  and the source are shown only if the viewer may open them; the source must also be active (FR-028). `madeTo` uses
  `hasHiddenLinks`, so no hidden row is read.
- **Lists and board**: at most 1,000 commitments are read as the user (R-10). The role filter is worked out over
  links read as the user. Every id in a filter that the viewer may not open gives an empty result.
- **Writes**:
  - F-006 `decideAction` per action, on facts read as the user. `create` uses the proposed facts, with the proposed
    owner as `responsiblePerson`.
  - The change is logged before the store call; `If-Match`; one `Idempotency-Key` per action, decided again before any
    kept reply (P7).
  - Links and consulted/informed changes are decided by `edit` on the commitment alone. End-link checks
    `link.artefact = {id}`.
  - A removed commitment takes no change but restore (`commitment_removed`).
- **Commitment rules on top** (`data-model.md` §5):
  - owner rule through `mayOwnRecord` with the named user's access (`owner_cannot_own`);
  - names through `accessOfNamedUser` + `mayOpen` (`name_not_allowed`, one body);
  - Done and Cancelled need a note;
  - the Overdue status is refused (`not_on_list`).
- **Removal**: F-006 `delete` with condition `soft-delete` (S&E Lead) or `archive` (Data Steward), and restore by the
  matching right (CR-F021-02 A). `deleteCommitment` is always refused (`never_deleted`).
- **Reminders**:
  - Recipients are decided per user with `accessOfNamedUser` + `mayOpen` against the current settings.
  - Content follows the commitment's sensitivity: kind, days, title and due date only when it is `general`; above
    general, reference and link only. A missing or unknown
    sensitivity counts as restricted (P7 fail closed).
  - Recipients are carried as user ids only, class general (G2 condition 1). The reminder answer is a module
    contract (`commitment-reminders.md`), not an OpenAPI door, so F-014's `HubUserRef` (whose `id` is
    general-personal) is not used there.
  - The background read is decided by the listed service use (DEC-F021-01, option A narrowed): it returns a title only
    for a `general` commitment, and never a description, note or link.
- **Settings**: only the hub administrator changes `commitment.reminders` (F-006 `edit` on configuration).
- **Web**: it shows what the backend returned. Buttons and move targets come from `actions`. The word "scope" is never
  shown.

Surface list and D14: `ring-fencing-residency.md`.

## Screens and the design foundation

**Source**: constitution P21; `design/design-system.md` (version 2 with theme version 3, §0; **Observed** in this
checkout). Detail: `contracts/commitment-screens-ui.md`.

- Every F-021 screen composes the shared parts of `design/design-system.md`: §8 components and §13 rules everywhere,
  the §9 list pattern for the list, the §12.1 record-page pattern for a commitment's page, and the §12.4 form pattern.
- The board, pinned groups and highlights panel are new shared parts. They are built from F-050 primitives and tokens
  only, and placed in `apps/web/src/shared/records/` so later work records (issues, F-022) reuse them.
- Every commitment card and row carries the type marker (`Card` kind `commitment`: icon and the word "Commitment") and
  the `component.strip.commitment` strip (FR-030).
- Pictures (P21; TS-35):
  - at 1440 × 900, 1024 × 768 and 390 × 844;
  - every screen in light, and the list, board and page also in dark and contrast;
  - in the named states of the UI contract;
  - compared with the design reference before G5.
- No screen restyles a shared part, and no local styling is invented.

## Threat model summary

`threat-model.md` lists the threats. The main ones are:
- a hidden commitment counted in a total, column, pinned group or Home count (TS-04, TS-19, TS-21, TS-29);
- a name probe through consulted or informed (one body; TS-10);
- a reminder to a user who may not open the commitment, or a restricted title in a reminder (TS-16);
- a close without a note or a direct API move without rights (TS-11, TS-21);
- a hard delete (TS-13);
- history tampering (RS-22; TS-05);
- the service read widening beyond the listed columns (RS-23; TS-18, after DEC-F021-01);
- a kept reply to a caller whose access changed (TS-08);
- a history note shown where the description is hidden (TS-27);
- a non-administrator changing the schedule (TS-17).

Residual risks for the security lead:
- RS-22 and RS-23 are proved on the mock only until sandbox (OI-F021-01, OI-F021-03);
- the store roles for associations (OI-F021-02) and the history note's column security (OI-F021-06);
- recipients re-decided at delivery depend on F-032 (OI-F021-07).

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: pages ≤ 3 s (95%; quick loads here, the 95% measure at the end-to-end pass, WVR-PERF-01) | Store calls: `listCommitments` ≤ 14 (≤ 34 with `role`), `getCommitmentBoard` ≤ 14 (≤ 34 with `role`), `getCommitment` ≤ 16, `getMyCommitmentsSummary` ≤ 8, `listRemovedCommitments` ≤ 4; fields limited to what the view needs; `whereIn` batches | TS-36 |
| NFR-PERF-03: search ≤ 5 s (95%) | Title match over the commitments already read; no extra store call | TS-36 |
| NFR-PERF-10 / IA-11 | Calls counted per door | TS-36 |
| NFR-INT-09: start < 5 min | No start-time work added (the reminder check runs on its schedule) | TS-02 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records mock / Dataverse | Shell and other pages | Read: F-013's "Something went wrong getting these records. Try again." Save: F-013's save messages, with the input kept and nothing half saved |
| Store times out after a change set was sent | — | F-013's "The hub could not confirm the change." + "Open the record again…" (`outcome_unknown`) |
| Store throttled | — | F-013's "The hub is busy right now…" with `Retry-After` |
| Access log | Nothing that needs a logged read or change | F-013's `log_unavailable` words |
| Reminder schedule unreadable | Every screen; no reminder is due | Nothing to users; a support alert to UST support (FR-016) |
| Backend | The shell's own pages | F-013's "The hub is not available right now…" |

## Cost, run and support impact

- **Cost model (D13)**: zero new licence and zero cloud cost, because commitments use existing Dataverse tables and
  the existing hosting. Build effort only. Cost owner: product owner.
- **Proposed class**: build is feature development; run is licence reuse and hosting (F-011). Finance confirms.
- **Support and monitoring**: backend logs carry the request id. Refusals and restricted reads go to F-006's access
  log. An unreadable schedule raises a support alert. Changes are visible in each commitment's history.
- **Rollback**:
  1. If F-032 has merged, revert its reminder reader first.
  2. Revert the F-021 merge commits, with the CRs.
  3. Run `npm run generate` to rebuild pack 2.14.0 and its seeds.

  No data migration is needed in simulated mode. The history table holds only F-021 rows. In a real store, a
  rollback would need the three regenerated statuses and the `commitment.reminders` value set back. Pack 2.14.0 holds
  them. No cloud resource or tenant change.

## Decisions and waivers

| ID | Summary | Owner | Status |
|---|---|---|---|
| ADR-F021-01 | Commitment doors over F-006 | architect | Proposed |
| ADR-F021-02 | Commitment history table | architect; compliance owner consulted | Proposed |
| ADR-F021-03 | Commitment rules package; reminders worked out, never stored | architect | Proposed |
| ADR-F021-04 | Reminder read by a listed service use | architect; security lead | Proposed; DEC-F021-01 decided (option A, narrowed); built after the owner's catalogue listing |
| ADR-F021-05 | Consulted and informed through the internal person | architect | Proposed |
| ADR-F021-06 | Removal kinds and restore for commitments | architect | Proposed |
| ADR-F021-07 | Reminder schedule as JSON in the existing setting | architect | Proposed |
| **DEC-F021-01** | List a second CON-08 service use (read-only reminder read) in the integration catalogue, or choose option B or C (R-05) | architect (catalogue owner); security lead | **Decided: option A, narrowed** (security lead, plan gate feedback 1): `title` read only where sensitivity is `general`; otherwise id, owner, due date, status and sensitivity only. **Still open: the owner edits `integration-catalogue.yaml` before G4.** FR-016's service read and TS-18 are not built or marked satisfied until then |
| DEC-F021-02 | Approve CR-F021-01 (F-005; schema change with ADRs) | architect (F-005 owner, WVR-001) | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-03 | Approve CR-F021-02 (F-006: removal for commitments, history class, schedule validator, registries) | product owner as F-006 owner; security lead | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-04 | Approve CR-F021-03 (F-014) and CR-F021-09 (F-050) | product owner | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-05 | Approve CR-F021-04: navigation item built, title "Commitments", path unchanged | product owner | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-06 | Approve CR-F021-05 (Home hero part); the "Due soon" items' trust facts are the hub's own (source "Hub", as at the reply) | product owner | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-07 | Owner rule as FR-005 is written: a user holding only SRIH Relationship Owner (no commitment edit right, **Observed**) is refused as owner; `COM-OWN-RELOWNER` is owned by a user holding Relationship Owner with Engager (as DEC-F023-03) | product owner | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-08 | The cancel reason is held in `closureNote`; no new column (A-04) | architect | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-09 | Reopen empties the note and close facts, and the history keeps them; setting the same status again is a no-op with no history row | product owner | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-10 | List order after the pinned groups: due date (default) or title; cap 1,000 with `complete: false`; input limits (20 consulted, 20 informed, 40 links, 200 history rows shown) | product owner | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-11 | Pack 2.15.0. The FR-032 names are confirmed as written, plus the two from SCH-04. C6 is the storyline C meeting nearest T−42 and A6 the storyline A interaction nearest T−90. The three stored "overdue" words are regenerated (R-16) | synthetic-data owner (product owner role) | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-12 | Approving G3 re-approves `spec.md` as changed by SCH-01 to SCH-07 | product owner | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-13 | Speed: quick checks only; the 95% measure in the end-to-end pass (WVR-PERF-01) | product owner | **Decided** by the owner as a standing rule (7 Dec 2026). The waiver file in `governance/decisions/` is a draft marked "Needs input" (**Observed**), not recorded as approved |
| DEC-F021-14 | Message wording, `commitment-screens-ui.md` | product owner | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| DEC-F021-15 | Approve CR-F021-06 (F-012, conditional), CR-F021-07 (routing and body limit), CR-F021-08 (shared owner rule) and CR-F021-10 (F-048 pack type and reconciliation) | architect; product owner | **Accepted as proposed** (owner decision, plan gate feedback 1) |
| OI-F021-01 | Sandbox: a store security role for the listed service read gives only the listed columns | architect; security lead; a person runs sandbox | Open, before the first sandbox run (after DEC-F021-01) |
| OI-F021-02 | Sandbox: a user's store role lets them associate and disassociate consulted and informed only on commitments they may edit | architect; security lead | Open, first sandbox run |
| OI-F021-03 | Sandbox: `srih_commitmenthistory` is create and read only | architect; security lead | Open, first sandbox run |
| OI-F021-04 | D14 confirmation that the surfaces and the reminder hand-off meet FS-ACC-03 and FS-ACC-04 | compliance owner; security lead | **Open**: interim default as F-051's and F-023's, not recorded as confirmed; before G7 at the latest (**Proposal**) |
| OI-F021-05 | Privacy: the owner filter and overdue are facts about commitments, not profiling (REG-003, REG-004); history and closure notes as evidence (REG-007) | compliance owner | Open, before G5 |
| OI-F021-06 | Sandbox: column security on the history `closureNote` mirrors the commitment's `description` | architect; security lead | Open, before G5 |
| OI-F021-07 | F-032's plan carries: read through `dueRemindersOn` only; re-decide recipients at delivery; mute choices; delivery state; 5 minutes (NFR-PERF-08); never widen content | product owner (F-032) | Open, at F-032 G3 |
| OI-F021-08 | E09 check that agent-written pack text is logged in the writing audit and screened. At G3 only the provision can be checked (R-16, TS-30) | reviewer | Open: provision at G3, text at G5 |
| OI-F021-09 | Proposed glossary terms (commitment, made by, owner, consulted, informed, open, closed, overdue, due soon, reminder, reminder schedule, closure note) | glossary owner | Open, G7 batch |
| OI-F021-10 | Roadmap owner updates `features.yml`: F-032 takes commitment reminders and depends on F-021 (G2 condition 5) | roadmap owner | Open, before F-032 specify |
| WVR-001 | Single approver (existing) | — | In force to 2027-03-31 |
| WVR-002 | Build-time AI writer for pack text (existing) | — | In force; FR-036 |
| WVR-PERF-01 | Long speed runs move to one end-to-end pass | product owner | Draft, "Needs input"; applied under the owner's standing decision of 7 Dec 2026 (DEC-F021-13). The recorded waiver (owner, expiry, compensating control) is pending with the owner |

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Commitment contract and doors | FR-001 to FR-031 | F-013 generic doors: read-only, no commitment rules (R-01) |
| `packages/commitment-rules` | FR-012 ("other features MUST use this rule"), FR-014, FR-016 | Rules in the BFF only: the background service cannot import them (R-03) |
| Status enum (CR) | FR-007 | Free text checked in code: the store would still accept anything |
| `dueDateSetOn` | FR-014 ("not made up") | `modifiedOn` (any edit moves it); history read per commitment (more calls) |
| `closedBy`, `closedOn` | FR-008, FR-026 (History by close date) | History read per timeline entry (more calls) |
| History table | FR-009, FR-023 | F-006 change log: class `security`, not shown |
| `removal` + restore | FR-011 | F-023's archive with no restore: fails FR-011 |
| Listed service read + check job | FR-016 | A user-token read: no user is present (R-05) |
| `Board`, `PinnedGroups`, `WorkRecordHighlights` | FR-017, FR-019 to FR-024 | Feature-local copies: issues (F-022) would copy them again |
| Home hero part registry | FR-031 | Text inside the "Due soon" card: FS 9.4 S1 puts the count in the hero line |
| `commitment-*` generator files | FR-032 to FR-036 | Hand fixtures: forbidden by the brief |
| `test:perf:commitments` script | NFR-001 | Run by hand: not repeatable |

## Requirement-to-design map

| ID | Plan section / component | Verification |
|---|---|---|
| FR-001 | `createCommitment`, `updateCommitment`; `CommitmentCreate` limits; F-006 decisions | TS-06 |
| FR-002 | `createCommitment` scope and sensitivity; F-006 | TS-06, TS-04 |
| FR-003 | `commitment-follow-up.ts`, quick action, form pre-links | TS-07 |
| FR-004 | `Idempotency-Key`, `If-Match`, change sets | TS-08 |
| FR-005 | `changeCommitmentOwner`, `mayOwnRecord` (CR-F021-08) | TS-09 |
| FR-006 | `consulted-informed.ts`, `changeConsultedAndInformed`; CR-F021-01 E | TS-10 |
| FR-007 | status enum (CR-F021-01 B); `commitment-status.ts` | TS-05, TS-11 |
| FR-008 | `changeCommitmentStatus` close and cancel rules; `closedBy`, `closedOn` | TS-11 |
| FR-009 | reopen; history table | TS-11, TS-27 |
| FR-010 | `StatusFilter`; `isOpen` | TS-12 |
| FR-011 | `removeCommitment`, `restoreCommitment`, `deleteCommitment`, `listRemovedCommitments`; CR-F021-01 D, CR-F021-02 A | TS-13 |
| FR-012 | `due-state.ts`; every view uses `dueState` | TS-14, TS-28 |
| FR-013 | setting `commitment.reminders`, validator (CR-F021-02 C) | TS-17 |
| FR-014 | `due-reminders.ts`, `dueDateSetOn` | TS-15 |
| FR-015 | recipients and content rules (`commitment-reminders.md`; G2 condition 1) | TS-16 |
| FR-016 | background check job and reader (CR-F021-06), support alert — **Open** on DEC-F021-01 | TS-17, TS-18 |
| FR-017 | `listCommitments`, `commitment-lists.ts`, `PinnedGroups` | TS-19 |
| FR-018 | role filter over visible links | TS-20 |
| FR-019 | `getCommitmentBoard`, `board-column.ts`, `Board` | TS-21 |
| FR-020 | `changeCommitmentStatus` from a move; `moveTargets`; "Move to…" menu | TS-21, TS-34 |
| FR-021 | 25 rows per column, `total`, `ColumnFilter` | TS-21 |
| FR-022 | no saved-views menu, drawer or inline edit | TS-22 |
| FR-023 | `getCommitment`, `commitment-page.ts`, `WorkRecordHighlights` | TS-23 |
| FR-024 | `madeTo` (data-model §7) | TS-23 |
| FR-025 | `addCommitmentPersonLink`, `endCommitmentPersonLink` | TS-24 |
| FR-026 | CR-F021-03, CR-F021-09; `commitment-entry-kind.ts` | TS-25 |
| FR-027 | every read door; registries; probe; canary | TS-03, TS-04 |
| FR-028 | `source` rule in `commitment-page.ts` | TS-26 |
| FR-029 | F-006 change log; history table; restricted-read log | TS-27 |
| FR-030 | "Screens and the design foundation"; tokens; type strip; pictures | TS-28, TS-35 |
| FR-031 | `getMyCommitmentsSummary`, `use-due-soon-card.tsx`, hero part (CR-F021-05), tile | TS-29 |
| FR-032 | `commitment-items.ts`, `commitment-plan.json`, CR-F021-10 | TS-30, TS-38 |
| FR-033 | `commitment-answer-key.ts` | TS-31 |
| FR-034 | UI contract messages; F-013 messages | TS-32 |
| FR-035 | served contracts, inventory, probe, contract and fault tests | TS-01, TS-02, TS-03, TS-33 |
| FR-036 | seeds, pack version, determinism, reconciliation, screening, writing audit | TS-30 |
| NFR-001 | performance config | TS-36 |
| NFR-002 | every screen | TS-34, TS-35 |
| NFR-003 | offline config; pack only | TS-37 |
| SC-001 | TS-06 | |
| SC-002 | TS-09, TS-11, TS-13, TS-27 | |
| SC-003 | TS-15, TS-16, TS-17 | |
| SC-004 | TS-14, TS-19, TS-21, TS-28 | |
| SC-005 | TS-21 | |
| SC-006 | TS-04, TS-09, TS-10 | |
| SC-007 | TS-23, TS-25, TS-29 | |
| SC-008 | TS-36 | |
| SC-009 | TS-30, TS-31 | |
| SC-010 | TS-02, TS-33 | |
| SC-011 | TS-28, TS-35 | |

## Agent context update

The Spec Kit step that updates an agent context file is **skipped**: `AGENTS.md` and `CLAUDE.md` are human-owned.

## Complexity Tracking

No constitution exception. One new service-identity use is decided (DEC-F021-01, option A narrowed) but is for the
owner to list in the catalogue before G4. It is not built before that listing, so it is not an exception taken by
this plan.

**Speed rule: WVR-PERF-01, applied under the product owner's standing decision of 7 Dec 2026.** F-021 keeps the
budgets of NFR-001 and SC-008 but runs only quick speed checks. The 95% measure over many loads is done in the
end-to-end performance pass (DEC-F021-13). **The recorded waiver (owner, expiry, compensating control) is pending with
the owner.** The waiver file is a draft marked "Needs input", so this plan relies on the standing decision, and does
not claim that no waiver is needed. Compensating control proposed: the quick checks of TS-36, the store-call budgets
per door and the 1,000-commitment cap, with the 95% measure in the end-to-end pass.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/021-commitments-and-obligations/spec.md` | G2-approved text (before SCH-01 to SCH-07) | `9c3694f2d906` |
| `governance/approvals/021-commitments-and-obligations/G2.yaml` | 2026-12-09 | `3af142271b0a` |
| `specs/021-commitments-and-obligations/reviews/spec-review.md` | Pass 1 | `baa892a67544` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | draft, "Needs input" | `a67fcde47a33` |
| `design/design-system.md` | Version 2 + theme version 3 | `0ed78b79bee8` |
| `specs/016-interaction-history/spec.md` | merged F-016 | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | merged F-016 | `5e1481453895` |
| `specs/016-interaction-history/data-model.md` | merged F-016 | `bcb85a320c3d` |
| `specs/016-interaction-history/contracts/timeline-building-block.md` | merged F-016 | `be03fd2a1346` |
| `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` | merged F-016 | `8b321ef30e59` |
| `specs/023-risk-and-escalation-register/plan.md` | merged F-023 | `41caed86347a` |
| `specs/023-risk-and-escalation-register/contracts/risk-bff.openapi.yaml` | merged F-023 | `e24640e6265a` |
| `specs/050-design-system-and-modern/implementation-notes.md` | merged F-050 (board column rule, line 71) | `a5f6748041ee` |
| `packages/canonical-model/schemas/commitment.schema.json` | merged F-005 | `3c0f2c9ad26b` |
| `packages/canonical-model/schemas/link.schema.json` | merged F-005 | `dba4ef3861ef` |
| `packages/canonical-model/schemas/person.schema.json` | merged F-005 + F-014 | `e07f79f7b310` |
| `packages/canonical-model/schemas/setting.schema.json` | merged F-005 | `ee881480877d` |
| `connectors/record-store/port.ts` | merged F-005 + F-014 + F-016 | `b585570e9845` |
| `connectors/record-store/mapping.ts` | merged | `c1d4f33b0b96` |
| `mocks/record-store/SPEC.md` | highest rule RS-21 | `19ec545cf7e8` |
| `packages/access-model/decide-action.ts` | merged F-006 + F-016 + F-023 | `d218cecf9ac0` |
| `packages/access-model/role-rights.ts` | merged F-006 | `d4737e6b37ed` |
| `services/bff/src/risks/risk-owner.ts` | merged F-023 | `aa2c1c5e6b20` |
| `services/background/src/adapters/dataverse-store-call.ts` | merged F-012 | `6c084db69633` |
| `apps/web/src/shared/records/home-card-registry.ts` | merged F-051 + F-023 | `7f3274363861` |
| `apps/web/src/shared/records/QuickLinkRow.tsx` | merged F-050 | `26c4262c2c5e` |
| `packages/navigation-catalogue/navigation-catalogue.ts` | merged F-010 | `7c93766f9559` |
| `data/synthetic/seeds/sys-006.json` | pack 2.14.0 (34 commitments, **Observed**) | `50e5817f3ad0` |
| `data/synthetic/config/pack.json` | 2.14.0, T = 2026-12-01 | `215b818992a2` |
| `data/synthetic/config/local-generation-plan.json` | Local plan | `a49a13715dcd` |
| `docs/architecture/architecture.md` | before this change | `d1ab501f4023` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/plan-template-governance.md` | governed-sdd 2.7.0 | `623b16a9509b` |
