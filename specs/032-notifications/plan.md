# Implementation Plan: Notifications

**Branch**: `sdd/F-032` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md) (G2 approved 2026-12-18 at `38f05b030ac2`; this plan changes no line of it, `checklists/spec-changes.md`)

**Input**: Feature specification from `specs/032-notifications/spec.md`. Depends on: F-017 (`features.yml`). Reuses merged
F-002, F-003, F-004, F-005, F-006, F-010, F-012, F-013, F-014, F-018, F-021, F-022, F-023, F-034, F-035 and F-043 (see
"Cross-feature dependencies").

**Labels**: **Source** (baseline or approved artefact, with ID), **Observed** (checked in this checkout on 2026-12-18),
**Proposal** (this plan's, for a person to confirm; approving G3 confirms the ones marked so), **Assumption**,
**[Confirm]** (a Microsoft interface fact a person checks before the first sandbox run). Every choice is a named decision
`DEC-F032-nn` with an owner and a gate ("Decisions and waivers"); nothing undecided is marked satisfied.

**Closed for G3 (read first)**: the G2 approval says "OI-F032-SVC-TEAMS ... must be closed." It is **closed by the base**
(**Observed** 2026-12-18): commit `19ea4778f` (product owner) changed SYS-003 `acts_as` in
`governance/semantics/integration-catalogue.yaml` to list "the notification job's send (F-032 FR-043)": a content-free
message to hub users only, only for an entry whose stored Teams allowed decision is yes, never for a restricted or
ring-fenced record, and nothing read from Teams. The plan's Teams send is exactly that and does nothing more (Access
design, "Teams"). Sandbox use stays blocked on OI-03 and OI-01.

## G2 approval conditions

| Condition (`governance/approvals/032-notifications/G2.yaml`) | Where this plan meets it | State |
|---|---|---|
| OI-F032-SVC-TEAMS closed before the plan gate | Closed by commit `19ea4778f` (SYS-003 `acts_as`, **Observed**); `checklists/open-items.md` | Met |
| The plan lists the G3 change request and ADR for the F-006 change-path hook (FR-046) | CR-F032-01, CR-F032-02 in `change-requests.md`; ADR-F032-03 | Met |
| Close the race between the stored-decision check and the Teams call with a single decision point, or state the window with a test | ADR-F032-03; `research.md` R-03; RS-49, RS-50; T-RACE-01 | Met (single decision point; one-call window stated and tested) |
| Add spec feedback 4 to the G2 pack header and section 6 when the plan pack is raised | `governance/packs/032-notifications/G3-pack.md` §6 records it; the G2 pack itself is not edited by this stage | Met in the G3 pack |
| Test values: no credential-like values | contracts and tests use `test-token-not-a-secret` style fakes only | Met |

## Summary

**Source**: FR-001 to FR-047, NFR-001 to NFR-005; FS 6.17; CON-04; Rulings 1 to 8 and the feedback 2 and 3 rulings. F-032 adds:

1. **Notification rows** in SYS-006: `srih_notification` (one row per event and recipient; the in-hub entry and the Teams
   sent record) and `srih_notificationchoice` (a user's Teams choices), with store rules RS-47 to RS-51 (ADR-F032-01).
2. **Raising, in the causing request**: one builder `notificationRowsFor` used inside F-014's owner change, F-022's
   position store action and F-023's escalation change set (ADR-F032-04); reminders raised by the job through F-021's
   listed read.
3. **The `notification-send` job** in F-012's background service, every minute: raises due reminders, then claims each
   pending row by a conditional store update (the single decision point, ADR-F032-03), applies mute choices, and sends
   through CON-04; failures are held aside under F-012's rules.
4. **CON-04** `connectors/teams/`: send one content-free activity notification to one hub user as the service, health,
   capabilities; nothing else (ADR-F032-02).
5. **The Teams mock** `mocks/teams/` on 3455, rules TM-01 to TM-07, `teams.meeting` intake (ADR-F032-05).
6. **The in-hub list**: six operations on five paths, the header control and the profile section; access decided as the viewer at
   every read.
7. **The Teams seed and answer key**: pack `2.31.0` → `2.32.0`, 25 seed files re-derived.

No email is built (FR-040). The job reads no business record (FR-043).

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` engines and devDependencies).

**Primary Dependencies**: existing pins only: tsx 4.20.6, Vitest 4.0.15, Vite 7.3.8, Playwright 1.65.1, ESLint, Prettier,
dependency-cruiser as pinned in `package.json`; React and the design-system parts already in `apps/web`. `node:https` for
HTTP; no Graph or Bot SDK. **F-032 adds no package** (P15).

**Storage**: two new SYS-006 tables through CON-08 (data-model §2, §3); settings in `srih_setting` (F-034). Mock run
state in memory (F-002). No queue, cache or copy of a business record (D12, P20).

**Testing**: Vitest unit, contract, integration, security and system suites; Playwright for the header and profile
section; F-002 `SimulatedClock` for reminder steps and retry waits; the ring-fence probe for three new doors; answer-key
driven seed tests that count their cases and fail on zero (P10). Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI runner (simulated mode). Sandbox is run by a person against the UST
simulation tenant. Never live.

**Project Type**: web application (React SPA, backend-for-frontend, background service) plus a connector, a test-only
mock and a build-time generator extension.

**Performance Goals**: delivery within 5 minutes of the event (NFR-PERF-08): the job runs every 60 seconds, so a row
waits at most 60 s plus one call (≤ 30,000 ms); all mocks ready within 5 minutes (SIM-MCK-14); attempt limit
8,000 ms < 10 s slow mode.

**Constraints**: synthetic data only; Teams receives `general` only plus the recipient id (OI-02); hub users only;
service identity only for the Teams send and the listed reads; no scope string in code while OI-01 is open
(DEC-F032-14); TLS 1.2 or higher; Australia only; no live mode.

**Scale/Scope**: 43 seeded hub users; ≤ 50 recipients per event (F-023's limit); list page ≤ 100; count reads ≤ 200 rows.

**Base pack version (FR-038)**: **Observed** `2.31.0` in `data/synthetic/config/pack.json` on the base branch
`chore/sdd-factory-setup` at `4cde90b3`. F-032 takes **2.32.0** (DEC-F032-13); the first data task re-reads the base and
takes the next minor if another feature merged first.

**Commands** (all existing, **Observed** in `package.json`; F-032 adds none):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all suites) | `npm test` |
| Browser tests | `npm run test:e2e` (the existing Playwright scripts) |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack against the catalogue | `npm run validate` |
| Start all mocks and parts | `npm run start:local` |
| Ring-fence probe | `npm run probe` |
| Play a scenario | `npm run scenario -- mocks/teams/scenarios/sample-teams-meeting.json` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |
| Secret scan | gitleaks with `.gitleaks.toml` (human-owned configuration; run in CI) |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.6.0
(`b181f3125d7d`), mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 (`06b04dc70974`) and to where
the evidence is. "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One folder per part; one mapping file; one rule builder; the spec's words for kinds, states and errors (data-model §1) | Project Structure; data-model §1 | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution (reuse rule) | No catalogue control | **Reused**: F-002 connector and mock frameworks (`GRAPH_CONNECTOR_LIMITS`, retry, breaker, filter, mode, limiter, `MockRunManager`, request log, status, seed loader); F-012 job runner, recipient guard, held-aside actions, run history; F-021 `dueRemindersOn` and its listed read; F-023 escalation recipients and `escalationEventId`; F-006 `accessOfNamedUser` + `mayOpen` and the `party-is-caller` right (F-035); F-034 `notification.default.*` and `changeSetting`; F-023 `risks.escalationContacts.<level>`; F-018 `countNewItems`; F-035 `shared/feed/*` and its 30-day window; F-017's mock self-throttle value. **Defined for the first time**: `NotificationKind` and kind words, `teamsState`, `notSentReason`, rules RS-47 to RS-51 and TM-01 to TM-07, `teamsAllowedFor`, five new settings, three probe door ids | "Simplicity check"; `research.md` | PASS at plan |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Web app → BFF → CON-08; background service → CON-04 → Teams; no direct call (NFR-INT-06); Graph names only inside `connectors/teams` | "Integration decisions"; architecture §33 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | Graph slice, BFF contract, ports, three schemas and the UI contract written before code | `contracts/` | **NOT RUN (contract lint)**: Spectral is not in `package.json` (**Observed**), so P5 is not marked passed. T-CTR-00, the **first task**, parses both OpenAPI files with F-002's `loadOpenApiContract` and compiles the three schemas. The Spectral lint needs a person: it is a G5 entry condition and is kept in the G4 pack; owner tech lead |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 | User present: every door and every raise acts as the signed-in user. **Service uses listed here**: (1) the Teams send as the notification service identity (CON-04; listed in SYS-003 `acts_as` by commit `19ea4778f`, OI-F032-SVC-TEAMS closed); (2) the notification job's SYS-006 use: read rows per RS-48, claim and record outcome per RS-49, create reminder rows per RS-47, read choices per RS-51 (OI-F032-SVC-OUTBOX); (3) the existing commitment reminder read (listed). Each refused to user tokens; F-012's catalogue check refuses a job whose words the catalogue does not list | `contracts/teams-ports.md`; `threat-model.md` S-03, S-04 | **Condition**: (2) is not yet listed in the catalogue (OI-F032-SVC-OUTBOX) and the Graph permission is not in the register (OI-01). Simulated mode only until a person closes them |
| P7 One access rule; fail closed; kept replies | GTE-RF-01 | Access decided as the causing user at raise and as the viewer at every list read; RS-48 party-only; `teamsAllowed` from `teamsAllowedFor` (unreadable setting → every scope ring-fenced); a repeated request is decided again (BFF idempotency per F-006) | `ring-fencing-residency.md`; T-RF-*, T-RULE-02 | **Condition**: simulated early warning only (CF-21); real evidence is sandbox |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | No AI writes text; fixed wording; references only in rows; DSAR procedure and notice updated (FR-047) | `privacy-assessment.md` | PASS for G3 evidence; the compliance owner decides |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location recorded; CON-04 refuses a target not recorded `Australia` (P-05) | "Processing location" | **Condition**: SYS-003 residency is a placeholder (OI-03): blocks sandbox, not simulated |
| P10 Test first, synthetic data, served when started, answer key | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails before its code; seeds generator-built; the Teams mock, the six operations and the job are served by `npm run start:local` (T-START-01); three probe doors run in `npm run probe`; seed tests read the answer key and fail on zero cases | `test-strategy.md` | PASS at plan, with one stated gap: the scope-change **route** is F-049's (**Observed** it refuses every caller), so T-HOOK-01 reaches the store action through the started backend's `AccessControlledRecords`, not a route. Recorded as DEC-F032-17, with a hand-over to F-049 (decisions table) |
| P11 Resilience and clear failure | No catalogue control | In-hub entry always; Teams failures held aside, never reported sent; unknown outcome never resent by itself; breaker | "Performance and reliability" | PASS |
| P12 Performance within budget | GTE-PERF-01 | Single deliveries per kind measured from run history; load under WVR-PERF-01 | `nfr-verification-plan.md` | **Condition**: load runs at the end-to-end pass (WVR-PERF-01); headroom at F-036 |
| P13 Accessibility | GTE-A11Y-01 | Header control and profile section: WCAG 2.1 AA, keyboard walk-through, contrast, no colour-only signs | `contracts/notification-screens-ui.md`; T-LIST-08 to T-LIST-10 | PASS at plan; evidence at G5 |
| P14 Cost is a design input | GTE-COST-01 | No new licence or charge; two small tables | `cost-model.md` | PASS |
| P15 Approved technology only | GTE-ARCH-04 | Graph and Teams `adopt`; no new package | ADR-F032-02 | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Times, scopes, wording, retention, contacts and the list link are settings | data-model §6 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` §33: context, containers, trust boundaries, eight sequences with failure paths | architecture §33 | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-04 and its mock, mock first; never deployed; live refused; certification left for a person | `connector-specifications/CON-04.md`; `mock-specifications/teams-mock.md` | PASS for simulated scope |
| P19 Nothing leaves on its own | GTE-INT-04 | Hub users only, checked three times (raise, job, connector); the hub sends only content-free prompts to its own users | T-RF-01, T-RF-06, T-CON-03 | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | Rows in Dataverse; no record content copied | ADR-F032-01 | PASS |
| P21 A screen is built when it is seen | No catalogue control | Screens: header notifications control and profile notification section. Viewports 1440×900 and 390×844; theme: the current light theme of `design/design-system.md`; states: loading, empty, unread, all read, error, capture summary shown, risk escalation fixed. Pictures from the started system compared with the design reference | `contracts/notification-screens-ui.md`; T-PIC-01 | PASS at plan; evidence at G5 |

**Post-design re-check**: no breach found; no waiver needed (no F13). Rows that are conditions, not passes: P6 (catalogue
listings and OI-01), P7 (simulated early warning), P9 (OI-03), P12 (WVR-PERF-01, F-036). One row is **not run**: P5
(contract lint). One stated gap: P10 start path for the scope-change route (DEC-F032-17).

## Cross-feature dependencies

**F-017 Outlook mail and calendar** (`features.yml` `depends_on: [F-017]`; plan `ef189b1e3dd4`, spec `75e5dc642c22`).
Consumed as patterns only, no import (`connectors-are-independent`): the Graph client pattern (`node:https`, TLS minimum,
`client-request-id`, `x-mock-token-kind`, contract validation with `x-vendor-extra: ignore`), the dedicated-mock pattern
(ADR-F017-02), the mock self-throttle value (DEC-F017-06) and the limits it reused. **Not consumed**: F-017's Decision
Q4 expected F-032 to send notification mail through CON-02. Ruling 1 reverses it: CON-02 stays read-only and F-017's
"sends nothing" tests stay unchanged (FR-040, OI-F032-EMAIL). Nothing missing from F-017.

**F-002 / F-003 / F-043** — connector and mock frameworks; generator, seed schema, answer-key shape; intake registry and
probe door registry. Extended by CR-F032-09. Nothing missing.

**F-004 / F-006** — tokens, `accessOf`, `accessOfNamedUser`, `mayOpen`, `party-is-caller`, the scope-change action.
Extended by CR-F032-02. **Needed and missing**: a sandbox token for the notification service identity (F-004 issues mock
tokens only); asked under OI-01.

**F-005** — CON-08 and the records mock. Extended by CR-F032-01.

**F-010** — header place "notifications" kept empty; `HeaderPlace` lacks it (**Observed**). CR-F032-07.

**F-012** — job runner, scheduler, recipient guard, held-aside actions, run history, catalogue `acts_as` check. CR-F032-08
adds `outcome_unknown` and fills the simulated hub-user list.

**F-013** — the started system. CR-F032-08 swaps the generic `mock-SYS-003` part for the Teams mock.

**F-014 / F-022 / F-023** — the three event sources. CR-F032-06, CR-F032-04 and CR-F032-05. F-023's escalation-event
contract asked F-032 to read event rows and re-check them at delivery; the approved spec's design replaces that
(ADR-F032-04).

**F-018** — `countNewItems` for the capture summary. Used as is.

**F-021** — `dueRemindersOn` and the listed reminder read. CR-F032-03 (consulted users, scope). **Needed and missing**:
the catalogue lists "the informed relationship" only (OI-F032-CONSULTED).

**F-034** — settings catalogue and `changeSetting`. CR-F032-07 adds five settings; the admin screen shows them (F-034's
generic settings screen).

**F-035** — `shared/feed/*` (FeedCard, RelativeTime, feed-words) for item text and layout.

**Later features that will consume F-032**: F-031 (weekly digest, FS-NOT-05), F-036 (headroom, full IT-127 run), F-049
(the scope-change route, which then reaches RS-50 with no change here).

**New shared modules named for later features**: `packages/notification-rules/` (kinds, words, `teamsAllowedFor`, event
keys), `services/bff/src/notifications/raise.ts` (`notificationRowsFor`, the one builder for event-driven rows),
`connectors/teams/` (the only way to reach SYS-003), `mocks/teams/`.

## Project Structure

### Documentation (this feature)

```text
specs/032-notifications/
├── plan.md, research.md, data-model.md, quickstart.md
├── contracts/
│   ├── teams-activity-graph.openapi.yaml   # Graph slice; CON-04 and the Teams mock read it
│   ├── notifications-bff.openapi.yaml      # 6 operations on 5 paths
│   ├── teams-ports.md                      # TeamsNotificationPort 1.0.0, raise builder, row-store port
│   ├── teams-seed.schema.json, teams-answer-key.schema.json, notification-settings.schema.json
│   └── notification-screens-ui.md
├── architecture/ADR-F032-01 … ADR-F032-05
├── change-requests.md                      # CR-F032-01 … CR-F032-09
├── connector-specifications/CON-04.md      # D11
├── mock-specifications/teams-mock.md       # D15
├── threat-model.md (D04), privacy-assessment.md (D12), ring-fencing-residency.md (D14)
├── nfr-verification-plan.md (D05), test-strategy.md (D07), cost-model.md (D13)
└── checklists/requirements.md, spec-changes.md, open-items.md
```

### Source Code (repository root)

```text
packages/notification-rules/            # NEW: kinds.ts, words.ts, teams-allowed.ts, event-keys.ts, channel-defaults.ts, wording.ts
connectors/teams/                       # NEW, CON-04: SPEC.md, port.ts, settings.ts, mapping.ts, graph-client.ts,
                                        #   vendor-errors.ts, teams-connector.ts, index.ts (the only place the mode is read)
mocks/teams/                            # NEW, test-only: SPEC.md, server.ts (HTTPS 127.0.0.1:3455), notification-store.ts,
                                        #   access-rules.ts (TM-*), faults.ts, self-throttle.ts, engine-intake.ts
                                        #   (teams.meeting), description.ts, scenarios/sample-teams-meeting.json
services/bff/src/notifications/         # NEW: raise.ts, list.ts, count.ts, choices.ts, capture-summary.ts, item-words.ts
services/bff/src/api/notification-doors.ts   # NEW: 6 operations, route table, probe adapters
services/background/src/jobs/notification-send.ts         # NEW job
services/background/src/adapters/dataverse-notification-rows.ts   # NEW (RS-48/47 calls through CON-08)
services/background/src/adapters/teams-sender.ts          # NEW (CON-04 behind the job's port)
apps/web/src/features/notifications/   # NEW: NotificationsControl.tsx, NotificationList.tsx, ProfileNotificationSection.tsx
# changed under the CRs:
packages/canonical-model, connectors/record-store, mocks/record-store (CR-F032-01); packages/access-model (CR-F032-02);
packages/commitment-rules, services/background/src/adapters/commitment-reminder-reader.ts (CR-F032-03);
services/bff/src/api/position-write-doors.ts, mocks/record-store/position-action-call.ts (CR-F032-04);
services/bff/src/risks/escalation.ts (CR-F032-05); services/bff/src/api/register-owner-doors.ts (CR-F032-06);
apps/web/src/shared/shell/header-controls.ts, Header.tsx, packages/settings-catalogue (CR-F032-07);
services/background/src/domain/job.ts, scripts/start-background-simulated.ts, scripts/local-system/* (CR-F032-08);
data/synthetic/* (CR-F032-09); mocks/ring-fence-probe/door-registry.ts; tests/security/ring-fencing-surfaces.ts
tests/{unit,contract,integration,security,system}/notifications-*.test.ts, teams-*.test.ts; tests/e2e/notifications.spec.ts
```

**Structure decision**: extend merged parts in place. Connector and mock in separate folders (FR-032, SIM-CON-10); product
code never imports `mocks/` (dependency-cruiser `product-code-never-imports-mocks`); CON-04 imports only itself and
`connectors/shared/` (`connectors-are-independent`).

## Requirement-to-design map

Test ids follow `test-strategy.md` (story family + scenario number).

| Requirement | Plan section / component | Verification |
|---|---|---|
| FR-001 | kinds and recipients (data-model §4); in-hub row always | T-REM-01, T-POS-01, T-POS-02, T-ESC-01, T-OWN-01 |
| FR-002 | `notification-send` reminder step; `dueRemindersOn` (CR-F032-03); step times setting | T-REM-01 to T-REM-10 (T-REM-09, T-REM-10 blocked by OI-F032-CONSULTED) |
| FR-003 | CR-F032-04; `raise.ts` de-duplication; no comment in any row | T-POS-01 to T-POS-03 |
| FR-004 | CR-F032-05; risk escalation fixed on; F-023 contacts setting | T-ESC-01 to T-ESC-06 |
| FR-005 | CR-F032-06 | T-OWN-01 |
| FR-006 | `capture-summary.ts` (F-018 `countNewItems` as the caller); never stored, never pushed | T-CAP-02 to T-CAP-04 |
| FR-007 | job every 60 s; `raisedOn` and `teamsSentOn`; run history event and ready times | T-REM-05, T-PERF-01 |
| FR-008 | row id UUID v5 (alternate key); RS-49 | T-REM-04, T-CON-08, T-POS-03 |
| FR-009 | hub-user check in `raise.ts`, job and CON-04; counts only | T-RF-01, T-RF-06, T-CON-03 |
| FR-010 | `accessOfNamedUser` + `mayOpen`; list read as viewer; `teamsAllowedFor`; RS-50 | T-RF-02, T-RF-08, T-RF-09, T-RF-12, T-RF-13, T-ESC-04, T-ESC-05 |
| FR-011 | Graph body schema; `NotificationItem` schema; `item-words.ts` | T-RF-03, T-RF-04 |
| FR-012 | record link opens the record page, which decides again; Teams link = list | T-RF-05 |
| FR-013 | wording settings validator; audit through `changeSetting` | T-RF-11, T-RULE-05 |
| FR-014 | `listMyNotifications`, `countMyUnreadNotifications`, read doors; security log on refusals | T-LIST-01 to T-LIST-03 |
| FR-015 | choice doors; RS-51 | T-LIST-04 to T-LIST-06, T-ESC-02 |
| FR-016 | settings (data-model §6) | T-LIST-07, T-ESC-06, T-REM-06, T-REM-07 |
| FR-017 | UI contract; design-system parts | T-LIST-08 to T-LIST-10, T-PIC-01 |
| FR-018 | CON-04 identity `service`; F-012 catalogue check | T-CON-01 |
| FR-019 | `capabilities()`; recipient check | T-CON-02, T-CON-03 |
| FR-020 | F-002 retry, timeout, breaker; shared errors | T-CON-04 to T-CON-07, T-CON-09 |
| FR-021 | stateless connector; payload-free diagnostics | T-CON-10, T-LOG-01 |
| FR-022 | `connector-specifications/CON-04.md` | Review E12 |
| FR-023 | one contract file; `mapping.ts` | T-CTR-00, T-MODE-08 |
| FR-024 | `index.ts` factory; `selectConnectorMode` | T-MODE-01, T-MODE-02 |
| FR-025 | data-class filter | T-MODE-06 |
| FR-026 | location setting (P-05) | T-MODE-03, T-MODE-11 |
| FR-027 | request id through raise, job, connector and mock log | T-MODE-05 |
| FR-028 | `SIMULATION_ONLY_REQUEST_LIMIT` limiter | T-MODE-09 |
| FR-029 | contract, fault, filter and request-id tests; sandbox parity by a person | T-CON-04 to T-CON-08, T-MODE-04 to T-MODE-06 |
| FR-030 | Teams mock (TM-01 to TM-07) | T-MCK-03, T-MCK-13, T-MCK-17, T-MCK-20 |
| FR-031 | Graph shapes; mock tokens; left-out list | T-MCK-02, T-MCK-14, T-MCK-15 |
| FR-032 | start command; separate folders; inventory | T-MCK-01, T-MCK-16, T-SEC-01 |
| FR-033 | generator extension | T-MCK-04 to T-MCK-07 |
| FR-034 | seed counts from the answer key | T-MCK-08 |
| FR-035 | class cap; plant and fixture replaced | T-MCK-10 |
| FR-036 | real-interface and seed forms; rebuild identical | T-MCK-11 |
| FR-037 | safety scan; marker | T-MCK-12 |
| FR-038 | pack 2.33.0; 25 seeds re-derived | T-MCK-18 |
| FR-039 | `teams-answer-key.ts` | T-KEY-01 to T-KEY-04 |
| FR-040 | no email: CON-02 untouched | F-017's "sends nothing" tests unchanged (T-SEND-01 of F-017) |
| FR-041 | ring-fencing pack additions | T-RF-07, T-RF-08, T-RF-13 |
| FR-042 | `teamsState` (RS-49); `outcome-unknown` held aside | T-CON-08, T-CON-11 |
| FR-043 | raise in the causing request (ADR-F032-04); job record-blind | T-RF-12, T-START-01 |
| FR-044 | `teams.meeting` intake; sample scenario | T-MCK-19 |
| FR-045 | F-012 held-aside; checks again on send-back | T-CON-06, T-CON-12 |
| FR-046 | CR-F032-01, CR-F032-02 (RS-50), CR-F032-04 to CR-F032-06 | T-HOOK-01, T-RF-13 |
| FR-047 | DSAR procedure and notice; security log on refusals | T-LIST-11, T-LIST-03 |
| NFR-001 | run history times | T-PERF-01 |
| NFR-002 | TLS ≥ 1.2 in CON-04 and the mock | T-TLS-01, T-MODE-10 |
| NFR-003 | whole suite offline | T-OFF-01 |
| NFR-004 | location setting; residency script | T-MODE-11; `check_residency.py` |
| NFR-005 | limiter; headroom at F-036 | T-MODE-09 |
| SC-001 to SC-012 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context and container deltas, trust boundaries, data flows and eight sequences (raise in the causing request, reminder
raise, send and claim, scope change during a pending send, held-aside send-back, list and count, choices, scenario-engine
meeting intake), each with its failure path: `docs/architecture/architecture.md`, section "32. F-032 notifications"
(added in this step).

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0); catalogue 2.7.0 SYS-003, SYS-006, SYS-001.

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Send a content-free notification | SYS-003 | CON-04 | background service + connector | "secret or application-only permission"; "target throttles" | Built in F-032 (`mocks/teams`) | Evo-Sim (a person) | `teams-activity-graph.openapi.yaml` | S3 |
| Write rows in the causing change | SYS-006 | CON-08 | BFF + connector | "hub access rules applied" | Yes (records mock, F-005; extended CR-F032-01) | Evo-Sim | F-005 schemas + CR-F032-01 | S1 |
| Read, claim, record outcome; create reminder rows | SYS-006 | CON-08 | background service + connector | "hub access rules applied"; "secret" (service identity) | Yes (extended) | Evo-Sim | same | S2, S3, S5 |
| Commitment reminder read | SYS-006 | CON-08 | background service + connector (listed read) | as F-021 | Yes | Evo-Sim | F-021 | S2 |
| List, count, choices as the viewer | SYS-006 | CON-08 | BFF + connector | "hub access rules applied"; "Sensitive or higher" | Yes | Evo-Sim | `notifications-bff.openapi.yaml` | S6, S7 |
| Hub-user list | SYS-001 | CON-01 (F-004) via F-012 `HubUserDirectory` | background service + connector | "hub access rules applied" | Yes (identity mock) | Evo-Sim | F-004 | S1, S3 |
| Meeting played in | scenario engine → Teams mock | — (simulation only) | intake registry | not an integration (Gov-Sim is simulated in the mock) | F-043 + F-032 | — | `EngineEvent` (F-043) | S8 |
| Notification mail | SYS-002 | CON-02 | — | — | — | — | — | Not built (Ruling 1) |

### Direct calls (NFR-INT-06)

None. The web app calls no Microsoft service in this feature.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Graph permission**: none is in `graph-permission-register.yaml` for Teams (**Observed**). The security lead adds the
least permission for the notification service identity (resource-specific consent preferred, MS-08) before any use
outside simulated mode (OI-01). No scope string is in code meanwhile (DEC-F032-14, `check_graph_scopes.py`).

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| BFF notification doors, `raise.ts` | radar backend runtime; LIC-007 | general, general-personal | Workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| Background `notification-send` job | F-012; LIC-007 | general, general-personal (recipient ids) | as above | Yes |
| CON-04 | radar backend runtime | general + recipient id, in transit only | as above | Yes |
| SYS-006 tables | catalogue SYS-006 residency (Australia, as recorded) | general, general-personal | client Dataverse | Yes |
| SYS-003 Teams (sandbox) | catalogue `residency: <confirm tenant location; must be Australia>` | general | Not recorded (OI-03) | **Not recorded**: CON-04 refuses to be enabled outside simulated mode until it is `Australia` |
| Teams mock | radar: mock services (simulation only) | synthetic | Loopback, workstation or CI | Yes (no hub data) |
| Web app header control, profile section | radar frontend | general | Browser; served from F-011's Australian hosting | Yes |
| Pack generator, seeds, answer key | F-003 | synthetic | Repository / workstation | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data (the AI flag stays No for the product) |
| Logs and diagnostics | F-002 payload-free | general | as the process | Yes |

## Access design

**Source**: FR-009 to FR-015, FR-041, FR-043, FR-046; DC-05; FS-ACC-01 to FS-ACC-05. Detail: `ring-fencing-residency.md`.

- **Raise**: as the causing user; each named recipient checked with the hub-user list, then `accessOfNamedUser` +
  `mayOpen` against the record as it is in that request; left-out recipients counted only.
- **Store**: RS-48 party-only rows; RS-51 own choices; no administrator right on either (NFR-RF-03).
- **List and count**: each row's record read as the viewer at every read; a hidden record gives no item, count or gap.
- **Store writes**: a signed-in user cannot set `recipient`, `record` or `teamsAllowed` on an entry (RS-47, DEC-F032-20):
  the caller must be `raisedBy` and may open `record`; `recipient` must be a hub user the record names (owner, informed
  or consulted); the hub works out `teamsAllowed` from the record's sensitivity and scope at creation.
- **Teams** (exactly the SYS-003 listing, commit `19ea4778f`): one content-free message (kind in words and a link to the
  recipient's in-hub list) to a hub user, only for an entry whose stored `teamsAllowed` is `yes`, never for a restricted
  or ring-fenced record, nothing read from Teams. `teamsAllowed` `no` for restricted or ring-fenced; RS-50 sets `no` on any later scope or
  sensitivity change; the claim (RS-49) is the single decision point.
- **Fail closed**: hub-user list unreadable → every recipient refused; setting unreadable → every scope ring-fenced;
  store unreadable → no list and 503, never a partial page.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Reclassification races the send (T-02) | RS-50 in the scope-change transaction; RS-49 conditional claim; one-call window | T-RACE-01 |
| Record fact leaks into Teams (I-01) | Body = kind words + fixed link; filter `general` only | T-RF-03, T-MODE-06, T-MCK-09 |
| List shows a record the viewer may no longer open (I-02) | Read as viewer at every read | T-RF-08 |
| Message to someone outside the tenant (I-05) | Hub-user check at raise, job and connector | T-CON-03, T-RF-06 |
| Job reads business records as a service (S-03) | Record-blind job; F-012 catalogue check | T-START-01 |
| Unknown outcome resent (C-01) | `outcome-unknown`, held aside, no automatic resend | T-CON-11 |
| Residual RR-01 to RR-03 | For the security lead (OI-F032-RACE, OI-01) | — |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-08 (5 minutes) | Row written at the event; job every 60 s; one call ≤ 30,000 ms | T-PERF-01, T-REM-05 |
| SIM-MCK-14 (5-minute ready) | Small seed; the F-017 process model | T-MCK-01 |
| FR-020 attempt limit | 8,000 ms (< 10 s slow mode) | T-CON-05 |
| NFR-005 (NFR-PERF-10) | Own limiter; test-only limit | T-MODE-09; headroom F-036 |
| List and count | ≤ 100 items a page; count ≤ 200 rows read | T-LIST-01 |

| Dependency down | What still works | What the user or caller is told |
|---|---|---|
| Teams throttled | Retries after `Retry-After`; then held aside | In-hub entry shown; run history `throttled` |
| Teams slow | Nothing reported sent | `timeout`; `outcome-unknown` if the request may have arrived |
| Teams down | Breaker opens 30,000 ms; items held aside; no automatic retry (F-012 FR-005) | In-hub entry shown; run history `unavailable` |
| Records store down | Event change fails as a whole (no event without rows); list 503 | The owning door's 503; the list says it could not load |
| Hub-user list down | Nothing sent (fail closed) | Run history count, reason `not-a-hub-user` |
| A mock not ready | Start fails; every started part stopped | `npm run start:local` exits 1 |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only; run cost in this build is zero, with the reason (local and CI,
  synthetic data, no tenant). No new licence or usage charge: Teams is in LIC-001 (`to_confirm`), the sandbox in LIC-009,
  hosting in LIC-007/LIC-008 (F-011), Dataverse capacity in LIC-003 (rows = events × recipients, **never deleted**: no
  deletion job is built, see OI-F032-RETENTION). Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build; no new run line.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: payload-free diagnostics per call; run history counts per run; held-aside items through
  F-012's job control; the Teams mock's status view.
- **Rollback**: revert the feature's merge commit. That removes the connector, the mock, the job, the doors, the screens,
  the rule package, the two tables and rules RS-47 to RS-51 (simulated store), the five settings definitions and the
  nine CR changes, puts back the generic `mock-SYS-003` part, and restores pack `2.31.0` and its 25 seed files (then
  `npm run generate` reproduces them). The owning doors of F-014, F-022 and F-023 return to their merged behaviour, which
  writes no notification row. No tenant, cloud resource or real store is changed in simulated mode, so nothing is
  migrated. A partial rollback (keeping the tables, removing the job) is not supported. In a real store, a person drops
  the two tables after the revert; no other table refers to them.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner
roles, and under DLG-001 the coordinator decides the product owner's gate decisions for F-032 except security, data
handling, residency and cost, which stay open items.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| Q1 to Q6, rulings on feedback 1 to 3 | Spec decisions | Product owner; security lead | G2 (2026-12-18) | **Decided**, applied |
| DEC-F032-01 / ADR-F032-01 | Rows in SYS-006, one per event and recipient; choices table | Architect | G3 | Proposed |
| DEC-F032-02 / ADR-F032-02 | Graph `sendActivityNotification`, `node:https`, content-free body | Architect | G3 | Proposed |
| DEC-F032-03 / ADR-F032-03 | Single decision point: RS-49 claim; RS-50 in the scope-change transaction; window one call ≤ 30,000 ms | Architect; security lead accepts the window (OI-F032-RACE) | G3 | Proposed |
| DEC-F032-04 / ADR-F032-04 | Raise in the causing change (F-014, F-022 action, F-023) | Architect | G3 | Proposed |
| DEC-F032-05 / ADR-F032-05 | Dedicated Teams mock on 3455 replaces `mock-SYS-003` | Tech lead | G3 | Proposed |
| DEC-F032-06 | Limits reused: 8,000 ms attempt, 30,000 ms call, 2 retries, 500 ms back-off, breaker 5 / 30,000 ms | Architect | G3 | Proposed (reuse) |
| DEC-F032-07 | P-03 mock self-throttle 30 requests per 1,000 ms, Retry-After 1 (F-017's value) | Tech lead | G3 | Proposed |
| DEC-F032-08 | F-034 defaults read as "includes Teams"; kind-to-setting map (research R-07) | Product owner | G3 | Proposed |
| DEC-F032-09 | `notification.ringFencedScopes` default `["retail-facing"]`; unreadable → all | Compliance owner | Before G5 (OI-F032-RESTRICTED) | **Proposal** |
| DEC-F032-10 | Reminders raised by the job; step times 09:00 each in the hub's configured time zone (P-07; spec A-02); null kind uses the earliest | Product owner | G3 | Proposed (P-07 accepted at G2) |
| DEC-F032-11 | In-hub list hides entries after 30 days (P-01); count reads ≤ 200. **Hiding is not deleting**: nothing is deleted by a no-user job (a deletion job would be a service use the catalogue does not list). Store retention is OI-F032-RETENTION | Compliance owner | Before sandbox | **Proposal** |
| DEC-F032-12 | Teams text = fixed kind words; in-hub wording of placeholders only (P-06) | Product owner | G3 | Proposed |
| DEC-F032-13 | Pack 2.31.0 (base `4cde90b3`) → 2.32.0; re-read the base first | Product owner (merge order) | Before implement | Proposed |
| DEC-F032-14 | No Graph scope string in code while OI-01 is open | Security lead | G3; ends with OI-01 | Proposed |
| DEC-F032-15 | [Confirm] vendor facts checked by a person | Architect (a person confirms) | Before the first sandbox run | Open |
| DEC-F032-16 | Reuse F-012 held-aside; `outcome_unknown` added (CR-F032-08); stale send-back discarded `source-record-withdrawn` | Tech lead | G3 | Proposed |
| DEC-F032-17 | P10 gap (**accepted** at plan review 1): the RS-50 hook sits in F-006's change path and is tested through the seam (T-HOOK-01, the started backend's `AccessControlledRecords`) while F-049's scope-change route refuses every caller. **Hand-over to F-049**: when F-049 opens that route, the hook must fire through it, with a test (T-HOOK-02, written by F-049) | Tech lead | G3; closes when F-049 adds the route | **Accepted** |
| DEC-F032-20 | A signed-in user cannot set `recipient`, `record` or `teamsAllowed` on an entry: RS-47 refuses a row unless `raisedBy` is the caller, the caller may open `record`, and `recipient` is a hub user the record names (owner, informed or consulted); the hub works out `teamsAllowed` from the record's sensitivity and scope at creation (data-model RS-47) | Security lead | G3 | Proposed (plan review 1, ruling 1) |
| DEC-F032-18 | Probe door ids `notifications-list`, `notifications-count`, `notification-choices` | Tech lead | G3 | Proposed |
| DEC-F032-19 | `notNotifiedCount` added to F-022 and F-014 replies (Q5) | Architect | G3 | Proposed |
| OI-F032-SVC-TEAMS | List the Teams send as a no-user service use of SYS-003 | Catalogue owner; security lead | Before G3 passes | **Closed** by commit `19ea4778f` (product owner) |
| OI-F032-RETENTION | Retention period of `srih_notification` rows. Until decided: entries are hidden from the in-hub list after the 30-day setting and nothing is deleted | Compliance owner | Before sandbox | **Open** |
| OI-F032-SVC-OUTBOX | List the notification job's SYS-006 use (RS-47 to RS-49, RS-51) | Catalogue owner; security lead | Before G4 (the job is refused at start until listed) | **Open** |
| OI-F032-CONSULTED | Add the consulted relationship to SYS-006's reminder read | Catalogue owner | Before G4 (Story 1 sc. 9, 10 not satisfied until then) | **Open** |
| OI-F032-RACE | Accept the one-call window (RR-01) | Security lead | Before G5 | **Open** |
| OI-01, OI-02, OI-03 (SYS-003 residency; sandbox stays blocked on it; on the G5 list), OI-05, OI-F032-EMAIL, OI-F032-RESTRICTED, OI-F032-SVC-CAPTURE, OI-F032-SECALERT, OI-F032-R2CARRIERS | Spec open items, unchanged | as spec | as spec | **Open** |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |
| WVR-PERF-01 | Load runs at the end-to-end pass | — | — | In force (expires at F-036 G4 or 2027-03-31) |

No new waiver is requested.

## Change requests (schema and public interface)

Nine, in `change-requests.md`: CR-F032-01 (F-005 tables, RS-47 to RS-51, scope-change action), CR-F032-02 (F-006 rights,
change path), CR-F032-03 (F-021 consulted and scope), CR-F032-04 (F-022 store action and reply), CR-F032-05 (F-023
change set), CR-F032-06 (F-014 change set and reply), CR-F032-07 (F-010 header place, F-034 settings), CR-F032-08 (F-012
enum and start, F-013 parts), CR-F032-09 (F-003 pack, F-043 intake and probe). New public interfaces:
`notifications-bff.openapi.yaml` 1.0.0, `TeamsNotificationPort` 1.0.0 (`contracts/teams-ports.md`).

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `srih_notification` | FR-008, FR-010, FR-014, FR-042, FR-043 | A store in the background service (memory-only, outside DSAR) |
| `srih_notificationchoice` | FR-015 | A setting per user (settings are administrator data) |
| `packages/notification-rules` | FR-010, FR-011, FR-013 | Rules inside each door (four copies, P3) |
| `raise.ts` builder | FR-003 to FR-005, FR-009, FR-010 | Code in each owning door (three copies) |
| `notification-send` job | FR-002, FR-007, FR-042, FR-045 | Sending inside the user's request (no retries, slow requests, IA-07) |
| CON-04 | FR-018 to FR-029 | None; CF-17 requires a connector |
| Teams mock | FR-030 to FR-032, FR-044 | Generic seeded part (no Graph shapes or rules) |
| Six operations on five paths and two screens | FR-006, FR-014, FR-015, FR-017 | None smaller |
| Generator extension | FR-033 to FR-039 | Hand-written seed (forbidden, SYN-SEED-01) |

Not added: email, a digest, a scheduled capture summary push, a bot, a chat or channel post, a cache, a queue, a new
package, a new service, an HTTP route in the background service.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/032-notifications/spec.md` | G2-approved | `38f05b030ac2` |
| `governance/approvals/032-notifications/G2.yaml` | 2026-12-18 | `dc27bc3b9287` |
| `specs/032-notifications/reviews/spec-review.md` | Pass 5 | `1df1d187247e` |
| `specs/032-notifications/review/spec-feedback-4.md` | Spec feedback 4 | `e6a9634309cd` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `docs/architecture/architecture.md` | before this change | `37f203143d53` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/decisions/agent-delegation.yaml` | DLG-001 | `3b1f14493edf` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | Approved 9 Dec 2026 | `c9a8d9e1eefe` |
| `specs/017-outlook-mail-and-calendar/plan.md` | F-017 | `ef189b1e3dd4` |
| `specs/017-outlook-mail-and-calendar/spec.md` | F-017 | `75e5dc642c22` |
| `specs/012-background-service-and-scheduled/plan.md` | F-012 | `886534b096d6` |
| `specs/021-commitments-and-obligations/contracts/commitment-reminders.md` | F-021 | `26ada414b926` |
| `specs/023-risk-and-escalation-register/contracts/escalation-event.md` | F-023 | `4159ae5aa983` |
| `specs/035-activity-feed-and-light/plan.md` | F-035 | `8c4c8ceff595` |
| `packages/settings-catalogue/definitions/notifications.ts` | F-034 | `d46b75b84922` |
| `data/synthetic/config/pack.json` | 2.31.0 | `7687aef81f64` |
| `data/synthetic/seeds/sys-003.json` | Pack 2.31.0 | `dc77c7817bd5` |
| `features.yml` | Draft backlog | `3b3e0837f49a` |
| `package.json` | Unversioned | `15049d9c6e2b` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
