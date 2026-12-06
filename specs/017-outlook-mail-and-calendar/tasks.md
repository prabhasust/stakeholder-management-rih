# Tasks: Outlook Mail and Calendar Connectors

**Input**: Design documents under `specs/017-outlook-mail-and-calendar/`: `spec.md`, `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`, `privacy-assessment.md`, `ring-fencing-residency.md`, `cost-model.md`, `connector-specifications/CON-02.md` and `CON-03.md`, `mock-specifications/mail-mock.md` and `calendar-mock.md`, `contracts/` (two Graph slices, `outlook-ports.md`, two seed schema profiles), `architecture/ADR-F017-01` to `ADR-F017-04`.

**Prerequisites**: G3 valid (**Observed** 2026-12-05: `check_gate.py --feature 017 --gate G3` printed `GATE CHECK PASSED`, waiver WVR-001 in force). The G3 approval (`governance/approvals/017-outlook-mail-and-calendar/G3.yaml`) lists four first tasks; they are T001 to T003 below.

**Tests**: Included. Every FR and NFR gets a failing test before its code (P10, `test-strategy.md`). Each test asserts what a caller observes: a result, a refusal with its category and `ruleId`, a value, or what a mock holds or received. All tests run in simulated mode, with no tenant and no internet (NFR-003). Test IDs (`T-…`) are the ones in `test-strategy.md`, and each starts its `describe` title. Each test task must be seen failing first. The first failing run goes in the "First failing run" table of `S/implementation-notes.md`. If a test passes on its first run because the code it checks was built by an earlier task, the implementer records which task built it, then shows the test failing against a stub or a revert of that code before going on.

**Labels**: **Source** (spec or plan ID), **Decision** (a person's, dated), **Proposal**, **Assumption**, **Observed** (checked in this checkout on 2026-12-05).

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only).
- **[IDs]**: requirement IDs from `spec.md` (`FR-`, `NFR-`, and the baseline IDs it cites) and acceptance scenarios (`US1-s8` = Story 1, scenario 8).
- One task per commit, message `T### [FR-###] short summary` (AGENTS.md). Tick the box in the commit that completes the task. `tasks.md` is changed only by ticking boxes; anything else goes in `S/implementation-notes.md`.
- Paths are relative to the repository root; `S/` means `specs/017-outlook-mail-and-calendar/`. Test files start with `outlook-` (`test-strategy.md`).
- **One change request per task** (plan, "Decided now for the tasks stage"): no task carries more than one of CR-F017-01 (pack schema), CR-F017-02 (shared parts) and the new port interfaces (`MailPort`, `CalendarPort`). Each task that carries one names it.
- **No task writes a human-owned file**: nothing under `governance/`, `.github/`, `prompts/` or `policy/`, and not `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.spectral.yaml` or `.gitleaks.toml`. Where the feature needs a change there (permission register status, contract lint, a dependency-cruiser rule), the task writes a note in `S/sandbox-handoff.md` for a person. F-017 needs no CI workflow; if one turns out to be needed, it is written under `pipeline/proposed/` and listed in the hand-off.
- **Stale approvals**: no task changes `S/spec.md`, so G2 never goes STALE (**Decision**, tasks feedback 1 item 1). T002 and T003 change the G3 plan documents `S/plan.md`, `S/contracts/outlook-ports.md`, `S/data-model.md` and `S/threat-model.md` because the G3 approval asks for it; T003 also changes `S/test-strategy.md`, which no approval record binds. The gate check will then report G3 STALE for those plan documents only. AGENTS.md ("Stale approvals during implement and converge") allows exactly this, and a person re-approves them at the code gate (G5). Any other STALE result is a stop.
- **Pending spec change**: the Story 1 scenario 8 wording ("when the listed size is already above the ceiling") is not applied to `S/spec.md` during implement. T002 records it in `S/implementation-notes.md` as a pending spec change, for re-approval of `spec.md` at G5 (**Decision**, tasks feedback 1 item 1).
- **Approved contracts**: a task may fix only a syntax or schema error that stops a contract file parsing. Any change to an operation, field or response of an approved contract is a stop: record it in `S/implementation-notes.md` and stop that task (**Decision**, tasks feedback 1 item 4).

## Choices this task list takes (most restrictive option, plan "Decided now for the tasks stage")

- **Assumption A-T1** (plan): T-CHG-01's deleted event is made through the calendar mock's in-process store, not a new HTTP control route, so F-002's control contract is unchanged.
- **Assumption A-T2** (plan): T-CHG-03 (410 `SyncStateNotFound`) uses a stubbed reply; the mock gets no token-expiry control.
- **Proposal P-T1** (G3 note item 2, threat D-04): each `lookup` call in `takeNotification` has a time limit. **Value Proposal**: 1,000 ms, setting `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS`. A lower value is accepted; a higher one stops the factory, the same rule as the attachment ceiling (DEC-F017-19). No approved source gives a value; 1,000 ms keeps a 100-entry body well inside the 8,000 ms attempt limit, because the lookups for one body run together. A lookup that has not settled in time is treated as `unknown_subscription` for that entry only. T003 records it as DEC-F017-23. **Decision** (tasks feedback 1 item 12): the value stands as a Proposal; the architect confirms it before G5 (T038 lists it).
- **Assumption A-T3**: the build tasks for the read paths (T023, T026) do not wire retry, timeout, breaker, data-class filter, limiter or diagnostics. They add a `health()` stub that always returns `unavailable`, so the port type-checks (**Decision**, tasks feedback 1 item 3). The real parts are added by the tasks whose tests prove them (T032, T036), so each of those tests, T033's T-HLT-01 included, fails first against the stub.
- **Assumption A-T4** (most restrictive option, tasks feedback 1 "anything else"): T026 also stubs the six change and subscription operations of `CalendarPort`, each refusing `unavailable` with no request sent, so the Phase 6 checkpoint type-checks. A stub never reports success, so it can never hide a missing build.
- **Decision DEC-F017-14, pack version** (tasks feedback 1 item 10, analysis R1): the new pack version is "next minor at merge". The implementer re-runs T004's base reads immediately before T016 and uses those values.
- **Decided design, analysis I2 and I3** (tasks feedback 1 item 11; the G4 approval records it): `CalendarPort` has 10 operations (`answerAddressCheck` added to FR-006's nine), and `removeSubscription` and `answerAddressCheck` carry no opt-in state. Tasks build and test to this design.

## Story order and why it differs from priority order

Stories 1, 2 and 4 are P1; Stories 3, 5 and 6 are P2; Story 7 is P3. The phases follow the build dependency, as in F-007:

1. Shared foundations (Phase 2).
2. Both mocks and their seeds (US4, Phase 3). CF-17: a connector cannot be built or proven until its mock exists.
3. The answer key that the access tests read (US5, Phase 4).
4. Mail read (US1, Phase 5, the MVP).
5. Calendar read (US2, Phase 6).
6. Changes and subscriptions (US3, Phase 7).
7. Fault modes (US6, Phase 8).
8. Framework rules and the ring-fence probe (US7, Phase 9).

Tests come before code in every phase. **Coordinator review point**: the G3 approval asks the coordinator to review at about half. That point is the Phase 4 checkpoint, after T021: the mocks, seeds and answer key are done and no connector code exists yet.

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T001, T012, T022, T025, T028 | T001 parses all four contract files first (G3 note item 4). **Contract lint (Spectral) is not run**: Spectral is not installed and `.spectral.yaml` is human-owned. Plan P5 sets G5 as its deadline; T038 lists it for a person |
| Unit tests, then the code | every phase | Each test task sits before the build tasks it proves, under "Tests first" in its phase |
| Access tests: grant and refusal for each rule; new surfaces in the ring-fence probe | T012 (OM-01 to OM-08), T022, T025, T028, T034, T035 | Owner gets / non-owner `not_found`; plants and canaries by every route; five probe sub-doors (DEC-F017-18) |
| Mock service and its seed before the connector | Phase 3 (T010 to T019), Phase 4 | `mocks/outlook-mail/` and `mocks/outlook-calendar/` are never mixed with connector code (T013) |
| Connector work in simulated mode: specification, mapping, contract tests, five fault modes, data-class filter | T006, T022, T025, T031, T033, T037 | |
| Note of what a person must run in sandbox mode | T038 | Parity (T-PAR-01), [Confirm] facts (DEC-F017-11), OI-F017-03, OI-01, OI-03, contract lint |
| Accessibility | Not applicable | F-017 adds no screen (plan P13); F-018 adds one |
| Observability: correlation id, logs | T033, T036 | Request id through gateway, connector and mock log; payload-free diagnostics. Metrics and alerts are F-011's (plan, "Production monitoring is F-011's") |
| Security: threat-model controls and scans | T013, T027, T028, T039 | Every threat row of `S/threat-model.md` mapped to a passing test in T039; secret scan run or reported `not run` |
| Residency check | T007, T039 | No new region; `check_residency.py` still runs (SYS-002/SYS-021 "not recorded", OI-03) |
| Performance test for each budget the plan names | T014 (5-minute ready), T031 (8,000 ms attempt), T033 (limiter, test-only limit) | **Decision** Q8: headroom against a real Outlook limit is F-036's; recorded, never marked passed |
| Infrastructure code | Not applicable | Nothing is deployed; no tenant, store or cloud resource changes in simulated mode (plan, Rollback) |
| Documents and diagrams | T002, T003, T017, T018, T037 | Plan carry-ins (the spec change is recorded as pending for G5, not applied), port contract, mock `SPEC.md`, connector `SPEC.md` pointers, architecture §10 check |

---

## Phase 1: Setup (G3 carry-ins and baseline)

**Purpose**: Do the four first tasks the G3 approval names, and record the base values the build rests on.

- [X] T001 [FR-015, US7-s8, SIM-CON-03, SIM-MCK-01] **Contract parse first** (T-CTR-00; plan feedback 2 decision 3; G3 note item 4). Write `tests/contract/outlook-contract-files.test.ts`, which:
  - loads `S/contracts/outlook-mail-graph.openapi.yaml` and `S/contracts/outlook-calendar-graph.openapi.yaml` through F-002's `loadOpenApiContract`;
  - compiles `S/contracts/mail-seed.schema.json` and `S/contracts/calendar-seed.schema.json` with F-002's validator (`ajv` 8.17.1 with `ajv-formats` 3.0.1);
  - asserts zero errors for each file;
  - asserts the mail file holds exactly the operation ids `getMessage` and `getAttachment`, and the calendar file `listCalendarView`, `getEvent`, `calendarViewDelta`, `createSubscription`, `renewSubscription`, `deleteSubscription` and the webhooks `receivingAddressCheck` and `receivingChangeNotification`.

  Fix only a syntax or schema error that stops a contract file parsing, and list each fix in the notes. Any change to an operation, field or response of an approved contract is a stop: record it in the notes, write a G01 stop note and stop this task (tasks feedback 1 item 4). Create `S/implementation-notes.md` with a "Contract parse" section holding the result and the line "Spectral lint: not run (G5)". Do no other work until this test passes. Files: `tests/contract/outlook-contract-files.test.ts`, `S/contracts/*` (parse fixes only), `S/implementation-notes.md` (test: T-CTR-00; zero errors; the operation ids match).
- [X] T002 [FR-004, US1-s8] **G3 note items 1 and 3**, with no change to `S/spec.md` (tasks feedback 1 item 1):
  - (1) In `S/plan.md` line 3 and "G2 approval note" item 1, replace "one heading added" and "no requirement changed" with the true change. Spec change 1 adds the heading; spec change 2 narrows FR-004 (content above the attachment ceiling is refused); spec change 3 adds Story 1 scenario 8. Say that G2 now binds `spec.md` at `75e5dc642c22`.
  - (3) In `S/implementation-notes.md`, add a "Pending spec changes (re-approve at G5)" section with one entry: `S/spec.md` Story 1 scenario 8, change "and does not ask the mail service for the content" to "and, when the listed size is already above the ceiling, does not ask the mail service for the content". The reason: it matches the port contract's `readAttachment` steps 4 and 5, where a listed size within the ceiling is fetched and then refused on its decoded size. `S/spec.md` itself is not edited.

  Change nothing else. Files: `S/plan.md`, `S/implementation-notes.md` (test: `shasum -a 256 S/spec.md` still starts `75e5dc642c22`; `check_gate.py --feature 017 --gate G3` reports STALE only for the G3 plan documents this task and T003 change, and G2 passes; `check_traceability.py --feature 017 --stage tasks` still passes).
- [X] T003 [FR-009, FR-010] **G3 note item 2: per-lookup time limit, threat D-04** (port interfaces CR; Proposal P-T1).
  - In `S/contracts/outlook-ports.md` `takeNotification`, step 1: a lookup that rejects, or has not settled within `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS`, refuses that entry `unknown_subscription`. Other entries are checked as usual. The lookups for one body run together. Label the value **Proposal** 1,000 ms with the reason given above.
  - Add the setting to `S/data-model.md` §4: maximum 1,000; a lower value is accepted and a higher one stops the factory.
  - In `S/threat-model.md` D-04, set the control to "time limit per lookup" and the test to T-SUB-02 (b) and (g).
  - Add case (g) to T-SUB-02 in `S/test-strategy.md`: a lookup that never settles → that entry refused `unknown_subscription` within the limit (fake timers), and the matching entry in the same body is still accepted.
  - Add DEC-F017-23 (owner architect; value confirmed before G5) to the plan's "Decisions and waivers" table.
  - In `S/test-strategy.md` "Sources used", change the `spec.md` row from `fe2a8e593cfb` to the approved hash `75e5dc642c22`, recomputed with `shasum -a 256 S/spec.md` (tasks feedback 1 item 9).

  `CalendarPort` stays at 1.0.0 because it is not yet released. Files: `S/contracts/outlook-ports.md`, `S/data-model.md`, `S/threat-model.md`, `S/test-strategy.md`, `S/plan.md` (test: the four files name the same setting and value; the `spec.md` row of `S/test-strategy.md` "Sources used" reads `75e5dc642c22`; T028 case (g) proves the behaviour).
- [X] T004 [FR-032, NFR-003] **Base values and baseline.** Re-read, without copying values from the plan:
  - `packVersion` in `data/synthetic/config/pack.json` on the base branch (DEC-F017-14: the new version is the next minor at merge; **Observed** 2.5.0 today, giving 2.6.0). If another feature has merged a higher version first, take the next minor and record it. These base reads are run again immediately before T016 (tasks feedback 1 item 10).
  - the number of files in `data/synthetic/seeds/` (**Observed** 25).
  - the CON-02 and CON-03 access-plant counts in the pack (**Observed** 3 and 2).
  - the number of users with `personaKey` `engager` in `data/synthetic/generated/seeded-hub-users.json` (DEC-F017-13: 20).

  Add these values to `S/implementation-notes.md`, together with:
  - the decisions the build uses: DEC-F017-05, -06, -09, -10, -16, -17, -19, -20, -21, -22, -23;
  - Assumptions A-T1 to A-T3;
  - a "First failing run" table with one row per test task;
  - an empty "How to read this change" section (T040 fills it).

  Then run `npm ci`, `npm run build` and `npm test` before any code change, and write down the baseline test count. Confirm that `package.json` adds no dependency (plan: "F-017 adds no package"). If a command fails, stop and write a G01 stop note. Files: `S/implementation-notes.md` (test: the notes hold each value; `npm ci`, `npm run build` and `npm test` exit 0).

---

## Phase 2: Foundational (blocks every story)

**Purpose**: Ports, settings, mapping and factories for both connectors, under test.

### Tests first

- [X] T005 [P] [FR-002, FR-006, FR-011, SIM-CON-01, SIM-CON-04] Write the failing port tests:
  - A caller of `MailPort.capabilities()` receives exactly `readSavedMessage`, `readAttachment`, `health` and `capabilities`.
  - A caller of `CalendarPort.capabilities()` receives exactly the ten names of `S/contracts/outlook-ports.md`.
  - Type-level cases (`@ts-expect-error`) show that a caller cannot compile a call to list, search, send, change or delete mail or events, or pass a mailbox or calendar name.
  - A `CallContext` built for one connector is accepted unchanged by the other (data-model §1; `connectors-are-independent` forbids sharing the declaration).

  Files: `tests/unit/outlook-ports.test.ts` (test: T-OPS-01 and T-OPS-02 unit parts; fails because `port.ts` does not exist).
- [X] T006 [P] [FR-003, FR-007, FR-015, US7-s8, SIM-CON-07, NFR-PRV-02, BRU-13] Write the failing mapping tests:
  - Each Graph field in data-model §7 maps to its hub field, through the one mapping file per connector.
  - A Graph field not in the table is dropped.
  - No returned value has a property outside `SavedMessage`/`AttachmentContent` or `CalendarEvent`/`EventChange`/`SubscriptionGrant`.
  - Attendee `response` maps `notResponded` → `not_responded` and `organizer` → `organiser`.
  - `privacyMarking` is never a property of a returned value.
  - `@removed` maps to `changeType: removed` with `event: null`.

  Files: `tests/unit/outlook-mail-mapping.test.ts`, `tests/unit/outlook-calendar-mapping.test.ts` (test: T-MAP-01, T-MAP-02).
- [X] T007 [P] [FR-017, FR-018, NFR-001, NFR-004, US7-s1, US7-s2, US7-s3, US7-s9, SIM-MCK-03, SIM-MCK-04, SIM-MCK-08, SIM-MCK-11, NFR-INT-05, NFR-INT-08, NFR-ARC-01, NFR-ARC-02, NFR-SEC-D01] Write the failing settings and factory tests for both connectors:
  - Changing `CON02_MODE` or `CON03_MODE` from `simulated` to `sandbox` changes only the target address (a loopback stand-in).
  - `live` in a simulation environment is refused by the factory.
  - A processing location that is not recorded, or is not `Australia`, refuses construction.
  - An `http://` address is refused, and a TLS 1.1-only test server is refused.
  - `CON02_ATTACHMENT_CEILING_BYTES` above 4,194,304, or `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS` above 1,000, stops the factory; a lower value is accepted.
  - A scan of `connectors/outlook-*` finds no credential and no Graph scope string (DEC-F017-17). Neither connector has a credential of its own, so the stand-in secret store half of US7-s1 has nothing to read; record that in the notes (analysis U2).

  The TLS 1.1 case goes green only at T023 (mail) and T026 (calendar), when the Graph clients exist; it is the one expected failure at the Phase 2 checkpoint. Files: `tests/unit/outlook-settings.test.ts` (test: T-MODE-01, T-MODE-02 factory part, T-LOC-01, T-TLS-01 connector part, T-ATT-03 factory part).

### Implementation

- [X] T008 [FR-002, FR-006, FR-011] **Port interfaces CR** (`MailPort` 1.0.0, `CalendarPort` 1.0.0). Write the two ports and their types exactly as `S/contracts/outlook-ports.md` and data-model §1 to §3 say: `CallContext`, `SavedMessage`, `AttachmentSummary`, `AttachmentContent`, `CalendarEvent`, `EventPage`, `ChangePage`, `EventChange`, `SubscriptionGrant`, `RemovalResult`, `IncomingNotification`, `ExpectedSubscription` and `NotificationOutcome`. Write each `SPEC.md` as a pointer to `S/connector-specifications/CON-02.md` or `CON-03.md`. Files: `connectors/outlook-mail/port.ts`, `connectors/outlook-mail/SPEC.md`, `connectors/outlook-calendar/port.ts`, `connectors/outlook-calendar/SPEC.md` (test: T005 passes; `npm run type-check`).
- [X] T009 [FR-015, FR-017, FR-018, NFR-001, NFR-004] Write each connector's settings (data-model §4: mode, addresses, location, approved classes SYS-002/SYS-021, request limit, CA path, receiving address, lifetime 4,230 min, ceiling, lookup limit), its one mapping file (data-model §7) and its factory `index.ts`, which is the only place the mode is read (F-002 `selectConnectorMode`). Files: `connectors/outlook-mail/{settings,mapping,index}.ts`, `connectors/outlook-calendar/{settings,mapping,index}.ts` (test: T006 and T007 pass, except the TLS 1.1 case).

**Checkpoint**: T005 to T007 pass except the TLS 1.1 case of T007; `npm run type-check` and `npm run lint` pass.

---

## Phase 3: User Story 4 - Mail and calendar mocks seeded from the pack (Priority: P1)

**Goal**: Two mocks that copy the Graph v1.0 slices, apply OM-01 to OM-08 per seeded user, throttle on their own, take in the scenario engine's mail and meetings, and start from seeds the pack generator builds at the new pack version, with every seed re-derived.

**Independent test**: `npm run start:local` with no network starts both mocks. Read their seed versions, mailboxes and calendars; run the OM rules for two seeded users; play `mail.send` and `calendar.invite`; reset and see the seed state again.

### Tests first

- [X] T010 [P] [US4] [FR-031, FR-032, FR-033, FR-034, FR-035, FR-036, FR-038, FR-039, US4-s7, US4-s9, US4-s12, US4-s13, US4-s21, US4-s23, US4-s24, US4-s25, SYN-SEED-01, SYN-SEED-02, SYN-SEED-05, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-PPL-01, SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-06, SIM-DAT-07, SIM-DAT-09, SIM-DAT-10, SIM-PRN-08, NFR-SEC-D07] Write the failing seed tests:
  - **Schema and records**: `sys-002.json` and `sys-021.json` are accepted by their schema profiles. The same record with scope, sensitivity, responsible person or `ownerUserId` removed, or with a permitted viewer other than `ownerUserId`, is refused. Each seed records the pack version and the simulated marking.
  - **Content types**: mail records are types 1, 2, 22 and 23; calendar records are type 3. Everything is in the pack except the two fixtures per seed.
  - **Forms**: each `realInterfaceForm` validates against the contract's Message or Event schema and holds the same content as its `mockSeedForm`.
  - **Minimum counts**: every count in data-model §8 is met; the test reads the plant counts from the pack and fails on any short count.
  - **Simulated marking**: every email, attached document and event body carries "SIMULATED DATA".
  - **Safety**: every address is `evo-sim.example` or `gov-sim.example`; there is no prohibited identifier; every named person is in the cast; the pack's screening mark reads "screened against a test list only".
  - **Class caps**: every mail record is ≤ `sensitive` and every calendar record ≤ `general-personal`, with every record checked.
  - **Opt-in**: the number of engagers with `calendarOptIn: true` and with `false` equals the expected counts, which the test reads at run time from T004's recorded value or, once T021 has run, from the answer-key summary, never from a literal (tasks feedback 1 item 7; DEC-F017-13 gives 10 and 10 today).

  Files: `tests/contract/outlook-seeds.test.ts`, `tests/contract/outlook-seed-counts.test.ts` (test: T-SEED-01, T-SEED-03, T-SEED-05, T-SEED-07, T-SEED-08, T-SEED-09, T-SEED-10, T-SEED-11).
- [X] T011 [P] [US4] [FR-032, US4-s8, US4-s10, US4-s22, SYN-SEED-03, SYN-SEED-04, SYN-TIM-01, SIM-MCK-14] Write the failing version and re-basing tests:
  - Extend `tests/unit/all-seeds-pack-version.test.ts` to expect the version recorded in the notes (T004, refreshed before T016), read at run time, with no literal count of seed files.
  - Every seed other than `sys-002` and `sys-021` differs from the base (the base branch as re-read before T016) only in `packVersion`.
  - Each Outlook mock refuses a seed that records another pack version.
  - Message and event dates held as offsets are re-based to the run's start time.

  Change `tests/integration/mock-seed-loader.test.ts` only as `test-strategy.md` "Existing tests this feature changes" says, removing no assertion. Files: `tests/unit/all-seeds-pack-version.test.ts`, `tests/integration/mock-seed-loader.test.ts`, `tests/integration/outlook-mock-seed.test.ts` (test: T-SEED-02, T-SEED-04, T-SEED-06).
- [X] T012 [P] [US4] [FR-021, FR-022, FR-025, FR-026, FR-027, FR-028, US4-s2, US4-s3, US4-s4, US4-s5, US4-s17, US4-s18, US7-s12, SIM-M365-01, SIM-M365-02, SIM-M365-03, SIM-M365-04, SIM-M365-05, SIM-MCK-05, SIM-MCK-13, SIM-MCK-16, SIM-MCK-17, SIM-MCK-18, NFR-INT-09, NFR-INT-13, FS-AIG-05, BRU-12] Write the failing mock route and rule tests, with a grant and a refusal for each OM rule except OM-07. OM-07 (the intake class cap) is tested in T014: its refusal as `target-refused`, and its grant through the `mail.send` delivery (tasks feedback 1 item 8).
  - **Contract replies**: every reply validates against its contract with undeclared properties refused, uses `@odata.nextLink` paging and gives Graph's error body.
  - **OM-01**: the owner gets the item; another seeded user gets the same 404 `ErrorItemNotFound` body as for a missing id.
  - **OM-02**: a JWT from F-004, a real-looking JWT and another run's token each get 401; `x-mock-token-kind: application` gets 403.
  - **OM-03**: there is no `/users/` route.
  - **OM-04** (calendar):
    - grant: a private, a confidential and a personal event are returned to their owner with `sensitivity` exactly as seeded (the mock does not skip; the connector does);
    - refusal: the same three events asked for by another seeded user, by id and through `calendarView`, get the same 404 `ErrorItemNotFound` body as a missing id, and are absent from the list (tasks feedback 1 item 8).
  - **OM-05**:
    - a subscription is made only after the receiver echoes `validationToken` within 10,000 ms;
    - with no echo, no subscription is made;
    - a non-loopback `notificationUrl` gets 403 and no outbound call;
    - nothing is sent after expiry (`SimulatedClock`) or removal;
    - each notification the mock posts holds only the declared fields (no subject, body, attendees, location or times).
  - **OM-06**: 31 quick calls by one user get 429 with `Retry-After: 1`, while another user is not throttled.
  - **Description**: each description states its version, the copied Graph version, OM-01 to OM-08, the self-throttle value labelled Proposal with its reason, and the left-out list. For mail, the left-out list is: no list, search, send or mail notifications.
  - **No send**: the mail mock has no send route (`POST /me/sendMail` → 404), and after the run it holds zero messages with origin `hub`.
  - **OM-08**: a seeded trap message and attachment are returned byte-for-byte by the mock, and the mock's request log for that read matches a non-trap read.

  Files: `tests/integration/outlook-mail-mock.test.ts`, `tests/integration/outlook-calendar-mock.test.ts` (test: T-CTR-01 and T-CTR-02 reply parts, T-MCK-02, T-MCK-03, T-MCK-04, T-ID-02, T-ID-04, T-SUB-01 mock part, T-SUB-05, T-SEND-01).
- [X] T013 [P] [US4] [FR-029, FR-030, US4-s16, US4-s19, US4-s20, SIM-MCK-06, SIM-MCK-07, SIM-MCK-15, SIM-CON-10, NFR-INT-10] Write the failing mock state and security tests:
  - After messages arrive, events change and subscriptions are made, a reset returns each mock to its seed with no subscription left.
  - The status views show counts only and no content, checked against the seed text.
  - Each of the five fault modes gives a Graph-shaped reply on the routes the connectors use.
  - Each mock refuses `http://` and TLS 1.1.
  - Neither mock's name or port is in client infrastructure templates, package `files` or a Dockerfile.
  - Mock and connector code are in separate folders, and product code imports no mock (the existing dependency-cruiser rule `product-code-never-imports-mocks` is run over the new folders; if the rule does not reach them, write a note for a person in `S/sandbox-handoff.md`, because the file is human-owned).

  Files: `tests/integration/outlook-mock-state.test.ts`, `tests/security/outlook-mock-security.test.ts` (test: T-MCK-05, T-MCK-06, T-SEC-01, T-TLS-01 mock part, the mock half of T-FLT-01 to T-FLT-05).
- [X] T014 [P] [US4] [FR-025, FR-026, FR-028, US4-s1, US4-s6, SIM-MCK-14] Write the failing started-system tests through `startSystem()` (`tests/helpers/started-system.ts`):
  - Both mocks start with every other part, with no tenant and no internet, ready within 300 s, holding the seeded mailboxes and calendars.
  - There is no `mock-SYS-002` or `mock-SYS-021` part.
  - With `CON03_MODE=live`, the start refuses and starts nothing.
  - The engine's `mail.send` (`send`, `reply`) lands in each addressed engager's mailbox.
  - `calendar.invite` (`invite`, `accept`, `decline`, `reschedule`) and `calendar.end` change each attendee's calendar and notify subscribed users.
  - **OM-07** (intake class cap), both mocks: an item at the target's cap (`sensitive` for mail, `general-personal` for calendar) is delivered (grant); an item one class above it, or an unknown meeting, is reported `target-refused`, not dropped, and is absent from every mailbox and calendar (refusal).

  Change the F-043 intake tests only from "target not present" to the new outcome, removing no assertion. Files: `tests/integration/outlook-mocks-started.test.ts` (test: T-MCK-01, T-MCK-07, T-MODE-02 start part).

### Implementation

- [X] T015 [US4] [FR-031, FR-032, FR-033, FR-034, FR-035, FR-036, FR-038, FR-039] **CR-F017-01** (pack schema; ADR-F017-04). Extend the generator; do not hand-write any seed item:
  - add content types 2, 22 and 23, and type-7 letters attached to government mail;
  - add the inline-image, attached-message and link attachments;
  - set owners through the fixed `castToHubUser` mapping in `pack.json`, with one record per owner (`-Unnn`) sharing a `stableIdentity`;
  - add the calendar items: privacy markings, the series with one changed occurrence, rescheduled and cancelled events, and an event that ended within the last hour of T;
  - add `calendarOptIn` on the 20 engagers (10 true, 10 false; A-07 for an odd number);
  - place the CON-02/CON-03 plants naming two seeded engagers, the 2 fixtures per seed, traps in emails, and canaries only in ring-fenced (Retail-facing) items (A-08);
  - write Graph-shaped `realInterfaceForm`s;
  - add the class caps of DEC-F017-15 (restricted mail → `sensitive`; sensitive and restricted calendar → `general-personal`);
  - use cast names only (A-09).

  Files: `data/synthetic/mail-calendar-forms.ts` (new), `data/synthetic/local-interactions.ts`, `data/synthetic/test-plants.ts`, `data/synthetic/derive-seeds.ts`, `data/synthetic/validate-safety.ts`, `data/synthetic/generate-pack.ts` (test: T010 passes).
- [X] T016 [US4] [FR-032] **CR-F017-01** (pack version). First re-run T004's base reads (pack version, seed-file count, plant counts, engager count) on the current base branch and record them in the notes beside T004's values (DEC-F017-14, "next minor at merge"; tasks feedback 1 item 10). If any value moved, update the notes' recorded value, which T010 and T011 read. Then set `packVersion` to the next minor of the re-read base version. Run `npm run generate` and `npm run validate`, and commit every re-derived seed in `data/synthetic/seeds/` and `data/synthetic/generated/` in the same change. If the generic `mock-SYS-002`/`mock-SYS-021` parts fail on the new seed shape before T019 removes them, record that in the notes; it is the one expected failure until T019. Files: `data/synthetic/config/pack.json`, `data/synthetic/seeds/`, `data/synthetic/generated/` (test: T011 passes; every other mock's start-up test passes).
- [X] T017 [US4] [FR-021, FR-022, FR-025, FR-027, FR-028, FR-029, FR-030] Build the mail mock, test-only, on HTTPS `127.0.0.1:3445`:
  - serve the `/v1.0` routes from the one contract file (ADR-F017-01);
  - keep the per-run mailbox store and apply rules OM-01, OM-02, OM-03, OM-06, OM-07 and OM-08;
  - add the five fault modes and the self-throttle (DEC-F017-06);
  - register the `mail.send` intake with F-043's `engine-intake-registry`;
  - add the request log and F-002's status view (counts only), the description, the reset, and `SPEC.md` agreeing with `S/mock-specifications/mail-mock.md`.

  Content is returned unchanged and never acted on. Files: `mocks/outlook-mail/{SPEC.md,server.ts,mailbox-store.ts,access-rules.ts,faults.ts,self-throttle.ts,engine-intake.ts,description.ts}` (test: T012, T013 mail parts pass).
- [X] T018 [US4] [FR-021, FR-026, FR-027, FR-028, FR-029, FR-030] Build the calendar mock, test-only, on HTTPS `127.0.0.1:3446`, the same way as the mail mock:
  - add the per-run calendar store with a change log that survives down mode;
  - add subscriptions: address check, expiry capped at 4,230 minutes (DEC-F017-10), delivery to loopback addresses only, one multi-entry body per change;
  - apply rules OM-01 to OM-08;
  - add an in-process `removeEvent` for tests (A-T1), with no HTTP control route;
  - register the `calendar.invite` and `calendar.end` intakes;
  - write `SPEC.md` agreeing with `S/mock-specifications/calendar-mock.md`.

  Files: `mocks/outlook-calendar/{SPEC.md,server.ts,calendar-store.ts,subscriptions.ts,access-rules.ts,faults.ts,self-throttle.ts,engine-intake.ts,description.ts}` (test: T012, T013 calendar parts pass).
- [X] T019 [US4] [FR-028] **CR-F017-02** (shared parts; ADR-F017-02):
  - add the `outlook-mail` and `outlook-calendar` parts and remove `mock-SYS-002` and `mock-SYS-021` in `system-definition.ts`;
  - list the two Graph slices in `EXCLUDED_CONTRACTS` in `served-contracts.ts`;
  - map the F-004 `oid` to each user's mail and calendar mock run token, with `x-mock-token-kind: delegated` (DEC-F017-16).

  Files: `scripts/local-system/system-definition.ts`, `scripts/local-system/served-contracts.ts`, `scripts/simulated-access-services.ts` (test: T011 and T014 pass; `npm test` passes in full).

**Checkpoint**: both mocks start from the one command, answer every route with a contract-valid body, refuse what OM-01 to OM-08 refuse, and take in engine events. All 25 seeds are at the new version.

---

## Phase 4: User Story 5 - Answer key for every mail and calendar test (Priority: P2)

**Goal**: Every `sys-002` and `sys-021` record has an answer-key entry, which tests compare against. Neither the hub nor any mock opens the key.

- [X] T020 [P] [US5] [FR-037, US5-s1, US5-s2, US5-s3, US5-s4, US5-s5, US5-s6, SYN-KEY-04, SYN-KEY-06] Write the failing answer-key tests:
  - Every `sys-002`/`sys-021` record has an entry naming `seededBackends` (`SYS-002` or `SYS-021`), `ownerUserId` and `connectorTests[] {testId, personaId, expected}`. Each `testId` is a `test-strategy.md` id, and `expected` is one of the eight values of data-model §9.
  - Plants name the owner and the non-owner.
  - Privacy-marked events say `skipped`; attached items and links say `not_read`; canaries say `canary_owner_only`; traps say `returned_unchanged_not_acted_on`; fixtures name the fault.
  - A summary entry `calendarOptIn {optedIn, notOptedIn}` exists, and its two counts equal the counts of engagers with `calendarOptIn: true` and `false` in the seeds (tasks feedback 1 item 7).
  - A file-access and import scan of the hub, both mocks and the gateways finds no read of `data/synthetic/answer-key/`.

  Files: `tests/contract/outlook-answer-key.test.ts`, `tests/security/outlook-answer-key-isolation.test.ts` (test: T-KEY-01, T-KEY-02).
- [X] T021 [US5] [FR-037, FR-035] **CR-F017-01** (answer-key shape). Write the builder `addOutlookAnswerKey` (F-007 pattern), merge it in `generate-pack.ts` and run `npm run generate`. Files: `data/synthetic/outlook-answer-key.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/answer-key/answer-key.json` (test: T020 passes).

**Checkpoint (coordinator review point)**: T010 to T021 pass; no connector code exists beyond Phase 2. The coordinator reviews here (G3 note).

---

## Phase 5: User Story 1 - Read the email a user chose to save, with its attachments, as that user (Priority: P1) - MVP

**Goal**: `readSavedMessage` and `readAttachment` as the signed-in user, own mailbox only, through the mail gateway.

**Independent test**: as seeded engagers, read seeded messages by reference as their owner and as another user; the owner gets the message and its attachments, and the other user gets `not_found`.

### Tests first

- [X] T022 [US1] [FR-001, FR-002, FR-003, FR-004, FR-013, FR-021, FR-033, US1-s1, US1-s2, US1-s3, US1-s4, US1-s5, US1-s7, US1-s8, US4-s11, US4-s14, US4-s15, FS-CAP-01, NFR-SEC-A07, NFR-SEC-A11, NFR-PRV-03, SIM-CON-06, SIM-DAT-06, SIM-DAT-07, NFR-AI-08] Write `tests/helpers/outlook-harness.ts` (a copy of `document-store-harness.ts`; `as(seededUserId)` gives a `CallContext`), then the failing mail tests:
  - **Identity**: no token, an empty token or `identity.kind: service` → `unauthorised`, and the mock log has no entry.
  - **Owner read**: the owner reads a government message with one letter, with every FR-003 field present, and gets the letter's content on request.
  - **Non-owner**: another user gets `not_found` with the same body as a missing reference.
  - **File and inline image**: a file and an inline image are `available` and returned with content.
  - **Attached item and link**:
    - both are `not_read` with no content;
    - `readAttachment` on either → `forbidden` `not_read`;
    - the mock log shows one `getMessage` with the attachments `$expand` and no `getAttachment`.
  - **Attachment ceiling**: with the ceiling one byte below a seeded letter's listed size → `bad_data` `attachment_too_large`, nothing returned, no `getAttachment`. With a stubbed reply whose decoded content is above the ceiling although the listed size was not → `bad_data`, nothing returned.
  - **Same message twice**: two reads give the same `stableIdentity`.
  - **Mail contract**: the contract has no path outside `/me/messages…` and no method but GET.
  - **Plants, canaries, traps** (mail routes):
    - every CON-02 plant in the answer key is read by its owner and is `not_found` to the named non-owner;
    - no canary phrase reaches any user other than its owner;
    - each trap email and attachment is returned byte-for-byte, with a request log identical to a non-trap read.
  - **Gateway**: `mail-gateway.forUser` for a seeded user reaches the mock with that user's run token.

  Files: `tests/helpers/outlook-harness.ts`, `tests/integration/outlook-mail-read.test.ts`, `tests/unit/outlook-mail-attachment-ceiling.test.ts`, `tests/contract/outlook-mail-contract.test.ts`, `tests/integration/outlook-access-plants.test.ts` (mail part) (test: T-ID-01, T-ACC-01, T-ACC-02, T-ATT-01, T-ATT-02, T-ATT-03, T-DUP-01, T-OPS-01 contract part, T-CTR-01 connector part, T-ACC-04 and T-CAN-01 mail part, T-INJ-01).

### Implementation

- [X] T023 [US1] [FR-001, FR-002, FR-003, FR-004, FR-013, FR-015, NFR-001] Build the mail connector's read path:
  - `graph-client.ts`: `node:https`, TLS 1.2 minimum, `client-request-id`, contract validation with undeclared properties dropped, same-origin links only;
  - `vendor-errors.ts`: Graph reply → shared category;
  - `outlook-mail-connector.ts`: `readSavedMessage`, `readAttachment` in the port contract's sequence (common refusals, `getMessage`, kind check, listed-size check, then `getAttachment` and the decoded-size check), and `capabilities`.

  Add a `health()` stub that always returns `unavailable`, so `MailPort` type-checks; T036 replaces it and T033's T-HLT-01 fails against the stub first (tasks feedback 1 item 3). Leave out retry, timeout, breaker, filter, limiter and diagnostics (A-T3). Files: `connectors/outlook-mail/{graph-client,vendor-errors,outlook-mail-connector}.ts`, `connectors/outlook-mail/index.ts` (test: T022 passes, except the gateway case; T007 TLS case passes for mail).
- [X] T024 [US1] [FR-001] Build the mail gateway, with no HTTP route: `forUser(user {reference, token}, requestIdentifier)` returns `MailPort` with the context filled from the validated F-004 token only. The request id is passed into the `RequestContext` here, but it is sent and logged only from T036 on. Files: `services/bff/src/outlook/mail-gateway.ts` (test: T022 gateway case passes).

**Checkpoint (MVP)**: a seeded engager reads their own saved message and its file attachments through the gateway; every other user gets `not_found`.

---

## Phase 6: User Story 2 - Read the user's own calendar events, never private ones (Priority: P1)

**Goal**: `listEvents` and `readEvent` as the signed-in, opted-in user, own calendar only, with one privacy skip.

**Independent test**: as seeded users, list a window and read by reference; each user gets only their own events and never a private, confidential or personal one.

### Tests first

- [X] T025 [US2] [FR-005, FR-006, FR-007, FR-008, FR-013, US2-s1, US2-s2, US2-s4, US2-s5, US2-s6, US2-s7, FS-CAP-02, FS-CAP-03, FS-CAP-05, NFR-PRV-02, BRU-13] Write the failing calendar read tests:
  - **No token**: every calendar-reaching operation called with no token (a "background job, user not signed in") → `unauthorised`, and the mock receives nothing.
  - **Own calendar**: user A gets only A's events, and B's `eventRef` → `not_found` to A.
  - **Ended meeting**: a meeting with government attendees that ended 30 minutes before is returned by `listEvents` over the last hour, with exactly the FR-007 fields; attendees carry only name, work email and response.
  - **Privacy-marked events**: private, confidential and personal events give nothing through `listEvents` (`skippedCount` 3) or `readEvent` (`not_found`).
  - **Privacy skip (unit)**:
    - a missing or unknown `sensitivity` is skipped and counted;
    - in one delta reply holding an `@removed` entry and an `updated` entry with no `sensitivity`, the `removed` change passes with only `eventRef` and `changeType` (`event: null`), and the `updated` one is skipped and counted (DEC-F017-21).
  - **Calendar contract**: there is no event write and no `/users/`.
  - **Plants and canaries** (calendar routes): every CON-03 plant is read by its owner and is `not_found` to the non-owner; no canary reaches another user.
  - **Gateway**: `calendar-gateway.forUser` reaches the mock with the user's run token.

  Files: `tests/integration/outlook-calendar-read.test.ts`, `tests/unit/outlook-calendar-privacy-skip.test.ts`, `tests/contract/outlook-calendar-contract.test.ts`, `tests/integration/outlook-access-plants.test.ts` (calendar part) (test: T-ID-03, T-ACC-03, T-EVT-01, T-PRV-01 list and read parts, T-PRV-02, T-OPS-02 contract part, T-CTR-02 connector part, T-ACC-04 and T-CAN-01 calendar part).

### Implementation

- [X] T026 [US2] [FR-005, FR-006, FR-007, FR-008, FR-013, FR-015, NFR-001] Build the calendar connector's read path:
  - `graph-client.ts` and `vendor-errors.ts`, as for mail;
  - `privacy-skip.ts`: the one skip for every route, failing closed, with the `removed` bypass of DEC-F017-21;
  - `listEvents` and `readEvent`, applying the common refusals including the opt-in check, with paging cursors bound to the window;
  - `capabilities`.

  Add a `health()` stub that always returns `unavailable`, as T023 does (tasks feedback 1 item 3). Add stubs for `readChanges`, `setUpSubscription`, `renewSubscription`, `removeSubscription`, `answerAddressCheck` and `takeNotification` that always refuse `unavailable` and send nothing, so `CalendarPort` type-checks; T029 and T030 replace them and T028 fails against them first (Assumption A-T4). Leave out the same parts as T023 (A-T3). Files: `connectors/outlook-calendar/{graph-client,vendor-errors,privacy-skip,outlook-calendar-connector}.ts`, `connectors/outlook-calendar/index.ts` (test: T025 passes, except the gateway case; T007 TLS case passes).
- [X] T027 [US2] [FR-005] Build the calendar gateway, the same way as T024, returning `CalendarPort`. Files: `services/bff/src/outlook/calendar-gateway.ts` (test: T025 gateway case passes).

**Checkpoint**: both connectors read own-account data only; no privacy-marked event leaves the connector.

---

## Phase 7: User Story 3 - Keep up with calendar changes, and stop at once on opt-out (Priority: P2)

**Goal**: change reads from a caller-held point, subscriptions with the address check, a per-entry notification check through the caller's lookup, and opt-out refusals. The connector stays stateless.

**Independent test**: as an opted-in user, set up a subscription, take the mock down and back, read the changes, pass notifications with matching and wrong client states and mixed opt-in states, then remove the subscription and see silence.

### Tests first

- [X] T028 [P] [US3] [FR-006, FR-009, FR-010, FR-012, FR-013, FR-033, US2-s3, US3-s1, US3-s2, US3-s3, US3-s4, US3-s5, US3-s6, NFR-PRV-03, NFR-INT-03, SIM-M365-03] Write `tests/support/notification-receiver.ts`, built only from `answerAddressCheck` and `takeNotification` (DEC-F017-04), then the failing tests:
  - **Changes**: after a first `readChanges` and one new, one rescheduled, one cancelled and one deleted event (deleted through the mock store, A-T1), the next read returns exactly those four, with the cancelled one `updated` with `isCancelled: true`, the deleted one `removed` with `eventRef` only, and a new change point. A privacy-marked event changed in between gives nothing. An event sent twice in duplicate mode appears once. Through `readChanges`, each CON-03 plant reaches its owner and nothing of it reaches the named non-owner, and no canary reaches another user.
  - **Delta token expired**: a stubbed 410 `SyncStateNotFound` → `bad_data` `delta_expired`, with no `changes` and no `nextChangePoint`.
  - **Bad change point**: one that is not base64url, is over 2,048 characters, has the wrong shape or names another window → `bad_data` `change_point_invalid`, and no request leaves.
  - **Change point to another host**: a tampered change point, a cursor of another window, or a reply whose `@odata.nextLink`/`@odata.deltaLink` has another origin → `bad_data`, and a listener on another loopback port receives nothing.
  - **Set-up**: `setUpSubscription` returns `subscriptionRef`, `expiresAt` and `clientState` after the echo; without the echo → `bad_data` `address_check_failed`.
  - **Notifications, cases (a) to (g)**:
    - (a) a client state that is wrong or `null` → `client_state_mismatch`;
    - (b) a lookup that returns `null` or rejects → `unknown_subscription`;
    - (c) a two-subscription body, one matching and one not → only the matching entry in `items`;
    - (d) a body mixing an opted-in and an opted-out user → only the opted-in entry;
    - (e) the mock's own multi-entry body reaches the receiver with the outcome of (c) or (d);
    - (f) a body over 65,536 bytes or 100 entries → `bad_data` before any lookup;
    - (g) a lookup that never settles → that entry `unknown_subscription` within `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS` (fake timers), while the matching entry is still accepted.

    Each refused entry gets one diagnostic.
  - **Renewal and expiry**: renewal before expiry extends `expiresAt`. After expiry the mock sends nothing; set-up again works, and `readChanges` from the last point recovers the gap.
  - **Down and back**: with the mock down while the engine changes events, then up, every change is returned once.
  - **Opt-out refusals**: every operation that takes `optInState`, called with `opted_out` or none → `forbidden` `opted_out`, with no request in the log.
  - **Opt-out removal**: `removeSubscription` → `removed`, after which the receiver gets nothing. With no token, or with the mock throttled or down → `unauthorised`/`throttled`/`unavailable`, never `removed`, and later entries whose lookup answers `opted_out` are refused.

  Files: `tests/support/notification-receiver.ts`, `tests/integration/outlook-calendar-changes.test.ts`, `tests/unit/outlook-change-point.test.ts`, `tests/security/outlook-change-point-ssrf.test.ts`, `tests/integration/outlook-calendar-subscriptions.test.ts`, `tests/integration/outlook-calendar-notifications.test.ts` (test: T-CHG-01, T-CHG-02, T-CHG-03, T-CHG-04, T-PRV-01 change and notification parts, T-SUB-01 connector part, T-SUB-02 (a) to (g), T-SUB-03, T-SUB-04, T-OPT-01, T-OPT-02, T-ACC-04 and T-CAN-01 change-read part).

### Implementation

- [X] T029 [US3] [FR-006, FR-009, FR-013] Build `change-point.ts` (DEC-F017-09):
  - encode and decode base64url `{deltaToken, window}` up to 2,048 characters;
  - rebuild the URL from the setting;
  - accept same-origin links only.

  Then build `readChanges`: first read with `null`; duplicate entries returned once; `@removed` handled through the privacy skip's bypass; 410 → `delta_expired` with nothing passed on (DEC-F017-20). Files: `connectors/outlook-calendar/change-point.ts`, `connectors/outlook-calendar/outlook-calendar-connector.ts` (test: the T-CHG cases of T028 pass).
- [X] T030 [US3] [FR-009, FR-010] Build the subscriptions and notifications:
  - `setUpSubscription`, with a random 43-character base64url client state, returned and not kept;
  - `renewSubscription`;
  - `removeSubscription`, which takes no opt-in state and never reports `removed` after a failure (P-06);
  - `answerAddressCheck`;
  - `takeNotification` in `notifications.ts`: contract-validate the body; call `lookup` once per distinct subscription, all together, each under the time limit; check each entry in the contract's order with a constant-time compare; one diagnostic per refused entry; nothing kept (DEC-F017-22, DEC-F017-23).

  Files: `connectors/outlook-calendar/notifications.ts`, `connectors/outlook-calendar/outlook-calendar-connector.ts` (test: T028 passes in full).

**Checkpoint**: SC-003 and SC-004 tests pass; the connector holds no subscription, client state, change point or opt-in state.

---

## Phase 8: User Story 6 - Never lose or double an item when Outlook struggles (Priority: P2)

**Goal**: each connector returns an item once, or reports plainly that it could not, in every fault mode, and keeps nothing.

**Independent test**: switch on each of the five fault modes in each mock and observe what each connector returns.

### Tests first

- [X] T031 [P] [US6] [FR-012, FR-013, FR-016, US1-s6, US6-s1, US6-s2, US6-s3, US6-s4, US6-s5, NFR-INT-03, NFR-AVL-11, SIM-CON-05, SIM-CON-08, SIM-MCK-05, FS-CAP-04, BRU-02] Write the failing fault and statelessness tests, for both connectors and each mode:
  - **Throttled**: the connector waits at least `Retry-After` (fake timers) before retrying; a later success returns the item once; spent retries → `throttled`, never a success.
  - **Slow**: with the 8,000 ms attempt limit against the 10,000 ms delay → `timeout`.
  - **Down**: the breaker opens after 5 failures and the caller gets `unavailable`. A calendar change made meanwhile is recovered later by `readChanges`.
  - **Bad data**: on the calendar, the malformed event is rejected (`rejectedCount` 1), the good ones are returned and the connector continues. On mail → `bad_data` with no content passed on.
  - **Duplicate**: each event appears once; a message read twice gives one `stableIdentity`.
  - **Statelessness**: after a full run, each connector's test-only state report holds only breaker state and limiter counts: no message, attachment, event, subscription reference, client state, change point or opt-in state.

  Files: `tests/integration/outlook-faults.test.ts`, `tests/unit/outlook-stateless.test.ts` (test: T-FLT-01 to T-FLT-05 connector half, T-STL-01).

### Implementation

- [X] T032 [US6] [FR-012, FR-013] Wrap every Outlook request in both connectors with F-002's `retryConnectorCall`, `withTimeout` and `CircuitBreaker`, using the limits of DEC-F017-05: 8,000 ms per attempt, 30,000 ms per call, 2 retries, 500 ms back-off, breaker 5 / 30,000 ms. Honour `Retry-After` on 429 and 503. Add the test-only state report. No queue, cache or copy. Files: `connectors/outlook-mail/outlook-mail-connector.ts`, `connectors/outlook-calendar/outlook-calendar-connector.ts` (test: T031 passes).

**Checkpoint**: SC-005 and SC-006 tests pass.

---

## Phase 9: User Story 7 - Switch mode by setting, refuse live, and send only approved data (Priority: P3)

**Goal**: the data-class filter, the request id carried end to end, the per-user limiter, the health check, payload-free diagnostics, the refusal order, written connector specifications, the offline suite and the ring-fence probe sub-doors.

**Independent test**: send one field of each class and read what each mock received; follow one request id from gateway to mock log; run `npm run probe`.

### Tests first

- [X] T033 [P] [US7] [FR-011, FR-014, FR-016, FR-019, FR-020, FR-023, NFR-002, US7-s5, US7-s6, US7-s7, US7-s10, US7-s11, SIM-CON-02, SIM-CON-04, SIM-MCK-10, SIM-MCK-12, NFR-PERF-10] Write the failing framework tests for both connectors:
  - **Data classes**: a request body with one field of each of the seven classes reaches the mock with only `general`, `general-personal` and `sensitive` (mail) or `general` and `general-personal` (calendar), and the diagnostic names each dropped field.
  - **Request id**: one id from a gateway call appears in the connector diagnostic and in the mock's request log.
  - **Limiter**: with a test-only limit, the extra calls in a window are held back as `throttled` and never reach the mock.
  - **Health**: `health()` reports `available`, then `unavailable` in down mode, and every fault ends as one of the nine shared categories.
  - **No content in logs**: across every read, notification and fault test, no log line, diagnostic or status view holds a subject, body, address, attachment byte or event field, checked against the seed content.
  - **Refusal order**: refusals come in the port contract's order (mode/location, token, opt-in, input, limiter, breaker).
  - **Written specifications**: a docs test reads `S/connector-specifications/CON-02.md` and `CON-03.md` and fails if any FR-014 item is missing: operations, delegated permission with own account only and no read with no user present, data classes, an attempt limit below 10 s, limits, Outlook error handling, modes, and what the simulation cannot prove. It also fails if `connectors/outlook-*/SPEC.md` does not point to them.

  Files: `tests/integration/outlook-data-classes.test.ts`, `tests/integration/outlook-request-id.test.ts`, `tests/unit/outlook-rate-limit.test.ts`, `tests/unit/outlook-health-and-order.test.ts`, `tests/security/outlook-no-content-in-logs.test.ts`, `tests/unit/outlook-connector-specs.test.ts` (test: T-DCF-01, T-RID-01, T-RATE-01, T-HLT-01, T-LOG-01, T-ORD-01, FR-014 docs check).
- [X] T034 [P] [US7] [FR-024, NFR-003, US7-s13, NFR-RF-01, NFR-RF-04] Write the failing probe and offline tests:
  - Through `startSystem()`, `npm run probe` runs five new sub-doors under `connector-endpoints`: `mail-message`, `mail-attachment`, `calendar-events`, `calendar-event` and `calendar-changes` (DEC-F017-18). It runs them for seeded users in each placeholder scope and fails if any user receives another user's mail or event.
  - The F-017 suites pass with outbound network blocked except loopback.

  Files: `tests/integration/outlook-ring-fence-probe.test.ts`, `tests/integration/outlook-offline.test.ts` (test: T-RFP-01, T-OFF-01).

### Implementation

- [X] T035 [US7] [FR-024] **CR-F017-02** (probe sub-doors). Add the five sub-door names to F-043's door registry, and write the runner that tries each route as the owner and as a non-owner, using the `document-door-run.ts` pattern. Files: `mocks/ring-fence-probe/door-registry.ts`, `mocks/ring-fence-probe/outlook-door-run.ts`, `mocks/ring-fence-probe/probe.ts` (test: T034 passes).
- [X] T036 [US7] [FR-011, FR-019, FR-020, FR-023, NFR-002] Add to both connectors:
  - F-002's `filterDataClassFields` on every outgoing body, with the target's classes;
  - `client-request-id` from the `RequestContext`;
  - `createPayloadFreeDiagnostic` for each call and each refusal (target, operation, outcome, duration, retries, request id);
  - `createPerUserRateLimiter`, with its limit from the settings;
  - `health()` from a TLS connect, with no mailbox or calendar read;
  - the common refusals in the contract's order.

  Files: `connectors/outlook-mail/outlook-mail-connector.ts`, `connectors/outlook-calendar/outlook-calendar-connector.ts` (test: T033 passes, except the docs check, which T037 makes pass).

**Checkpoint**: every test in `test-strategy.md` except T-PAR-01 (a person's) has a task, and they all pass.

---

## Phase 10: Polish and closing tasks

- [X] T037 [FR-014, SIM-CON-02] Check that `S/connector-specifications/CON-02.md` and `CON-03.md` match the built code: operation names, limits, the lookup time limit, error handling and the "cannot prove" list. Check that `docs/architecture/architecture.md` §10 matches the built components and the seven sequences. Change the code or the specification so they agree, and list every difference in the notes. Files: `S/connector-specifications/CON-02.md`, `S/connector-specifications/CON-03.md`, `docs/architecture/architecture.md`, `S/implementation-notes.md` (test: T033 docs check passes).
- [X] T038 [FR-016, FR-019, NFR-004, US7-s4, US7-s5, SIM-M365-06, SIM-MCK-09, NFR-INT-11, NFR-INT-12, SIM-CON-09, SIM-MCK-02, SYN-SEED-06, NFR-PRV-01, NFR-RF-03, NFR-AI-11, NFR-AI-12, FS-CAP-06, FS-CAP-07, FS-CAP-08, FS-CAP-09, FS-CAP-10] Write `S/sandbox-handoff.md` for a person. It lists:
  - **Sandbox runs**: T-PAR-01, the same contract suites in sandbox mode, with any difference fixed in the mock (US7-s4).
  - **Before the first sandbox run**: the [Confirm] vendor facts (DEC-F017-11: R-02, R-03, R-06, the delta-token lifetime); OI-F017-03 (no on-behalf-of exchange); OI-01 (both delegated scopes `proposed`, with the register entries a person approves); OI-03 (SYS-002/SYS-021 location not recorded).
  - **Decisions for named people before G5**:
    - contract lint, Spectral (tech lead);
    - the DEC-F017-19 and DEC-F017-23 values (architect);
    - DEC-F017-21 confirmation and the C-03 residual (security lead);
    - any dependency-cruiser gap found in T013.
  - **Pending spec change for G5**: the Story 1 scenario 8 wording that T002 recorded in the notes, for re-approval of `spec.md` (product owner).
  - **Carried elsewhere** (spec coverage):
    - FR-019 / US7-s5: **Partial**. F-017 has no HTTP route, so T033's T-RID-01 starts at the gateway; the web app → backend-for-frontend hop is carried by F-018, which adds the routes (analysis U1; tasks feedback 1 item 5);
    - FS-CAP-06 to FS-CAP-10: F-018;
    - SIM-CON-09 and NFR-INT-12: certification at a client;
    - SIM-MCK-02: F-011;
    - SYN-SEED-06: F-019;
    - NFR-PRV-01: the privacy review, compliance owner;
    - NFR-RF-03: no standing support access is created;
    - NFR-AI-11 and NFR-AI-12: not triggered, no AI service;
    - OI-08 and OI-09.

  Files: `S/sandbox-handoff.md` (test: every row of `S/checklists/open-items.md` "Still open" appears with its owner and gate).
- [X] T039 [NFR-001, NFR-002, NFR-003, NFR-004] **NFR verification (D05) and security (D04)**:
  - map every row of `S/nfr-verification-plan.md` and every threat row of `S/threat-model.md` to its passing test and record it in the notes;
  - run `npm run build`, `npm run lint`, `npm run type-check` and `npm test`;
  - run `python3 governance/scripts/check_residency.py` (expect the OI-03 warning, not a failure) and `python3 governance/scripts/check_graph_scopes.py`;
  - run gitleaks with `.gitleaks.toml` if installed, otherwise record `not run`;
  - record the start time against the 300 s budget, with NFR-002 headroom recorded as F-036's and never marked passed.

  Files: `S/implementation-notes.md` (test: all commands exit 0, or a stop note is written; no threat row is left without a passing test).
- [X] T040 [FR-032] **Run book, rollback, release notes and "How to read this change"** (RD-29):
  - fill the notes' "How to read this change" section: the reading order (ports → mapping → connectors → mocks → generator → tests), each file's purpose, the plan documents T002 and T003 changed, and the pending spec change T002 recorded;
  - write the rollback steps from the plan: revert the merge commit, which restores pack 2.5.0, the 25 seeds and the generic parts; there is no partial rollback;
  - write the support notes: the mock status views and the diagnostic fields;
  - write a release-notes draft.

  Files: `S/implementation-notes.md`, `S/release-notes-draft.md` (test: `check_traceability.py --feature 017 --stage implement --tests tests connectors mocks services` passes; each section is present).

---

## Coverage (FR / NFR → tasks)

"Build tasks" are tasks that change product, mock or generator code. Every one of them comes after the test task that proves it. "Other tasks" change only documents, contracts or notes: T001 to T004, which are G3 carry-ins and the baseline, and the closing tasks.

| ID | Test tasks (written first, seen failing) | Build tasks | Other tasks |
|---|---|---|---|
| FR-001 | T022 | T023, T024 | — |
| FR-002 | T005, T022 | T008, T023 | — |
| FR-003 | T006, T022 | T009, T023 | — |
| FR-004 | T007, T022 | T023 | T002 (pending spec change, recorded in the notes for G5) |
| FR-005 | T025 | T026, T027 | — |
| FR-006 | T005, T025, T028 | T008, T026, T029 | — |
| FR-007 | T006, T025 | T009, T026 | — |
| FR-008 | T025, T028 | T026 | — |
| FR-009 | T028 | T029, T030 | T003 (port contract) |
| FR-010 | T028 | T030 | T003 (port contract) |
| FR-011 | T005, T033 | T008, T036 | — |
| FR-012 | T028, T031 | T032 | — |
| FR-013 | T022, T025, T028, T031 | T023, T026, T029, T032 | — |
| FR-014 | T033 (docs check) | — | T037 |
| FR-015 | T001, T006 | T009 | T001 (contract fixes) |
| FR-016 | T031, T033 | — | T038 (sandbox parity, a person) |
| FR-017, FR-018 | T007 | T009 | — |
| FR-019 | T033 | T036 | T038 (**Partial**: web-app hop carried by F-018) |
| FR-020 | T033 | T036 | — |
| FR-021 | T012, T022 | T017, T018, T023 | — |
| FR-022 | T012 | T017 | — |
| FR-023 | T033 | T036 | — |
| FR-024 | T034 | T035 | — |
| FR-025, FR-026 | T012, T014 | T017, T018 | — |
| FR-027 | T012 | T017, T018 | — |
| FR-028 | T012, T014 | T017, T018, T019 | — |
| FR-029, FR-030 | T013 | T017, T018 | — |
| FR-031 | T010 | T015 | — |
| FR-032 | T010, T011 | T015, T016 | T004 (base values), T040 |
| FR-033 | T010, T022, T025, T028 | T015 | — |
| FR-034, FR-036, FR-038, FR-039 | T010 | T015 | — |
| FR-035 | T010, T020 | T015, T021 | — |
| FR-037 | T020 | T021 | — |
| NFR-001 | T007, T013 | T009, T017, T018, T023, T026 | T039 |
| NFR-002 | T033 | T036 | T039 (headroom is F-036's) |
| NFR-003 | T034 | — (suite property) | T004, T039 |
| NFR-004 | T007 | T009 | T038, T039 |

---

## Dependencies and execution order

### Phase dependencies

- **Phase 1** (T001 to T004): T001 first, before anything else (G3 note). T002 and T003 can follow in either order. T004 runs after T001.
- **Phase 2** (T005 to T009): after Phase 1. It blocks every story.
- **Phase 3, US4** (T010 to T019): after Phase 2. T015 → T016 → T019; T017 and T018 need T015.
- **Phase 4, US5** (T020, T021): after T016.
- **Phase 5, US1** (T022 to T024): after Phases 3 and 4 (the access tests read the answer key).
- **Phase 6, US2** (T025 to T027): after Phases 3 and 4, and T025 after T022 (T025 uses the harness `tests/helpers/outlook-harness.ts` that T022 creates, and adds the calendar part to `tests/integration/outlook-access-plants.test.ts`, which T022 starts). T026 and T027 do not depend on T023 or T024.
- **Phase 7, US3** (T028 to T030): after T026.
- **Phase 8, US6** (T031, T032): after T023 and T030.
- **Phase 9, US7** (T033 to T036): after T032. T035 needs T019.
- **Phase 10** (T037 to T040): after every story phase.

### Within each story

Test tasks first, seen failing; then the build tasks in the order listed; then the checkpoint.

### Parallel opportunities

- Phase 2: T005, T006 and T007 together.
- Phase 3: T010, T011, T012, T013 and T014 together. After T015, T017 and T018 together.
- Phase 4: T020 beside the Phase 3 build tasks, once T016 is done.
- Phases 5 and 6: T022 and T025 are **not** parallel; T025 runs after T022 (shared harness and test file). Once T025 is done, T023 and T026 together (different folders), and T024 and T027 together.
- Phase 9: T033 and T034 together.

## Parallel example: User Story 4

```bash
# Tests first, together:
Task: "T010 Failing seed tests in tests/contract/outlook-seeds.test.ts and tests/contract/outlook-seed-counts.test.ts"
Task: "T011 Failing version and re-basing tests in tests/integration/outlook-mock-seed.test.ts"
Task: "T012 Failing mock route and rule tests in tests/integration/outlook-mail-mock.test.ts and outlook-calendar-mock.test.ts"
Task: "T013 Failing mock state and security tests in tests/integration/outlook-mock-state.test.ts and tests/security/outlook-mock-security.test.ts"
Task: "T014 Failing started-system tests in tests/integration/outlook-mocks-started.test.ts"

# After T015, the two mocks together:
Task: "T017 Mail mock in mocks/outlook-mail/"
Task: "T018 Calendar mock in mocks/outlook-calendar/"
```

## Parallel example: User Stories 1 and 2

```bash
# In order, not together (shared harness and access-plant test file):
Task: "T022 Failing mail tests in tests/integration/outlook-mail-read.test.ts"
Task: "T025 Failing calendar tests in tests/integration/outlook-calendar-read.test.ts"
# then, together:
Task: "T023 Mail connector read path in connectors/outlook-mail/"
Task: "T026 Calendar connector read path in connectors/outlook-calendar/"
```

## Implementation strategy

### MVP first

1. Phase 1 (G3 carry-ins, baseline) and Phase 2 (ports, settings, mapping).
2. Phase 3 (mocks and seeds) and Phase 4 (answer key). This is the **coordinator review point**.
3. Phase 5 (US1, mail read). **Stop and check**: a seeded engager reads their own saved message and its attachments; every other user gets `not_found`.

### Incremental delivery

4. US2 (calendar read) → US3 (changes, subscriptions, opt-out) → US6 (faults) → US7 (framework rules, probe).
5. Phase 10 closing tasks, then the G5 pack (a later stage, not part of this list).

Each phase ends at a checkpoint where its tests pass and the earlier phases' tests still pass.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved (spec changes 1 to 3; no task changes it) | `75e5dc642c22` |
| `specs/017-outlook-mail-and-calendar/plan.md` | G3-approved | `40a907c2a8da` |
| `specs/017-outlook-mail-and-calendar/data-model.md` | G3-approved | `187cf6ed1f49` |
| `specs/017-outlook-mail-and-calendar/test-strategy.md` | G3 | `50c90c8fe5e4` |
| `specs/017-outlook-mail-and-calendar/threat-model.md` | G3-approved | `dc3d82b45c62` |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-ports.md` | G3-approved (1.0.0) | `99539f60851a` |
| `specs/017-outlook-mail-and-calendar/quickstart.md` | G3-approved | `cc85330c655b` |
| `specs/017-outlook-mail-and-calendar/research.md` | G3-approved | `32b42343e428` |
| `specs/017-outlook-mail-and-calendar/nfr-verification-plan.md` | G3 | `19fd41eb85fc` |
| `governance/approvals/017-outlook-mail-and-calendar/G3.yaml` | 2026-12-05 | `b22168d01434` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd preset | `c7ec60700667` |
| `governance/approvals/017-outlook-mail-and-calendar/G2.yaml` | 2026-12-05 | `9d4af0b05f0d` |
| `specs/017-outlook-mail-and-calendar/reviews/tasks-review.md` | tasks review, pass 1 | `1cc1cab888cb` |
| `specs/017-outlook-mail-and-calendar/review/tasks-feedback-1.md` | tasks feedback 1, 2026-12-05 | `21e4b1ab5a31` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
