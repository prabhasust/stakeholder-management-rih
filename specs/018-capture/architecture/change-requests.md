# Change requests raised by F-018 (G3)

**Ready for review (G3).** AGENTS.md requires an ADR and a G3 change request for every schema change and public
interface change. Each change below is made by F-018's tasks in the other feature's files, with that feature's tests
kept passing; no other feature's spec or plan is edited. Approvers are roles (WVR-001: the product owner holds the
architect, tech lead, security lead and compliance owner roles until 2027-03-31).

| CR | Changes | Breaking? | ADR | Approver | Decision |
|---|---|---|---|---|---|
| CR-F018-01 | F-005 canonical model, CON-08 and the records mock | No (additive) | ADR-F018-01 | Architect | DEC-F018-20 |
| CR-F018-02 | F-006 access model | No (narrows only) | ADR-F018-01 | Security lead (OI-10) | DEC-F018-21 |
| CR-F018-03 | F-017 CON-03 and the calendar mock | No (minor 1.1.0) | ADR-F018-06, ADR-F018-02 | Architect (A); security lead (B, OI-09) | DEC-F018-22 (A), DEC-F018-05 (B) |
| CR-F018-04 | F-016 interaction write path, source types, page, body limit | No | ADR-F018-03 | Architect; product owner (F-016 owner) | DEC-F018-23 |
| CR-F018-05 | F-010 / F-051 shell and Home | No | ADR-F018-05 | Product owner | DEC-F018-24 |
| CR-F018-06 | F-043 scenario engine and probe | No | ADR-F018-02 | Tech lead | DEC-F018-25 |
| CR-F018-07 | F-003 pack (2.12.0 → 2.13.0) | No for other targets | — (FR-034) | Synthetic-data owner (product owner role) | DEC-F018-09 |

## CR-F018-01 — F-005 record store (schema)

- **A** `capture-item.schema.json`: `sourceType` takes `note` (it is a string ≤ 50 today; the value list is documented);
  new columns `interaction` (uuid lookup), `sharedIdentity` (`^[0-9a-f]{64}$`), `noteText` (≤ 4,000, `opinion`,
  `x-secured: true`).
- **B** `interaction.schema.json`: new column `sharedIdentity` (`^[0-9a-f]{64}$`, general), optional, so every existing
  interaction stays valid.
- **C** four new schemas: `calendar-opt-in`, `calendar-read-point`, `capture-rate`, `waiting-attachment`
  (data-model §3 to §6; `waiting-attachment` includes `pendingFileKeys`, ≤ 4,000, and lets the file columns be empty on
  a remainder row), each `x-scope-rule: no-parent`, `x-owner-column: user`, `x-includes: ["common"]`; kind class
  `business` in `kind-classes.ts`; CON-08 `TableName` gains them.
- **D** relationship `srih_interaction_document` (interaction ↔ document), served by the existing `associate` and
  `listRelated` (CR-F016-01 part D).
- **E** records mock rule **RS-21** (`mocks/record-store/capture-owner-rule.ts`, beside `draft-rule.ts`): for a table
  with `x-owner-column`, a row is seen and changed only by the hub user named there (read, list, search, count, create,
  update, archive); every other caller and the service identity get the missing-row answer; RS-17 leaves the tables
  out; a `confirmed` or `dismissed` capture item refuses every change, and an opt-in row every change except
  archiving (`ruleRefusal("RS-21", …)`). A copy of CR-F018-02 part A: early warning only (NFR-INT-11).
- **F** In the real store the five tables are user-owned with security-role privileges at User depth only (data-model
  §8; a departure from MS-17 for these tables; security lead with OI-10). No change to the 60-write change-set limit and
  no wider column.
- **Why**: FR-019, FR-020, FR-021, FR-024, FR-025, FR-027, FR-041. **Rollback**: the columns are optional and the tables
  new, so reverting removes them with no migration.

## CR-F018-02 — F-006 access model

- **A** Owner-only rule for tables declaring `x-owner-column` (`packages/access-model/visibility.ts`): decided before
  scope and sensitivity; refusal answered as missing; applies to every role and to the service identity; only narrows.
- **B** Capture right: `mayUseCapture` = holds `create` on `srih_interaction` (engager, relationship_owner, se_lead,
  data_steward today) **and** at least one team scope (FR-040). No role name in capture code (TS-25 scan).
- **C** Column profile on `noteText` (the existing profile of F-016 FR-016; holders by setting).
- **D** Registries: surfaces registry entries for the capture surfaces (`tests/security/ring-fencing-surfaces.ts`,
  `builtBy: "F-018"`); access-probe door ids (part of CR-F018-06).
- **Approver**: security lead (OI-10), at G3.

## CR-F018-03 — F-017 CON-03 and the calendar mock (CalendarPort 1.1.0)

- **A** `CalendarEvent.sharedIdentity` from Graph `iCalUId` (`contracts/capture-ports.md` §1); the calendar slice's
  `$select` and the mock's seed and replies carry `iCalUId`; the seed gives the copies of one meeting the same value.
- **B** `readChosenEvent(context, {eventRef})`: one event the user chose, no opt-in, privacy skip unchanged. **Built only
  if DEC-F018-05 approves it** (security lead, OI-09). Decided together with CR-F016-06 (OI-11).
- **Not taken up**: F-017 expected F-018 to add the notification receiving route and the subscription records
  (F-017 plan, "Later features that will consume F-017"). Q2 excludes subscriptions in this build, so neither is built;
  F-017's `takeNotification` and `answerAddressCheck` stay unused.

## CR-F018-04 — F-016 interaction history

- **A** `SOURCE_TYPES` documented with `note` for stored interactions (F-016's create door still takes only `email`,
  `calendar-event`, `document` from a user); `viewSource` answers `no_source` for `note`.
- **B** Extract `confirmedInteractionWrites(…, SourceAcceptance, sharedIdentity)` from `interaction-write-doors.ts`
  (`contracts/capture-ports.md` §3); F-016's doors unchanged in behaviour; F-016's suites must pass unchanged.
- **C** Interaction page: a "Documents" section (from `listInteractionDocuments`) and, for the user who confirmed, their
  waiting attachments (from `getMyAttachmentStatus`), through a page slot.
- **D** Per-route body limits: 16,000 characters for `addNotesToCaptureInbox` and 48,000 for `confirmCaptureItem`
  (the CR-F016-05 mechanism; room for 250 attachment choices).

## CR-F018-05 — F-010 shell and F-051 Home

- Navigation item `capture-inbox` set `built: true`; a page key `profile` (`/profile`, not in the menu) reached from
  the user menu "Your profile"; the bottom bar's reserved `capture` place filled; "Log an interaction" first on phones;
  a header control for the count; a Home card registered from Home's lazy chunk (bundle budget; F-023 lesson); the
  sign-in path for Teams (nested app authentication) beside F-004's.

## CR-F018-06 — F-043 scenario engine and the ring-fence probe

- User actions `save-to-hub` (route `proxy`, calls `saveToCaptureInbox` as the named user) and
  `capture-session-tick` (calls `runCalendarMatching` then `retryWaitingAttachments` as the named user).
- Scenario files `tests/scenarios/capture/it-07-meeting-ends.yaml`, `it-08-private-events.yaml`,
  `it-09-two-attendees.yaml`, `it-10-dismiss.yaml`, `it-114-signed-out-gap.yaml`, `it-122-documents-down.yaml`. The
  engine's own command starts no backend (**Observed** `mocks/scenario-engine/local-environment.ts`), so these are
  played by `tests/integration/capture-scenarios.test.ts` against the started system.
- Test harness: `tests/helpers/started-system.ts` and `tests/e2e/global-setup.ts` can pass the backend start option
  `calendarMatchingTestSwitch` (data-model §3.1); off unless a test asks.
- Probe door ids under a new door kind `capture`: `capture-items`, `capture-item`, `capture-count`,
  `capture-source`, `calendar-matching`, `attachment-status`, `capture-rate`, `capture-settings`. The door `interaction-documents` is an
  interaction-record door and goes under the existing kind `records-interface` (as F-016's read doors).

## CR-F018-07 — F-003 synthetic data pack

- `capture-items.ts`, `capture-answer-key.ts`, `config/capture-plan.json` (new); `sys-002`, `sys-021`, `sys-006` seeds
  extended; pack `2.12.0` → `2.13.0`; every seed re-derived; the access plant (another user's capture item). Seeded
  opt-in rows carry `decidedUnderAccess`, seeded items their `origin`. The interaction types are not changed.

## As built (T079, 9 Dec 2026)

Build status only; approvals are recorded by people, not here.

| CR | Built | Difference from the text above |
|---|---|---|
| CR-F018-01 | A to E | RS-05 for a confirmed create is now judged at the end of its change set (records mock); the real store must do the same (sandbox). F (real-store ownership settings) is a person's |
| CR-F018-02 | A to D | none |
| CR-F018-03 | A | B (`readChosenEvent`) not built: DEC-F018-05 open |
| CR-F018-04 | A to D | none |
| CR-F018-05 | all | The Home count is a hook, not a registered Home card |
| CR-F018-06 | all | The capture doors are probed by `tests/security/capture-ring-fence.test.ts`, not by `npm run probe` |
| CR-F018-07 | pack content | The version label is held at 2.14.0; 2.15.0 (not 2.13.0) waits for two review records written by a person |

## CR-F018-08: first-load budget 180,000 bytes gzip (9 Dec 2026)

**Decision** by the product owner in chat ("Raise budget, follow-up"); details and options in ADR-F018-07. F-010's
DG-08 byte budget for the first-load JavaScript rises from 173,532 to 180,000 bytes gzip in
`tests/performance/bundle-size.test.ts`, because Teams single sign-on (FR-026) brings MSAL's nested app helpers into the
first load. NFR-PERF-02 (3 seconds) is unchanged and is measured in the WVR-PERF-01 end-to-end pass. Follow-up FU-F018-01
trims the first load before F-036 G4.
