# Change requests raised by the F-032 plan

**Status**: Proposal for G3. Each follows F14. Raised by the F-032 plan session (agent), 2026-12-18. AGENTS.md requires an
ADR and a G3 change request for a schema change and a public-interface change. F-032 edits no other feature's spec,
plan or contract file; after approval, the tasks stage changes the code and the owning artefacts named here and re-hashes
them. None of these touches a human-owned file. The catalogue change a person must make is in
`checklists/open-items.md` (OI-F032-SVC-TEAMS, OI-F032-SVC-OUTBOX, OI-F032-CONSULTED).

| CR | Owning feature(s) | Kind | ADR | Approver | Breaking? |
|---|---|---|---|---|---|
| CR-F032-01 | F-005 (CON-08, records mock, canonical model) | data schema | ADR-F032-01, ADR-F032-03 | architect | No (new tables; one store action gains a step) |
| CR-F032-02 | F-006 (access model) | shared rule, rights | ADR-F032-03 | architect; security lead | No |
| CR-F032-03 | F-021 (commitment rules, reminder read) | public in-process interface, rule | — (one definition kept, P3) | architect; product owner | Yes for `ReminderCommitment` and `Reminder` callers in this repo (2 callers, both changed in the same task) |
| CR-F032-04 | F-022 (position store action) | store action, door reply | ADR-F032-04 | architect | No (optional reply property) |
| CR-F032-05 | F-023 (escalation change set) | change set; contract note | ADR-F032-04 | architect | No |
| CR-F032-06 | F-014 (owner change) | change set, door reply | ADR-F032-04 | architect | No (optional reply property) |
| CR-F032-07 | F-010 (header place), F-034 (settings catalogue) | public UI interface, settings | — | tech lead; product owner | No |
| CR-F032-08 | F-012 (background service), F-013 (started system) | enum value, start wiring, parts | ADR-F032-05 | tech lead | No (additive enum value) |
| CR-F032-09 | F-003 (pack), F-043 (intake, probe) | data schema, pack version | ADR-F032-05 | architect; test lead | No for other seeds (their `packVersion` only) |

## CR-F032-01 — Record store: two notification tables, rules RS-47 to RS-51, and the scope-change action

- **What changes**: `packages/canonical-model` gains `notification` and `notification-choice` schemas
  (`additionalProperties: false`, data-model §2, §3); CON-08 gains the two tables and the conditional claim (`If-Match`
  update) for the job identity; the records mock gains RS-47 to RS-51 (data-model §2, §3) and its scope-change action
  gains RS-50 in the same transaction; the job identity `records-notification-job` persona joins `mocks/shared/persona`
  beside `RECORDS_REMINDER_CHECK_PERSONA_ID`.
- **Why**: FR-008, FR-010, FR-014, FR-042, FR-043, FR-046; ADR-F032-01, ADR-F032-03.
- **Impact**: two tables; store rule count 44 → 49; the real store needs the same rules and a security role for the job
  identity (sandbox hand-off). Tests: T-RF-12, T-RF-13, T-HOOK-01, T-RACE-01, T-LIST-03. Cost: Dataverse capacity (LIC-003).
- **Gates to re-approve**: F-005 artefacts at G3 of F-032 (this gate). **Decision**: pending.

## CR-F032-02 — Access model: rights for the two tables; the change path's contract

- **What changes**: `packages/access-model` gives the two tables the record kind `business` (the privacy data class `general-personal` is in the data model and privacy notes only, pr feedback 5 item 4), adds them to the ring-fencing
  registries, and reuses F-035's `party-is-caller` right for `srih_notificationchoice` and a recipient-is-caller read for
  `srih_notification` (the F-035 `x-party-columns` mechanism, reused, P3). `changeScopeAndSensitivity`
  (`services/bff/src/access/access-scope-change.ts:93`) is unchanged in code: the "set to no" step runs inside the store
  action it already calls (RS-50), so every caller, including F-049's future route, gets it. Its doc comment and F-006's
  data model name the step.
- **Why**: FR-010, FR-046; Story 5 scenarios 12, 13; DC-05.
- **Impact**: no route change (**Observed**: the scope-change route refuses every caller until F-049). Tests: T-HOOK-01.
- **Gates**: this gate. **Decision**: pending.

## CR-F032-03 — Commitment rules: consulted users and scope in the reminder answer

- **What changes**: `packages/commitment-rules/due-reminders.ts`: `ReminderCommitment` gains `consulted: readonly
  string[]` and `scope`; `Reminder` gains `sensitivity` and `scope`; rule R-4 adds each consulted user for kind
  `overdue`, filtered by `mayOpen` like informed users; `contracts/commitment-reminders.md` R-4 is amended. CON-08's
  reminder read gains `readReminderConsulted`; the records mock's RS-23 allows the consulted relationship.
- **Why**: FS-COM-02 and the approved spec (A-03, FR-002, Story 1 scenarios 9, 10) against F-021 R-4 ("Consulted users
  never get it", **Observed**). `scope` and `sensitivity` are needed for `teamsAllowed` (FR-010).
- **Impact**: **blocked by the catalogue**: SYS-006's listed read names "the informed relationship" only. Until the
  catalogue owner adds the consulted relationship (OI-F032-CONSULTED), the reader adapter does not call
  `readReminderConsulted`, and Story 1 scenarios 9 and 10 stay not satisfied. F-021's TS-15 and TS-16 answer-key
  expectations gain consulted recipients from the answer key. Tests: T-REM-02, T-REM-09, T-REM-10.
- **Gates**: this gate; F-021's merged artefacts are amended by the tasks stage. **Decision**: pending.

## CR-F032-04 — Positions: notification rows in `changePositionState`; `notNotifiedCount` in the reply

- **What changes**: the store action `changePositionState` (RS-22) takes an optional list of notification rows and
  writes them in its transaction for `submit`, `approve` and `return`; `services/bff/src/api/position-write-doors.ts`
  builds them with `notificationRowsFor`; the three doors' replies gain the optional `notNotifiedCount` (0 to 50).
- **Why**: FR-003, FR-043; Q5 (the causing user is told the count). **Observed**: F-022 has no event table; its data
  model says "F-032 reads entries that have the key", which FR-043 replaces.
- **Impact**: F-022 contract (`position-bff.openapi.yaml`) additive change. Tests: T-POS-01 to T-POS-03.
- **Gates**: this gate. **Decision**: pending.

## CR-F032-05 — Risks: notification rows in the escalation change set

- **What changes**: `escalateWrites` (`services/bff/src/risks/escalation.ts:36-50`) adds one row per event recipient to
  its change set (E-2 becomes "flag, history, event and notification rows in one change"). F-023's
  `contracts/escalation-event.md` section "What F-032 must do" is replaced by a pointer to ADR-F032-04: F-032 reads no
  event row (so T-22 does not arise), the in-hub list re-decides access at each read, and RS-50 withdraws Teams on a
  later reclassification. Same-level re-flagging already writes no event (E-1), so it raises no row (FR-004).
- **Why**: FR-004, FR-043.
- **Impact**: none on F-023's reply (it already returns `notNotifiedCount`). Tests: T-ESC-01 to T-ESC-06.
- **Gates**: this gate. **Decision**: pending.

## CR-F032-06 — Register: notification rows in the primary-owner change

- **What changes**: `changePrimaryOwnerDoor` (`services/bff/src/api/register-owner-doors.ts:74`) adds rows for the old
  and new primary owner to its change set, beside the F-035 activity entries; a secondary-owner change adds none; the
  reply gains optional `notNotifiedCount`.
- **Why**: FR-005, FR-046 (F-032 wires F-014's owner change).
- **Impact**: F-014 register contract additive change. Tests: T-OWN-01.
- **Gates**: this gate. **Decision**: pending.

## CR-F032-07 — Header place and settings catalogue

- **What changes**: `apps/web/src/shared/shell/header-controls.ts`: `HeaderPlace` gains `"notifications"` (**Observed**
  today `"ask" | "capture-inbox"`); `Header.tsx` draws the registered control in the existing empty place.
  `packages/settings-catalogue/definitions/notifications.ts` gains the five new settings of data-model §6, with
  validators in `packages/access-model/setting-validators.ts` (`ownedBy: "F-032"`). F-034's existing defaults are
  unchanged.
- **Why**: FR-013 to FR-017; F-010 FR-009 (the header kept the place for F-032).
- **Impact**: F-010 shell answer key unchanged (no new navigation item). Tests: T-LIST-01, T-LIST-07, T-RF-11, T-PIC-01.
- **Gates**: this gate. **Decision**: pending.

## CR-F032-08 — Background service and the started system

- **What changes**: F-012: `FailureCategory` and the job-control contract's enum gain `outcome_unknown`; the simulated
  start (`scripts/start-background-simulated.ts`) passes the seeded hub users to `createTestHubUserList` (**Observed**
  `[]` today) and registers the `notification-send` job. F-013: `scripts/local-system/system-definition.ts` replaces the
  generic `mock-SYS-003` part with the `teams-mock` part on 3458 (3455 until CR-F032-10); `served-contracts.ts` lists the Graph slice as excluded
  (a consumed vendor interface) and the notifications contract as served.
- **Why**: FR-007, FR-042, FR-045; P10 (served when started); ADR-F032-05.
- **Impact**: other jobs' recipient guards now see the seeded hub users (they send nothing today, **Observed**).
  Tests: T-START-01, T-CON-11, T-MCK-01.
- **Gates**: this gate. **Decision**: pending.

## CR-F032-09 — Synthetic pack, intake and probe

- **What changes**: F-003: `data/synthetic/teams-items.ts` and `teams-answer-key.ts` (new), merged in
  `generate-pack.ts` beside `addOutlookAnswerKey`; `test-plants.ts` replaces `PLANT-ACCESS-007` and the duplicate fixture
  at `general`; `packVersion` `2.31.0` → `2.32.0`; all 25 seed files re-derived. F-043: `teams.meeting` intake registered
  by the Teams mock; three probe door ids (`notifications-list`, `notifications-count`, `notification-choices`).
- **Why**: FR-033 to FR-039, FR-041, FR-044.
- **Impact**: every mock's start-up test runs against the re-derived seed (FR-038). Tests: T-MCK-04 to T-MCK-12,
  T-MCK-18, T-MCK-19, T-KEY-01 to T-KEY-04, T-RF-07.
- **Gates**: this gate. **Decision**: pending.

## Sources used

As `plan.md` "Sources used".
