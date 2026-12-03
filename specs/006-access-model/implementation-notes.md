# Implementation notes — F-006 Access model

Labels: **Source** (with ID), **Decision** (a person's, dated), **Proposal**, **Observed** (run in this checkout on the date given), **Inferred**.

`tasks.md` is changed only by ticking boxes. Everything else the implementer needs to record is here.

## How to read this change

**Ready for review** (T114, pr feedback 1 item 6; RD-29; revised for pr feedback 2). F-006 decides, for every request, what a signed-in user may see and do, from the groups in their token and seven setting rows, and writes who saw what to an append-only log. One rule, in one pure package, is used by every door. The sections "Build round 2" to "Revise round 2" below say what was built when; this section is the map.

### What is not yet built (F-049, CR-F006-04)

Three things moved to the new feature F-049 "Access settings restore, scope change and impact" (pr feedback 2 item 5). Until F-049 is built, each refuses safely and never changes anything part-way:
- **The scope change** (FR-013, FR-014, AM-07 through the route). `POST /api/v1/records/{table}/{id}/scope-change` checks its input limits and then answers **403** to every caller, with one `refused` entry and one `access.denied`, before any store call (`scope-change-route.ts`). The pure rule `decideScopeChange`, `AccessControlledRecords.changeScopeAndSensitivity`, CON-08's `changeScopeAndSensitivity` and the mock's bound action stay in the code for F-049, but no route reaches them. Their route tests are kept as `describe.skip` in `tests/integration/access-scope-change.test.ts`.
- **The restore of the last valid settings** (FR-031, AM-16 restore). A restore in repair mode is refused **403** with a refusal entry, the row unchanged (T-FC-03). The other repair, mapping the repair group to `hub_administrator` (FR-028), is built and works.
- **The impact totals in the answer key** (FR-032, decision 10). The impact route itself is built (four totals, administrator only); only the comparison with answer-key totals waits.
- Also with F-049: the mock's RS-14/16/17 description and version (T093, T098, T121; CR-F006-02) and `moveStatus` (decision 9).

### Read the files in this order

**1. The rule (pure, no input or output): `packages/access-model/`.** Each file imports only the ones before it and names its rule ids in its header; each has `tests/unit/access-<name>.test.ts`.

| File | What it does, in plain words | Rule ids |
|---|---|---|
| `vocabulary.ts` | The words: roles, actions, scopes, sensitivity levels, receipts and the 11 refusal reasons | data-model §1, R-13 |
| `settings.ts` | The seven setting rows and `checkSettings`: any missing, invalid or incomplete row makes the settings unusable (fail closed) | AM-10 |
| `user-access.ts` | `accessOf`: a user's roles, scopes and per-scope clearance from their token groups and the settings; `rolesOfGroups` | AM-01, AM-05, AM-12 |
| `role-rights.ts` | The data-model §3 rights table as data; no rule is a branch on a role name | AM-02, AM-03 |
| `kind-classes.ts` | Which record kind is business, configuration or report | AM-02 |
| `visibility.ts` | `canSee`: scope, then clearance in that scope; the composite scope needs both team scopes | AM-04, AM-05 |
| `decide-action.ts` | `decideAction`, in the fixed order no role → visibility → own draft → rights table | AM-01 to AM-06 |
| `areas.ts` | `areasFor`: the menu areas a user's roles open | AM-03 |
| `scope-change.ts` | `decideScopeChange`: only an S&E lead holding both scopes and both levels | AM-07 |
| `settings-change.ts` | `decideSettingsChange`: no self-grant, no widening, and the two repairs | AM-08, AM-09, AM-16 |
| `impact-preview.ts` | `previewSettingsImpact`: four totals, nothing else | R-12 |
| `logged-read.ts` | `loggedReadOf`: whether a returned read must be logged (restricted, a ring-fenced scope, an opened opinion field) and with which receipt | AM-11, AM-14 |

**2. The backend-for-frontend's access layer: `services/bff/src/access/`.** The only way to records.
- `access-controlled-records.ts` joins the parts below and is the interface every door uses (`AccessControlledRecords`).
- `access-request.ts`: one request's state (caller, the user's store, the settings read this request, the user's access). Settings are read on every request, never cached (IA-12).
- `record-facts.ts`: a record's scope, level and responsible person, hidden fields and masking.
- `access-reads.ts`: read, list, search, change feed, change history and export. Each: role step → store call **as the signed-in user** → the hub's second check (a row the store gave but the rule refuses is dropped and reported as `access.mismatch`) → masking → logging.
- `access-changes.ts` and `access-scope-change.ts`: create, edit, archive, approve, and the scope change (AM-07, then the store's bound action).
- `access-logging-steps.ts`: `logReturnedRows` (the read and export entry, written before the reply), `withChangeLogged` (the change entry, written before the store call, then a `failed` entry if the store fails), `refuse` (a refusal entry and `access.denied`).
- `access-log.ts`: `write` (in parts of 100 ids, by the backend service identity only, AM-13) and `hold` (the AM-14 queue of 50 general reads); `access-log-query.ts`, `access-log-gaps.ts`, `access-log-view.ts`: the reviewer's "who saw what", with setting changes that have no entry listed as `gap` (R-05).
- `refusal-log.ts`, `security-events.ts`, `access-settings-reader.ts`, `security-event-outbox-sender.ts`.

**3. The routes: `services/bff/src/api/` and `server.ts`.** `server.ts` maps a method and path to a route (an unlisted pair is 404) after F-004's sign-in steps. `me-access-route.ts` (`GET /api/v1/me/access`), `access-settings-routes.ts` (GET, PUT normal and repair, impact), `scope-change-route.ts` (refuses until F-049), `access-log-routes.ts` and `access-report-export*.ts` (reviewer only), `idempotent-replies.ts` (keeps first replies for 24 hours), `access-request-validation.ts` (undeclared properties are 400). A repeated Idempotency-Key is **decided first** against the current settings, before its input is checked and before its kept reply is given (pr feedback 2 item 1, pr feedback 3 item 1): `refusalBeforeSettingsReplay` in `access-settings-routes.ts`, `refusalBeforeExportReplay` in `access-report-export.ts`, and the scope change's own refusal. A refused repeat is logged like any refusal; an allowed repeat gets the kept reply and is not logged twice. `start-backend.ts` with `scripts/simulated-access-services.ts` wires all this in simulated mode only.

**4. CON-08 and the records mock.** `connectors/record-store/`: search for "F-006" (the service context, `appendAccessLogEntry`, `countRecords`, `listAccessLogEntries`, `changeScopeAndSensitivity`); vendor column names stay in `mapping.ts`. `mocks/record-store/`: RS-09 and RS-10 settings-driven (`access-settings-copy.ts`, `access-rules.ts`, `owning-team.ts`, `role-rights-copy.ts` — the mock's own copy, never the hub's code), RS-14 bound action and RS-16 held moves (`scope-change.ts`), RS-15 log rules and the reviewer's list (`record-rules.ts`, `access-log-list.ts`), RS-17 count-only read (`operations.ts`). `scripts/access/check-platform-match.ts` compares the mock's description with the settings (simulated, early warning; sandbox is a person's).

**5. The generator and the answer keys: `data/synthetic/`.** One user set from the identity seed (`seeded-users.ts`, `seeded-user-aliases.ts`), the directory placements (`config/directory.json`, `directory/generate-directory.ts`), the records answer key (`records-answer-key.ts`, `seed-access.ts`) and the access answer key; pack 2.4.0.

**6. The background service.** `services/background/src/adapters/access-decision-source.ts`: the same settings reader, `accessOf` and `decideAction(edit, configuration)`; a refusal is logged with `door=background-service`.

**Tests.** `tests/support/access-world.ts` is in memory (decisions and logging); `tests/support/access-backend.ts` runs the real records mock and the backend (routes). `tests/security/access-*.test.ts` hold the attacks, `tests/integration/access-*.test.ts` the routes. Test names carry the requirement id (`fr_016 …`).

### Where each rule lives

| Rule | Code | Test |
|---|---|---|
| AM-01 to AM-06 | `decide-action.ts`, `visibility.ts`, `role-rights.ts` | `access-decide-action`, `access-role-matrix`, `access-visibility-routes` |
| AM-07 | `scope-change.ts`, `access-scope-change.ts` (BFF); the route refuses until F-049 | `access-scope-change` (unit; integration: the refusal suite runs, the rest is skipped for F-049) |
| AM-08, AM-09, AM-16 | `settings-change.ts`, `access-settings-routes.ts` | `access-settings-routes`, `access-fail-closed-and-repair` |
| AM-10 | `settings.ts`, `access-request.ts` | `access-fail-closed-and-repair` T-FC-01 |
| AM-11, AM-14 | `logged-read.ts`, `access-logging-steps.ts`, `access-log.ts` `hold` (only the unwritten parts of a split entry) | `access-logged-read`, `access-log-unavailable`, `access-search-logging`, `access-log-hold` |
| AM-12 | `user-access.ts` | `access-user-access` |
| AM-13 | `access-log.ts`, `refusal-log.ts`, `auth-decision.ts` (verified caller beside the outcome) | `access-log-integrity`, `access-auth-caller` |
| AM-15 | `access-log.ts` (`invalid:<length>`) | `access-log-writer`, `access-canonical-tables` |
| RS-09, RS-10 | `mocks/record-store/access-rules.ts`, `access-settings-copy.ts` | `records-mock-access-rules`, `access-mock-parity` |
| RS-14 (F-006 bound action; id clash, CR-F006-02), RS-16 | `mocks/record-store/scope-change.ts` | `records-mock-scope-change` |
| RS-15 | `mocks/record-store/record-rules.ts`, `access-log-list.ts` | `records-mock-access-log`, `access-log-integrity` |
| RS-17 | `mocks/record-store/operations.ts` | `records-mock-scope-change`, `access-impact-route` |

### Decisions worth a second look

1. **AM-16 restore is always refused** until F-049. Nothing holds "the last saved valid version" (F-005's change history has no values). Fail closed; CR-F006-01 is carried to F-049 with a hub table as the starting decision. `it.todo` marks the test that waits.
2. **RS-14 names two rules.** F-008's table privileges and F-006's bound action. Nothing renamed; CR-F006-02 goes to F-049 (F-006's rules take the next free ids).
2a. **A repeated Idempotency-Key is decided first** (pr feedback 2 item 1, pr feedback 3 item 1). The repeat runs the route's access decision against the settings as they are now, before its input is checked, so no input can skip the decision. A refused caller is refused and logged on every repeat; an allowed caller whose input fails its check gets that 400; an allowed caller with valid input gets the kept reply with no store call, entry or event. The scope change route refuses everyone until F-049, so every repeat of it is refused and logged again.
2b. **Search drops `nextCursor` when the page dropped a hit** (decision 14), so "more pages follow" never hints that hidden records matched.
3. **Door value.** Entries and events say `backend-for-frontend` (F-006's contract); F-008's door registry says `bff`. Not reconciled (round 4 item 2).
4. **The background adapter reuses BFF modules** (`access-settings-reader.ts`, `refusal-log.ts`) so there is one settings read and one refusal writer (R-02). It couples two deployable services; the architect decides whether they move to `packages/`.
5. **The hub-roles take-over.** F-010's `services/bff/src/auth/hub-roles.ts` is kept as merged; F-006's decisions use `packages/access-model` `rolesOfGroups`, so there is one mapping rule in the rule package and F-010's shell keeps its own.
6. **The merge resolutions** (see "Revise round 1", "Merge resolutions checked"): the auth outcome no longer carries `objectId` (it is beside the outcome); the directory placements were redone; profile 1.2.0 is raised in test support only.
7. **A create writes two entries**, one before the store call naming no record and one naming the new id once it exists (pr feedback 1 item 9); a failed create's `failed` entry names none.
8. **Search writes one entry per table** a request read, because `recordTable` holds one table.
9. **The change feed reads each changed record as the user** (F-005's feed names ids only); a removed record is left out.

### Glossary names used

Stakeholder, interaction, link, position, position version, commitment, risk, issue, document, assessment, role, scope (`network`, `retail-facing`, `network-and-retail-facing`, `hub-wide`), sensitivity (general, sensitive, restricted; "Ministerial – restricted" in the UI), ring-fenced scope, hub group, column profile, receipt, access log entry, held move. No synonyms are introduced.

## Restart decision (G10) — convergence feedback 1, 2026-12-03

**Decision** (product owner, also tech lead, security lead and architect under WVR-001; `S/review/convergence-feedback-1.md`). This is the written restart decision for the stop at implement, `governance/stops/2026-12-03-006-security-event-format-conflict.md`, open item OI-F006-IMPL-01. **Option 1**: F-006 adopts F-008's merged security-event format (`packages/security-domain/src/events/security-event.ts`) unchanged. F-008's checks are deliberate privacy controls and are not widened. Build every task test first from T001. No commits by the implementer (the coordinator commits).

The six rules and where they now live:

| Rule | What it says | Recorded in |
|---|---|---|
| 1 | `result` is `allowed`, `denied` or `failed` only; a refusal is `denied` | data-model §9; port §5 |
| 2 | `detail` keys only from F-008's list (`step, rows, adminRole, permissionTest, origin, auditId, flowId, action, refusal, door, requestId`), values `^[A-Za-z0-9_.:-]{1,64}$`; `rows=` where the plan had `count=`; a repair is `admin.action` with `action=repair_restore` or `action=repair_map_group`; the T115/T116 alert rule matches those two values; the refusal goes in `refusal=` | data-model §1, §7 (AM-16), §8 (log `detail` keys: `count` and `repair` replaced by `action`), §9; port §5; plan DEC-F006-06, DEC-F006-10; threat S-32; test-strategy T-FC-03, T-ALR-01; BFF contract `changeAccessSetting` |
| 3 | `user` is the directory object id, never `preferred_username` or a sign-in name | data-model §9; port §5 |
| 4 | One event per scope, each with the most restrictive sensitivity among that scope's records (fail closed, P7); no empty scope or sensitivity | data-model §9 (key gains `:<scope>`); port §5; test-strategy T-EVT-02 |
| 5 | `record` a real table and id only; a malformed refused id sends no record of the target and `refusal=invalid_target`; a settings change uses `srih_setting` and the row id, never the key text | data-model §9 (with a Reviewer note: F-008's builder requires `record`, so such an event names the access log entry itself) |
| 6 | A send F-008's builder rejects is a defect; a failing test proves every event F-006 can send passes F-008's builder unchanged and reaches the outbox | data-model §9; test-strategy T-EVT-03 |

### Readings made by the implementer (for the reviewer to confirm)

- **`refusal=` value.** The "refusal reason" sent is the entry's **receipt** (`role`, `action`, `scope`, `sensitivity`, `field`) or `invalid_target`. The internal refusal reason of data-model §1 is "never logged or returned", and sending it would tell the security tool whether a refused record exists (`not_found` against `out_of_scope`). **Reviewer note**: if the reviewer wants the internal reason, data-model §1 changes too.
- **A refused event's scope and sensitivity.** A refusal is decided before, or instead of, a read the user may make, so the BFF does not know the refused record's scope or level. Such an event uses `hub-wide` and `restricted` (fail closed, P7).
- **An event about no record** (`GET /me/access` refusal, malformed target): `record` is `{ table: "srih_accesslogentry", id: <logEntryId> }`. F-008's builder requires all nine fields, so "no record field" cannot pass it unchanged (rule 6 wins; **Reviewer note** in data-model §9).
- **`rows=`** carries the request's total `recordCount` in every event, also when a request is split by scope or into linked parts, so F-008's bulk-export rule on `rows` cannot be evaded by splitting.
- **Door value.** F-006 keeps F-043's `DoorId` `backend-for-frontend` (data-model §1); F-008's data-model lists `bff`. Both pass F-008's value pattern. Open question for the reviewer: align one way or the other (not decided here).
- **Outbox key** `access:<logEntryId>:<partNumber>:<scope>`: the scope suffix keeps two events of one entry apart (rule 4); still nothing the caller sends.

### What this changes in the task wording (tasks.md stays ticks only; these notes override the text)

| Task | Task text says | Build follows |
|---|---|---|
| T009 | log `detail` keys include `count` and `repair` | keys `adminRole, door, requestId, lateWrite, mode, action`; `action` only `repair_restore` or `repair_map_group` |
| T013 | `admin.action` detail `repair=…`; detail "plus `count=<recordCount>`"; sender rejection only a diagnostic; key `access:<logEntryId>:<partNumber>` | `action=repair_*`; `rows=<recordCount>`; `refusal=<receipt>` on `access.denied`; `result` `denied`; `user` the object id; one event per scope; every built event passes `buildSecurityEvent` and reaches the outbox (a refusal by the builder fails the test); `event_send_failed` only when the outbox cannot be reached; key gains `:<scope>` |
| T022 | event declared "exactly as port §5" with `result: refused` | the event is F-008's `SecurityEvent`; the product sender is the adapter over `enqueueSecurityEvent`; the test stand-in runs F-008's builder too |
| T039, T040, T041, T066, T068, T085 | "one `access.denied` event", "`refused`" event results | events asserted with `result` `denied` and `refusal=<receipt>` |
| T066, T076 | repair event `repair=restore` / `repair=map-repair-group` | `action=repair_restore` / `action=repair_map_group` |
| T068, T077 | scope-change key `access:<LogEntryId>:1` | `access:<LogEntryId>:1:<scope>` |
| T115, T116 | `access_repair` on `admin.action` with `repair=` | on `admin.action` whose `detail` has `action=repair_restore` or `action=repair_map_group` |

## T001 findings (2026-12-03)

| Check | Result |
|---|---|
| (a) G4 gate | **Observed** in the first implement run: `GATE CHECK PASSED`. In this run `check_gate.py --feature 006 --gate G4` reports G3 **STALE** only for `plan.md`, `data-model.md`, `threat-model.md`, `test-strategy.md`, `contracts/access-bff.openapi.yaml` and `contracts/access-model-port.md`, the plan documents convergence feedback 1 told the implementer to update. Carried on under AGENTS.md "Stale approvals during implement and converge"; a person re-approves them at the code gate. **Observed** again in the build run of 2026-12-03 (T001 to T023): exit 1, G3 **STALE** only for `data-model.md`, `plan.md`, `threat-model.md`, `contracts/access-bff.openapi.yaml` and `contracts/access-model-port.md` (`test-strategy.md` no longer listed); each diff only carries convergence feedback 1 (checked: the threat-model S-32 and S-36 rows and the BFF contract's `changeAccessSetting` text). Carried on under the same rule. **Reviewer note**: T001's test line says "each command exits 0"; the gate command exits 1 for these STALE lines only, so T001 is ticked on the coordinator's instruction that this is expected |
| (b) `npm ci`, `npm run build` | exit 0 (first implement run); `npm run build` exit 0 again in the build run (**Observed**); F-006 adds no dependency (R-17) |
| (c) dependency-cruiser rule `access-model-imports-only-canonical-model` | **absent** (`grep -c access-model .dependency-cruiser.cjs` gives 0). Open for the tech lead (human-owned file, `pipeline/proposed/F-006-layering-rule.md`); T004's test enforces it meanwhile. Listed in the G6 pack |
| (d) F-010's `hub-roles.ts` or `identity.hubGroupRoles` | absent on this branch (`services/bff/src/auth/` holds no `hub-roles.ts`) — no stop |
| (e) F-008 shapes | `enqueueSecurityEvent(outbox, clock, eventKey, input)` in `outbox.ts`, builder accepting only the ten SIM 5.2 types, end early "only the requester": match. The event-format conflict is decided above |

## Decisions applied

### G3 approval decisions (`governance/approvals/006-access-model/G3.yaml`)

1. P6 passes under **constitution 1.2.0 P6** (in force since `cc39da7`, G1 approved 2026-12-03, `governance/approvals/project/G1.yaml`, hash `37cd950b5362`), which allows a listed create-only service identity for access-log entries and a count-only query with no record content; the uses are the two of the plan's P6 row (tasks feedback 1 item 0).
2. AM-16 restore is refused when the last valid version maps no group to `hub_administrator`, leaving only "map the repair group" (T060, T066).
3. Queue loss on restart is an accepted residual: at most 50 general-read entries, never a `sensitive` or `restricted` one.
4. CHK003, CHK027 to CHK030, CHK036 and CHK037 are resolved.
5. The `srih_incompletemove` field names stand.
6. Spectral stays "not run".

### Tasks feedback 1 (2026-12-03)

- DEC-F006-10: the additive optional F-004 profile property, approved at G4 as F-004 schema version 1.2.0 (item 4).
- The repair event is the SIM 5.2 type `admin.action`, no new type (item 2); its detail value is now `action=repair_restore` or `action=repair_map_group` (convergence feedback 1 rule 2).
- The records mock exposes each record's owning team (item 3).
- Defaults Q1 to Q9 confirmed as applied (item 11).

#### Planned change to F-005 tests

T027 rewrites the two-persona assertions of `tests/unit/access-plants.test.ts` and `tests/unit/records-mock-access-decision.test.ts` to the seeded-user model on purpose; each rewritten assertion keeps a grant case and a refusal case (item 1).

### Tasks feedback 2 (2026-12-03)

- The security-event outbox key is built from a server-generated id, never from the caller; the `requestId` stays in `detail` for correlation only (item 1). Now `access:<logEntryId>:<partNumber>:<scope>`.
- P-A accepted: the product sender is an adapter over F-008's `enqueueSecurityEvent` (item 8).
- P-B accepted: pack 2.4.0; F-007 also targets 2.4.0, so whichever merges second takes 2.5.0 and the coordinator reconciles at merge (item 8).
- The record-owner rule for `hub-wide` and `network-and-retail-facing` records is an open item for the next replanning (item 6).

#### Planned change to tests that pin seeded-users.ts

T031 changes, in one change set, the eight files that import `data/synthetic/seeded-users.ts` and only those test files that read a field the loader no longer has or compare against an id the alias does not cover (T031 (d) and (e); tasks feedback 3 and 4 item 1, feedback 5 item 3). The tests among them are rewritten on purpose, each rewritten assertion keeping its grant and refusal cases. The six ids `SEED-USER-001` to `SEED-USER-006` stay as stable alias ids, each resolving to one seeded hub user whose role, scopes, clearance and column profile match its old row, **except 006's column profile, which is now false** (`support_admin` is outside `access.columnProfileRoles`; tasks feedback 6 item 1; G4 approval note 2), so `scripts/start-local.ts` and the other 28 test and support files that name them do not change (**Decision**, tasks feedback 5 item 1). `UserAccessChanges.clearance` accepts one level applied to every scope the user holds, or the per-scope form (**Decision**, feedback 5 item 2). T046 changes `tests/support/records-fixtures.ts` and `data/synthetic/seed-access.ts` to the business-view rule the mock then applies. `records-seed-counts.test.ts` keeps its Q8 composite-link assertion, re-pointed to the seeded user who now holds both scopes (tasks feedback 2 item 2). T031 regenerates the pack at 2.3.0 so every F-005 and F-008 test passes from T031 on; T035 then sets 2.4.0; T046 adds only the mock's groups and roles.

#### Planned change to F-008's merged data

T034 changes `data/synthetic/staff-accounts.ts` and its callers so the eight staff accounts are reconciled to the identity seed (FR-019 MUST; P-C dropped; item 3); `tests/unit/f008-pack.test.ts` is updated to the reconciled values on purpose. T116 adds the alert rule `access_repair` to F-008's SYS-011 mock and to the rule list of F-008's contracts `specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml` and `pack-additions.schema.json` (additive; item 5); F-008's G3 approval for those two files is re-approved at F-006's code gate (tasks feedback 3 and 4 item 3). F-008's alert-rule tests (`tests/unit/siem-rules/*.test.ts`) must keep passing.

### Tasks feedback 3 and 4 (2026-12-03)

- A scope change's `permission.change` event is keyed from the `LogEntryId` the bound action returns: `access:<LogEntryId>:1:<scope>` (item 2, scope suffix from convergence feedback 1).
- `AccessLog.write`'s `logEntryId` is written by the connector as the entry's `srih_accesslogentryid`, so each event traces to its exact entry (item 4).
- A staff account with no team-scope group keeps scope `none`, the absence of a scope rather than a fifth value (item 5).
- N1 goes to the next replanning.

### Tasks feedback 5 (2026-12-03)

- `SEED-USER-001` to `-006` are kept as alias ids resolved by `findSeededUser` (item 1).
- `UserAccessChanges.clearance` accepts both forms (item 2).

### Tasks feedback 6 (2026-12-03)

- Each alias profile names one role; "matches" means the user's role set includes it; 006 (`support_admin`) has no column profile (item 1).
- The directory generator places an account for each profile (item 2); a failing test checks each profile has a matching seeded user (item 3); `sys-001` with the eight team groups is committed in T031 at 2.3.0 and T035 only raises the version (item 4).

## Differences between the task text and what was built

Recorded as the G4 approval asks (`governance/approvals/006-access-model/G4.yaml`, notes "Decided for implement", 2026-12-03). The convergence-feedback overrides are in "What this changes in the task wording" above.

1. **T024**: `hubWideClearance` is not a field of `seeded-hub-users.json`. The check works it out from the entry's clearance and roles by the data-model §6 rule, or reads it from the loader. The field is not added to the file or the schema.
2. **T002**: each alias matches its old row except 006's column profile, which is now false (tasks feedback 5 item 1, feedback 6 item 1). The tasks feedback 4 and 5 decisions are in "Decisions applied" above.
3. **T031**: `record-store-access.test.ts:19` and `records-canary.test.ts` now loop over 44 users, including the `no_hub_group` account. A longer run is expected, not a fault.

Merge order for the shared data pack (same note): F-010, then F-007, then F-006. F-006 regenerates on the merged base and takes the next free pack version and generation id; the coordinator merges the base branch into `sdd/F-006` before T035.

## Implementation log

_Each task's notes are added below as it is built._

### T001 — stop conditions (2026-12-03, build run)

Read-only. Findings in "T001 findings" above. **Observed**: `npm run build` exit 0 ("foundation: all placeholders build-accepted"); `grep -c access-model .dependency-cruiser.cjs` gives 0; `services/bff/src/auth/` holds no `hub-roles.ts` and no `.ts` file under `services/`, `packages/`, `mocks/` or `data/synthetic/` names `hubGroupRoles`; `enqueueSecurityEvent(outbox, clock, eventKey, input)` at `outbox.ts:20`; `end-early.ts:18` refuses anyone but the requester. No file changed.

### T002 — implementation notes (2026-12-03, build run)

Checked against T002's test line: the six G3 decisions, the five tasks-feedback-1 decisions, the four tasks-feedback-2 decisions (event key, P-A, P-B, open owner rule), the three planned changes (with F-008's two contract files and their re-approval at F-006's code gate), the tasks feedback 3 and 4 decisions, the tasks feedback 5 decisions and the T001 findings are all present. Added in this run: the alias exception for 006's column profile (G4 note 2), "Differences between the task text and what was built" (G4 notes 1 to 3), and this run's T001 observation. Where convergence feedback 1 changed a value the test line names (`repair=` → `action=repair_*`; key gains `:<scope>`), the note gives the new value.

### T003 — root quality commands cover the new folders (2026-12-03)

Test first: `tests/integration/root-quality-commands.test.ts`, new case "nfr_001 npm run type-check and npm run lint fail on a probe file in each new folder" (a type error and an `any` in `packages/access-model/__probe/probe.ts` and `scripts/access/__probe/probe.ts`; both commands must fail naming both files). **Observed**: it **passed on its first run** (1 passed, 5 skipped by `-t F-006`). `tsconfig.json` already includes `packages/**/*.ts` and `scripts/**/*.ts`, and the lint path list in `scripts/run-quality-checks.ts` already holds `packages` and `scripts`; `eslint.config.mjs` lists no folders. So, as T003 says ("only if it fails"), no configuration file was changed. The probe folders are removed after the test.

### T004 — layering test (2026-12-03)

Test first: `tests/security/access-model-layering.test.ts` (text scan standing in for the dependency-cruiser rule DEC-F006-18 until a person installs it). Fixture cases prove the scan flags an import of `services/bff/`, `node:tls`, `undici` and a call to the global `fetch(`, allows `packages/canonical-model` and `ajv` (T016 uses `ajv`), and flags a mock importing `packages/access-model`. **Observed failing first**: 1 failed, 8 passed of 9 — "fr_011 the package entry packages/access-model/index.ts exists". It passes once T015 creates the package entry. Not ticked yet (T004's test line: "fails before T015").

### Stop at T005 — the overlay and F-005's slice define the same component names differently (2026-12-03) — RESOLVED

**Was blocked** (resolved below). T005 requires "the overlay `record-store-access.openapi.yaml` merged with F-005's `record-store-webapi.openapi.yaml` gives no duplicate path, operation id or schema name", and T020's `loadAccessContracts` "loads the overlay together with F-005's slice". **Observed** in the two approved contract files:

| Component | F-005 `record-store-webapi.openapi.yaml` | F-006 overlay `record-store-access.openapi.yaml` |
|---|---|---|
| `components.schemas.ODataError` | lines 400-411: `code` `maxLength: 20`, `message` `maxLength: 2000` | lines 234-245: `code` `maxLength: 40`, `message` `maxLength: 500` |
| `components.parameters.ClientRequestId` | lines 315-320: `required: true`, `format: uuid` | lines 186-190: `required: false`, `maxLength: 64`, no format |
| `components.responses.Throttled` | lines 387-393: `Retry-After` by `$ref` to `headers/RetryAfter` (1 to 3600) | lines 250-254: inline `Retry-After` `minimum: 1`, no maximum |

Paths and operation ids do not collide. The schema name `ODataError` is in both files with different limits, so the merge test as written fails on the approved files, and a merged loader has to choose which `ODataError` (and which `ClientRequestId`, `Throttled`) it validates with. Choosing is not the implementer's call (A4 rule 4); editing either contract changes an approved artifact. Nothing in `research.md`, `test-strategy.md`, `connector-impact.md` or the reviews says how restated names merge.

Options for the tech lead (architect) to decide:
1. The overlay drops its own `ODataError`, `ClientRequestId` and `Throttled` and the merged loader resolves the overlay's `$ref`s to F-005's (contract edit to the overlay; F-005's limits apply).
2. The merge rule becomes "a name in both files must have the same definition", and the overlay's three components are aligned to F-005's (contract edit; T005's text read as "no conflicting duplicate").
3. The overlay keeps its definitions under new names (for example `AccessODataError`) so nothing collides (contract edit).

Tasks affected: T005 (merge assertion), T020 (`loadAccessContracts`; its test is "T005, T010 pass"), and through T020 the chain T021 and T022. T006 to T019 and T023 do not depend on the merge, but the coordinator's instruction was to stop on a conflict between approved sources, so they were not started.

**Resolved (2026-12-03).** Restart decision relayed by the sdd coordinator: **option 1**. The overlay keeps F-005's definitions and drops its restatements. The reason given is the overlay's own approved `info.description`: "Conventions are F-005's", "Throttling is F-005's", "exactly as F-005", and "a contract test proves the merged result has no path or schema defined twice".

Applied to `contracts/record-store-access.openapi.yaml`, and nothing else in the contract changed:
- Deleted the overlay's `components.parameters.ClientRequestId`, `components.schemas.ODataError` and `components.responses.Throttled`. F-005 defines all three (**Observed**: `record-store-webapi.openapi.yaml` lines 315, 400 and 387).
- **Kept** the overlay's `components.responses.ODataError`. The decision listed it for deletion only if F-005 defines it, and F-005 does not (**Observed**: its `components.responses` are `BadRequest`, `Unauthorised`, `Forbidden`, `NotFound`, `PreconditionFailed`, `Throttled` and `Unavailable`). It is an overlay-only name, and its `$ref` to `#/components/schemas/ODataError` resolves to F-005's schema in the merged document.
- The overlay's `#/components/...` refs are unchanged. They resolve in the merged document that `loadAccessContracts` (T020) builds by merging the overlay into F-005's slice.
- One sentence added to `info.description`: shared components come from F-005's file (convergence feedback 1 follow-up).

As a result, G3 is **stale** for `contracts/record-store-access.openapi.yaml`. A person re-approves it at the code gate, with the other plan documents listed in T001 (a).

**Reviewer note**: the decision was relayed by the coordinator agent, not written by a person in `review/`. A person confirms it when re-approving the contract. In practice, F-005's tighter limits now apply to the access-log routes: `ODataError.message` is at most 2000 characters and `code` at most 20, and `x-ms-client-request-id` is a required uuid. The BFF and the mock must send a uuid request id on `createAccessLogEntry` and on the count call (T019, T020).

## Build round 2 (2026-12-03, after the G4 re-approval for a build round)

**Gate** (**Observed**): `check_gate.py --feature 006 --gate G4` exit 1, G3 **STALE** only for `data-model.md`, `plan.md`, `threat-model.md`, `contracts/access-bff.openapi.yaml`, `contracts/access-model-port.md` and `contracts/record-store-access.openapi.yaml`: the convergence-feedback documents and the T005 decision, all re-approved at the code gate (G4 note item 3). Carried on under AGENTS.md "Stale approvals during implement and converge". The base branch (F-010, F-007) is **not** merged into `sdd/F-006` yet (**Observed**: `git log --merges`), so T035 and the tasks that need its regenerated pack stay open (G4 note item 5).

### Phase 2 (T004 to T023)

**Kept from the cut-off run** and checked against each task (G4 note item 2): the tests of T005 to T014, `packages/access-model/` (T015 to T017), `services/bff/src/auth/hub-roles.ts` (T017), the canonical tables and schemas (T018), `tests/support/fake-web-api-client.ts`, `tests/support/access-settings-fixtures.ts`, the merged-contract loader (T005/T020) and `RecordStore.appendAccessLogEntry` (T019).

**Failing first** (**Observed** at the start of this run): `record-store-service-identity.test.ts` 15 failed (`createServiceCallContext` missing), `records-mock-access-log.test.ts` 9 failed, and `access-log-writer`, `access-security-events` and `access-diagnostics` failed to load (modules missing). The tests of T005 to T009 already passed against the cut-off run's T015 to T018 code, so their failing-first state was not observed in this run (the earlier run recorded T004's).

**Built in this run**:
- **T019** records mock: the backend service persona `MOCK-RECORDS-SERVICE-PERSONA` (`mocks/shared/persona.ts`), its run-bound credential (`MockRunManager.issueFixedPersonaCredential`), `RecordStoreRun.serviceToken`, the access-log routes (`createAccessLogEntry`, `listAccessLogEntries`, change and delete always 403) and the RS-15 checks in `record-rules.ts`, which validate a create against the overlay's own `AccessLogEntryCreate` schema (merged with F-005's slice, so the mock keeps no column list). `createdon` or `createdby` sent is 400 `SRIH:RS-08`. An id already used is 412, never overwritten. The mock takes a `mode` option; outside `simulated` the service token is 401. A service token on any F-005 route is 403. `tests/support/records-mock-client.ts` passes `mode` through (T011 needs it; not in T019's file list).
- **T020** CON-08: `ServiceCallContext` with a private symbol mark, so a cast user context is refused `not_allowed` before a request is built; `appendAccessLogEntry` (no retry on timeout, since the create may have been applied; repeat on throttled or unavailable as every write) and `countRecords` (a read, retried as F-005's reads); RS-15 refusal of `updateRecord`, `archiveRecord` and `associate` on `access-log-entry`; a 403 naming an `SRIH:RS-xx` rule maps to `not_allowed`. The column names live in `mapping.ts` (`ACCESS_LOG_ENTITY_SET`, `accessLogBodyOf`, `countFilterOf`), as F-005's T-MAP-01 requires. The two operations are **not** in `capabilities()`: that list is the user port's (F-005 T-OPS-06).
- **T021** `services/bff/src/access/access-log.ts`; **T022** `security-events.ts`, `security-event-outbox-sender.ts`, `tests/stand-ins/test-security-event-sender.ts`; **T023** `services/bff/src/logging/access-diagnostics.ts`.

**Differences from the task text**:
1. **T048's error categories added in T020.** `not_allowed` and `log_unavailable` are added to `connectors/shared/types.ts` now, because T010's test needs `not_allowed` from the connector. The background service keeps its own copy of the list (`services/background/src/domain/job.ts` `FailureCategory`, F-012); the same two values are added there, or `npm run type-check` fails on `FlowRunner` (**Observed**). That file is outside T048's list.
2. **Settings-change event scope.** A settings change or repair event names `srih_setting` and the row id; the BFF does not know the row's scope or level there, so it sends `hub-wide` and `restricted` (fail closed, data-model §9 "when the BFF does not know"). **Reviewer note**: confirm, or give the setting row's own scope and level.
3. **Rule id clash, for T074.** F-008's records mock already uses `RS-14` for its table-privilege rule (`mocks/record-store/table-privileges.ts`, `description.ts:42`), and F-006's overlay names the bound scope-change action `RS-14`. The vendor-error mapping is not affected (F-008's messages carry no `SRIH:` marker), but the mock's rule list will hold two different `RS-14`s at T074/T098. **Open question for the tech lead**: renumber one of them.
4. **Test literals.** `tests/unit/access-diagnostics.test.ts` and `tests/unit/record-store-service-identity.test.ts` (cut-off run) assigned `MOCK-TOKEN-…` strings to `…TOKEN` names, which F-001's secret scan refuses. The values now start `test-only-`, as that scan allows; no assertion changed.
5. **Parallel-run race.** T003's probe test writes `packages/access-model/__probe/probe.ts` while `tests/security/mock-boundary.test.ts` runs dependency-cruiser over `packages/` and `scripts/`; a file removed mid-scan failed the full run (**Observed**). That test now passes `--exclude "(^|/)(dist|build|generated|__probe)/"` (the config's own exclusions plus `__probe`). `.dependency-cruiser.cjs` is not changed.

**Expected open failures** until T075: the two `changeScopeAndSensitivity` cases in `record-store-service-identity.test.ts`, and through them `tests/integration/records-offline.test.ts`, which reruns the F-005 suite (its file pattern takes in that file).

### Pure rules (T036, T037, T043, T044, T050, T057, T061, T071)

**Failing first** (**Observed**): `access-visibility` 15 failed, `access-decide-action` 98 failed, `access-areas` 7 failed, `access-scope-change` 18 failed. All of them pass after the code was written.

**Build order**: T050/T057 (`canSee`, `linkScopeOf`) were built before T036/T043, because `decideAction`'s AM-04 step calls `canSee`.

**Choices a reviewer should check**:
1. `decideScopeChange` checks visibility of the current record before the role. A lead not cleared to the old level gets receipt `scope`, the same as for a missing record (AM-04). A lead not cleared to the new level gets receipt `sensitivity` (T061 text), with internal reason `scope_change_refused`.
2. A record with a parent, or a link, returns `{ allowed: false, reason: "bad_data", field: "scope" }`. This is a third shape next to `Decision`, because bad data is a 400 and not an access refusal. This check comes after the `se_lead` check, so a person without the role learns nothing more about the record.

### More pure rules and small pieces (T038, T047, T060, T062, T063, T070, T072, T073, T079, T086, T115, T116)

**Failing first** (**Observed**):
- `access-settings-change` 27 failed.
- `access-impact-preview` 5 failed.
- `access-logged-read` 7 failed.
- `access-settings-reader` and `siem-rules/access-repair-rule` did not load (module missing).
- `environment-profile-repair-group` 1 of 4 failed. The other three passed first, because the 1.0.0 schema already accepted a profile without the property. The "not one of hubGroupIds" case passed first only because the schema then refused every unknown property; it now passes because of the loader's own rule.

All of them pass now.

**Differences from the task text** (numbering continues the round-2 list):
6. **`decideSettingsChange` takes an eighth, optional argument `repairGroupId`.** The port signature (contracts/access-model-port.md §1) gives the function no way to know which group is the repair group, but AM-16 allows mapping only *that* group. Without the argument, repair mode refuses every mapping (fail closed). The BFF passes `identity.repairAdministratorGroupId` from the profile. **Reviewer note**: confirm, or say where the id should come from. The port document is not changed.
7. **Repair-mode "grants".** A refused repair change is `self_grant_refused` when its value maps a group the token carries, otherwise `action_not_allowed` (AM-16 names both reasons but not the test between them). A restore is checked against the whole last valid version with `checkSettings`, so a version that maps no group to `hub_administrator` is refused naming `identity.hubGroupRoles` (G3 decision 2).
8. **AM-09 (b) is judged per role.** Un-hiding a field, or un-fencing a scope the administrator holds, is refused only when the administrator holds a role other than `hub_administrator` (that role alone sees no business record).
9. **Impact totals: Proposal, reviewer to confirm.** R-12 names the four totals but not how they are counted. A user gains or loses access when a role or a visible (scope, level) cell changes; one user can count in both totals. A record cell counts as becoming visible (or hidden) when a group path that opens it is added (or removed). A path is a role group plus the scope and clearance groups the cell needs. This needs no user list, so production gives the same record totals as simulation. T033's answer key must use the same definition, or T067 will differ.
10. **`loggedReadOf` rows carry `id`.** The port's row type has `facts` and `openedOpinionFields` only, but the result needs `recordIds`, so each row also has `id`. When nothing is logged the result has no `receipt` (a union type), because no dimension decided anything. When several reasons apply, the entry's single receipt is the first of `sensitivity`, `scope`, `field`. `user` is kept in the signature as the port has it, and is not read.
11. **`AccessSettingsReader.read(store)`** takes `Pick<UserRecordStore, "listRecords">`. That is the F-005 gateway's store already bound to the signed-in user, so the reader cannot be handed another identity. A key held twice, or a value that is not JSON, makes the settings unusable rather than picking one value.
12. **T073 schema version, the case that applied:** F-010 has not merged into this branch (**Observed**: `git log --merges`), so the file is edited in place. `schemaVersion` is `enum ["1.0.0", "1.2.0"]`: a 1.0.0 profile stays valid, which is what an additive minor change means; no 1.1.0 is invented. The coordinator reconciles the version at merge. The change request and its approval are DEC-F006-10, approved at G4 (tasks feedback 1 item 4, ADR-001). The simulated profile's repair group is "SIM Hub administrator" (`…8fe5689e23f2`, **Observed** in the generated directory pack). F-004's profile tests pass unchanged (89 tests, **Observed**).
13. **T115/T116 detail key.** The task text says the repair event's detail holds `repair=restore` / `repair=map-repair-group`. The data model (§2 and §8; convergence feedback 1 rule 2, 2026-12-03), which ranks above tasks.md (A4 rule 1), decided `action=repair_restore` / `action=repair_map_group`, and T022's sender emits that. The rule and its tests follow the data model; the near-miss cases are the task's, moved to the `action=` key. **Reviewer note**: confirm.

### T075, built in part (not ticked)

`RecordStoreConnector.changeScopeAndSensitivity` is built:
- It posts the bound action with `If-Match`, and is never retried: `guarded` with no eligible category.
- It refuses a non-team target before any request.
- It refuses a reply property the contract does not declare.

T010's two fault cases now pass, so the full suite is green. The three reply and target cases were added after the code, during the author self-check. They were **not** observed failing first; that they would fail without the code is **Inferred**. T075 stays open for two reasons: the Document `moveStatus` mapping needs RS-16 (T074), and its test line also needs T068's store part, a route test over seeded users.

### T105

**Observed** in this run:
- `python3 governance/scripts/check_residency.py`: `RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded location(s)`. The 12 are warnings about processing locations in the integration catalogue; F-006 adds none.
- `python3 governance/scripts/check_graph_scopes.py`: `GRAPH SCOPE CHECK PASSED: 0 problem(s)`.

No region and no Graph scope is added (D2).

### What is not built in this round, and why

**Blocked on the pack** (G4 note item 5: "Do not merge the base branch or regenerate the pack"):
- **T024 to T035.** T029 must change `data/synthetic/seeds/sys-001.json`, and T031 (f) runs `npm run generate` and writes `data/synthetic/generated/**`. Both are regenerating the pack, so none of their test lines can pass in this run, and their failing tests are not written either. The coordinator merges the base (F-010, F-007), then the whole of Phase 3 runs on the merged pack.
- **Tests and routes over seeded users or the answer key:** T039–T042, T045, T046, T048, T049, T051–T056, T058, T059, T064–T069, T074, T076–T078, T080–T085, T087–T099. Their tests run "for every seeded user", use the answer key's rows, or need roles in the records mock (T046, which needs `sys-001`'s new groups). Building the routes without their tests would break "tests first".

**Polish:**
- T100–T104, T106–T112 and T114 depend on the routes above.
- **T113** ran: `check_traceability.py --feature 006 --stage implement` exits 1. Twelve requirements have no test yet: BI-016, BRU-003, FS-ACC-06, FS-ACC-07, FS-ACC-08, FS-ACC-11, FS-RPT-04, FS-RPT-05, FS-SOC-05, NFR-PERF-02, NFR-RF-04, NFR-RF-05. All belong to the blocked tasks (T064/T068, T065, T080, T083, T091, T092, T101, T111). The report is in `traceability.md`.

## Build round 3 (2026-12-03, continuation run)

**Reading of G4 note 5 (for the reviewer to confirm).** The note holds back only "T035 and the tasks that need its regenerated pack". T029 to T034 regenerate the pack at **2.3.0**, as T031 (f) says; that is not the 2.4.0 regeneration of T035, so they are built in this round. T035 stays open: the base (F-010, F-007) is not merged into `sdd/F-006` (**Observed**: `git log --merges -1` is `cc39da7`). Waiting on T035, by the tasks' own dependencies: T045 and T046, then T058 (on T046), T059 and T078 (on T058), T088 (on T059) and T089 (on T088).

### Phase 3 built: T024 to T034 (T035 open)

- **T024–T028** (tests) were written in the cut-off run and observed failing first (module not found, or file missing). In this run, T024 passes in full; T025, T026 and T027 pass except the parts held for T035 and T046; T028 passes except its 2.4.0 parts.
- **T029** `directory.json` gains an `access` block (persona roles, two scope teams, six owning teams, one placement per account, as test configuration A-04). `generate-directory.ts` appends the eight team groups (DIR-GROUP-013..020) and their memberships after the existing ones, so earlier ids do not change. New check DIR-CHK-11: only active hub users hold a team group, and each held scope has exactly one owning team.
- **T030** `access-settings-seed.ts`: the seven rows are made from the generated groups and appended as `srih_settings` rows 8 to 14. `seed-routing.json` already routes `setting` to SYS-006.
- **T031** `derive-seeded-hub-users.ts` derives the 44 users and the six aliases from the in-memory directory. `seeded-users.ts` only loads `generated/seeded-hub-users.json` and `seeded-user-aliases.json`. The mock readers change: `persona.ts` uses the loaded users and resolves aliases; `server.ts` issues a token per hub user id and per alias, both clearance forms of `UserAccessChanges`, and changes keyed by hub user id; `access-rules.ts` uses per-scope clearance and `holdsColumnProfile`. Tests changed under (d) and (e). Regenerated at 2.3.0.
- **T032** `hub-records.ts` minimum cases:
  - six issues (21–26) whose responsible person is a non-engager;
  - position version 7, drafted by a seeded approver (`_srih_submittedby_value`);
  - two hub-wide canary risks (7, 8), sensitive and restricted, phrase `CANARY-N2-RSK-HUB-<S|R>-7F3A`;
  - 101 retail-facing general issues (1001–1101);
  - Document 1 and link 14 joining person 1 to it (new pack kind `hub-document`, routed by R10).
- **T033** `access-answer-key.ts`: the generator's own copy of data-model §2–§4 and §6. It does not import the hub's access package; the T027 test checks this. It writes `answer-key/access-answer-key.json` (3.2 MB) with 12 scripted events and their entries and 11 refusal cases. The four CON-08 plants are re-pointed to seeded users in `plants.json`.
- **T034** `reconcile-user-sets.ts`. `staff-accounts.ts` now takes its users from the seed. The directory is built before the plants, because the CON-12 plant names a staff account. The generator stops on any stray user or scope. `f008-pack.test.ts` reads the reconciled accounts.

### Decisions and differences in this round (for the reviewer)

4. **Contract files of other features changed (needs a person's decision: a G3 change request, or a reject).** The tasks require that seeds name hub user ids (T031) and that the records seed holds a Document (T032). Three approved schemas forbade both, and no task named them:
   - `specs/005-record-store-connector-and/contracts/records-seed.schema.json`: `responsiblePersonId` and `permittedViewers` take a hub user id (the identity seed's object id pattern) in place of `SEED-USER-nnn`, and `srih_documents` is added to the entity sets.
   - `specs/048-local-data-pack-at/contracts/local-pack.schema.json`: `seededUserId` is the same object id pattern, and kind `hub-document` is added.
   - `specs/048-local-data-pack-at/contracts/plants.schema.json`: a CON-08 plant names hub user ids, and every other plant keeps the two personas.

   Without these changes, F-005's `records-seed-forms` test and F-048's `local-pack` test fail. Each change is the smallest that fits the approved task text.
5. **Access answer key file.** It is a separate file, `answer-key/access-answer-key.json`, of the schema's shape. It is not an `accessExpectations` field inside `answer-key.json`, because that file is an array that F-003, F-005 and F-008 tests read.
6. **Records-seed viewers are unchanged** (still the pack's mock personas). `recordsConnectorTests` uses the scope and clearance step only. Both move to the role-aware rule with T046, so `records-mock-access-decision.test.ts` (T027) stays red until T046, as its test line says.
7. **F-005 and F-004 tests adjusted on purpose, each keeping a grant and a refusal:**
   - `record-validation-reference.test.ts` (T-DM-13): the seven FS 5.4 settings are checked apart from the seven access rows.
   - `directory-labels.test.ts`: the eight team groups are named "SIM team …" or "SIM owning team …", and the persona groups are checked as before.
   - The T026 tests gained `$select`, which the mock requires.
8. **Simulation cast reconcile (Proposal).**
   - A client person `sim.<key><NN>@…` is the NN-th seeded user, by hub user id, holding its role. The roles map as: engager → engager; approver and pam-approver → approver; support-administrator → support_admin; retail-probe-user → persona `retail-side-probe-user`.
   - An official `official.NNN@…` needs the NNN-th Gov-Sim mailbox account.
   - Scope labels: `network`, `retail-facing` and `engagement` (→ network) are team scopes; `policy`, `general` and `restricted` → `hub-wide`.
9. **Import cycle fixed:** `SeededHubUserEntry` is declared in `seeded-users.ts`, the loader that reads the file, so dependency-cruiser reports no cycle.
10. **Identity seed review pending.** The regeneration added generation GEN-005 to `directory/generation-log.json`. Until a person writes `governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml` (human-owned), these tests fail by design: F-004's TS-MOCK-06, F-043's two local-start tests, F-005's T-SEED-04 and T-OFF-01 (which runs T-SEED-04), and the loader part of T028.
11. **`npm run type-check`** reports one error, in `tests/unit/records-mock-access-decision.test.ts` (T027): it imports `canSeeRecord`, which T046 adds. T031's "type-check exits 0" is therefore met except for that fail-first file.

### T031 search (g)

- `grep -rln "SEED-USER-00" apps/ services/ connectors/ packages/ mocks/ scripts/ data/synthetic/*.ts` gives:
  - `mocks/record-store/server.ts` and `mocks/shared/persona.ts`: comments only (alias resolution);
  - `scripts/start-local.ts`: unchanged, works through the alias;
  - `data/synthetic/seeded-user-aliases.ts`: the profiles;
  - `data/synthetic/seeded-users.ts`: a comment.
- `grep -rln "SEED-USER-00" tests | wc -l` gives 41. These are the 37 of the task, the T024–T027 test files, and `records-samples.ts`, which now resolves the alias.
- `grep -rn "personaId" mocks/ | grep -i "seeded\|findSeededUser"`: every lookup of a seeded user goes through `findSeededUser` or `resolveSeededUserId`. These are `server.ts` 219, 245, 248 and 315; `run-manager.ts` 116 and 184; and `persona.ts` 100–102 and 139.
- `grep -rln "hasOpinionColumnProfile"` outside `generated/` gives no file.

### Checks after T034 (Observed, this run)

- `npm test`: 3262 passed, 25 failed. The failures are:
  - the 7 that failed before this run (bicep templates and the F-043 proxy log);
  - the identity-seed review (item 10);
  - T-GEN-04 2.4.0 (T035);
  - the T-ACC-04 file (T046);
  - F-004's "profile lists every hub group" (T045, which lists the eight groups in the profile).
- `npm run generate`: exit 0, `srih-local-pack 2.3.0`.

## Build round 4 (2026-12-03, continuation run after a context cut)

### Ticked in this round

T039, T040, T041, T048, T051, T052, T053, T054 and T065. Each test line passes in full (**Observed**).

### Built, but not ticked (with the reason)

| Task | What is built | Why it stays open |
|---|---|---|
| T042 | Injection and token tests; every part passes but one | The directory-call counter part needs T045 (identity mock counter), which waits on T035. |
| T049 | `GET /api/v1/me/access`, request validation (no body where none is taken; the settings routes read at most 4,000 characters and refuse any undeclared property) | Its test line includes T042, which waits on T045. |
| T059 | The second check and masking on read, list, search, changes and export (`access.mismatch` diagnostic) | Its test line needs T055, which needs T058 and T078 (T046 chain). |
| T066 | `tests/security/access-fail-closed-and-repair.test.ts`. T-FC-01 (missing, invalid, incomplete, no administrator: every business user refused), T-FC-03 map-repair-group and T-FC-04 (five repair-mode refusals) pass | **Restore fails.** See "AM-16 restore: source gap" below. |
| T067 | `tests/integration/access-impact-route.test.ts`. Four totals only, no id, 403 for a non-administrator, 400 outside the contract, 503 with no totals when `countRecords` times out (slow) or is throttled past the budget, and the route stops at the first failed count (the mock sees one count call). These pass. | "The four totals equal the answer key's": the answer key holds no impact totals until T035's regenerated pack. The test compares the user totals with the pure preview over the seeded users instead. |
| T076 | `services/bff/src/api/access-settings-routes.ts` (GET, PUT normal and repair, impact), wired into `server.ts` (methods GET, PUT and POST) | Its test line is T065, T066 and T067; T066's restore and T067's answer-key part are open. |
| T082 | `tests/security/access-log-unavailable.test.ts`. Restricted and ring-fenced sensitive reads, an export and a change get `log_unavailable` with nothing returned, changed or held. 50 general reads are held, the 51st fails closed (`queue_full`), and the 50 are written once each with `lateWrite=true`. A change writes `allowed` before the store call and `failed` after a store failure. All pass. | The task also names a settings change and a scope change with the log down. The settings change in normal mode is refused before saving by the route code (`log_unavailable`), but no test of it runs with the log forced down yet. The scope change waits on T068. |
| T087 | `AccessLog.hold`: at most 50 entries, written on the next successful write with `lateWrite=true`, `queue_full` diagnostic (`tests/unit/access-log-hold.test.ts`, observed failing first). The repair route holds its entry when the log is down and replies `logEntry: held-for-late-write`. | `query` (by record or period, gap detection), RS-15's reviewer list in the mock and CON-08's entry list are not built. Its test line needs T083's gap part (T089 routes). |
| T088 | Logging steps in `AccessControlledRecords`, in port §3 order. A read is logged after masking by `loggedReadOf`, and the entry is written before the reply. A general read is held (AM-14). Export is always logged. A change is logged before the store call, with a `failed` entry after a store failure. `adminRole=` is set for the administrator and support roles, on refusals too. The event follows the entry, and a failed send is the `event_send_failed` diagnostic. | Its test line is T080, T082 and T085, and T080 and T085 are not written. **Search hits are not logged yet**: one search covers several tables, while the logging step takes one. |

### Not built in this round

- **T064, T068, T074, T075, T077.** The bound action's allowed path needs roles in the records mock (T046, T035 chain).
- **T069, T078.** These need T058.
- **T080, T081, T083, T084, T085, T089.** These are the access-log query and routes, the export, and the event and receipt suites, and are larger than this run could finish.
- **T090–T098.** These are the background service, the one-decision test, the ring-fencing pack, the mock description and the identifiers.
- **T099–T104, T106–T112, T114.** These are polish. T113 ran (see Checks).

**The run stopped here on its budget (A1), not on a blocker.** Every remaining task above is buildable except the T035/T046 chain.

### AM-16 restore: source gap (Needs input)

The contract says "restoring the last saved valid version of the settings" (changeAccessSetting; research R-05: "the change history of the row is the durable backstop"). F-005's change history entry is `{action, by, at}` (`ChangeHistoryEntry`, F-005 contract). It holds no old or new values, so the BFF cannot find the last valid version. `decideSettingsChange` already takes `lastValidVersions` and refuses a version with no administrator mapping (G3 decision 2; T060 passes). The route passes `undefined`, so every restore is refused 403.

**Options for a person:**
- (a) F-005 adds values to the change history. This changes F-005's contract.
- (b) The BFF keeps the last valid settings it read, in memory or in a hub table. This is a new store, so it needs an ADR.
- (c) The restore takes a version id from the platform's audit. This is sandbox only.

No option is chosen here.

### Other decisions and differences in this round (for the reviewer)

1. **RS-14 id clash.** F-008's merged mock uses RS-14 for table privileges, and F-006's overlay contract uses RS-14 for the bound action. Nothing was renamed. A person decides which id moves.
2. **Door value.** Entries and events say `backend-for-frontend`, as F-006's contract and data model say. F-008's door registry uses `bff`. This is not reconciled; T096 is open.
3. **Connector default contract (outside the task files).** `RecordStoreConnector` now defaults to `loadAccessContracts()` (F-005's slice plus the overlay). Before this change, a connector made with defaults refused `appendAccessLogEntry` as `bad_data`. F-005's suites still pass (**Observed**, full run).
4. **F-004 auth decision.** The `group_claim_missing` and `no_hub_group` refusals now return the verified `objectId`. The server then logs the refusal with the service identity (AM-13). The 403 reply and F-004's log line are unchanged, and F-004's suites pass.
5. **Problem kinds added**: `conflict` (409) and `incomplete_settings` (422, with `field`), as in the contract's Problem enum. `sendProblem` takes an optional `field`.
6. **Hashes.** `oldValueHash` and `newValueHash` are the SHA-256 of the value's JSON text (`JSON.stringify` of the parsed value). **Assumption**: the contract does not say which text is hashed.
7. **Repair detail.** The log entry's detail holds `repair=map-repair-group` or `repair=restore`; the contract's detail pattern allows the `repair` key. The event's detail holds `action=repair_map_group` or `action=repair_restore`, as decided in build round 2 item 13.
8. **A refused read of the settings** is logged with action `read` and table `srih_setting`, and a refused change with action `settings-change`. An incomplete change (422) is not logged as a refusal. **Proposal**: the reviewer confirms that a 422 is a validation reply, not a refusal.
9. **No start wiring.** `services/bff/src/start-backend.ts` does not pass `access` services yet: there is no on-behalf-of token source for the store (`storeTokenFor` is injected). A started backend therefore answers 503 on every F-006 route (fail closed). **Proposal**: wire it in the task that adds the on-behalf-of exchange. Only the tests wire the services (`tests/support/access-backend.ts`).
10. **Rate limit in the route suites.** `tests/support/access-backend.ts` raises the profile's limit for those suites, because they send every seeded user through each route from one address. F-004's own tests still prove the limit.
11. **Canaries.** Of the 40 pack canaries in the T052 sweep, 19 sit in INT items of the records seed and 21 in SRC items of other systems' seeds. The sweep reads the 19 through every route as every user.
12. **Fail-first evidence.** Most tests were observed failing first: route 404, missing module, `hold` not a function, or `log_unavailable` expected but not given. Where the code came first (T066's repair parts), a mutation check was used: `mayRepair` was made to return `false`, T-FC-03 failed, and the change was reverted (**Observed**). One case was added during the author self-check, after the code: T067's "outside simulated mode, the user totals are null". It was **not** observed failing first; that it would fail without the code is **Inferred**.

### Checks after this round (Observed, this run)

- `npm test`: 3353 tests, 3324 passed, 20 failed, 9 skipped. The failures, all known or blocked:
  - T-ACC-04 ×10 (T046);
  - T-GEN-04 ×2 (T035);
  - GEN-005 review ×4 (TS-MOCK-06, F-043 local start ×2, T-SEED-04);
  - T-OFF-01, which replays the F-005 suite, so the T-ACC-04 failure shows here too;
  - F-004's "profile lists every hub group" (T045);
  - T042's directory counter (T045);
  - T066 restore (source gap).
- `npm run lint`: passed.
- `npm run type-check`: one error, the T027 fail-first import of `canSeeRecord` (T046).
- `check_residency.py`: PASSED, with 0 region problems and 12 unrecorded locations (warnings, none added by F-006).
- `check_graph_scopes.py`: PASSED, with 0 problems.
- `check_traceability.py --feature 006 --stage implement`: FAILED, with 11 requirements without tests: BI-016, BRU-003, FS-ACC-06, FS-ACC-07, FS-ACC-08, FS-RPT-04, FS-RPT-05, FS-SOC-05, NFR-PERF-02, NFR-RF-04 and NFR-RF-05. FS-ACC-11 is now covered by T065. Each of the 11 belongs to an open task: T064/T068, T080, T083, T091, T092, T101 or T111. The report is regenerated in `traceability.md`.
- `npm run build` (`validate-foundation.ts`): passed, "all placeholders build-accepted".
- Security scan: `package.json` has no scan command (**Observed**), so none was run. T106 (scan and threat-model mapping) is open.

## Build round 5 (2026-12-03, continuation run)

**Gate** (**Observed**): `check_gate.py --feature 006 --gate G4` exit 1, G3 **STALE** only for `data-model.md`, `plan.md`, `threat-model.md`, `contracts/access-bff.openapi.yaml`, `contracts/access-model-port.md` and `contracts/record-store-access.openapi.yaml`, the same six as round 4. Carried on under AGENTS.md "Stale approvals during implement and converge". The base (F-010, F-007) is still **not** merged (**Observed**: `git log --merges -3`, latest `cc39da7`), so T035 and its chain stay open (G4 note 5).

**Baseline at the start** (**Observed**, full suite): 3354 tests, 20 failed, the same 20 as round 4's end.

### Ticked in this round

T090, T091, T092, T094, T095, T096, T097, T099, T101, T103, T109, T110. Each test line passes (**Observed**), except T110, whose test is the product owner's reading at G5 (the draft exists).

### Fail-first evidence

| Task | Seen failing first (**Observed**) |
|---|---|
| T094 | 2 of 9 failed: `EVENT_ONLY_DOORS` undefined (no `background-service`), and the pack check, which then read stakeholder link roles (D2) as security roles; the test was narrowed to F-008's staff `persona` values (a test defect, not product) |
| T090 | Suite did not load: `adapters/access-decision-source` missing |
| T092 | Suite did not load: `ring-fencing-surfaces` missing |
| T099 | Its two fixture cases (a key dropping `own_draft`, test texts dropping `hidden_field`) report exactly that reason; the real-key cases pass. No product code was needed: the 11 reasons already had cases and tests |
| T091 | Written after T095's adapter. It failed first only because it compared receipts the BFF surface does not return (test defect, fixed to compare decisions). That it would fail without T095 is **Inferred** (the module would be missing) |
| T101 | Not a pass/fail test (no approved budget). It failed once because the seed file holds each settings row twice and the reader treats a duplicated key as unusable; the helper now keeps each row once |

### What was built

- **T094/T096** `background-service` is a `DoorId` (`data/synthetic/simulation-cast.ts`) and is listed in `EVENT_ONLY_DOORS` of `mocks/ring-fence-probe/door-registry.ts`, **not** in `DOORS`: the probe attacks only the seven doors a retail identity could reach. F-043's probe tests pass unchanged (**Observed**: `probe.test.ts`, `probe-result-rule.test.ts`, `simulation-cast.test.ts`).
- **T095** `AccessDecisionSource` port and adapter. The adapter reads the settings with the BFF's own `createAccessSettingsReader` (R-02, "the same settings read") and decides `edit` on the configuration class (A-09) with `accessOf` and `decideAction`. A refusal is logged through the BFF's `logRefusal`, which now takes an optional `door` (default `backend-for-frontend`). `TriggerPolicy` and `HeldAsideActions` ask it for persons; `scenario-engine` and `test-runner` keep F-012's simulation rule. `VerifiedCaller` gains an optional `groups`. All 18 F-012 background test files pass with no change to them (**Observed**, 77 tests): the harness now passes the decision source and gives each person token the groups of a seeded holder of its role.
- **T092/T097** `tests/security/ring-fencing-surfaces.ts` (16 surfaces, each with its role rule and test; the rule for later surfaces) and the pack test. End early: F-008's route, an active elevation, each of the nine roles held by a seeded user who is not the requester gets 404 and one `access.denied`; the requester gets 200 (**Observed**).
- **T099**, **T100** (built, not ticked), **T101**, **T103**, **T109** (`docs/runbook-f006.md`), **T110** (`docs/release-notes/F-006.md`), **T104** (sequence 6 corrected and test names added; not ticked).

### Differences from the task text (numbering continues round 4's)

13. **T090's files.** The task names `tests/unit/background-manual-trigger.test.ts` and `tests/integration/background-held-aside.test.ts`. The first does not exist (F-012's is `tests/integration/background-manual-trigger.test.ts`); F-012's role parts live in `background-trigger-rule.test.ts` and `held-aside-actions.test.ts`. They were switched through `tests/support/background-harness.ts`, which builds every caller, so none of those files changed. `createTestRoleCheck` was already used only by `tests/unit/stand-ins.test.ts` (R-15), which tests the stand-in itself and is kept.
14. **Files outside T095's list**: `services/background/src/domain/ports/caller-verifier.ts` (`groups`), `services/bff/src/access/refusal-log.ts` (`door`), `tests/stand-ins/mock-token-caller-verifier.ts` (groups on a token), `tests/support/background-harness.ts`, `scripts/start-background-simulated.ts` (the decision source and the administrator's groups; otherwise its printed administrator token would be refused), and the new helper `tests/support/seeded-access-settings.ts`.
15. **No decision source means refusal.** `startBackgroundService` without `access` refuses every person a job action (fail closed). **Reviewer note**: a client environment must pass a source whose store reads as the caller; that wiring waits with the on-behalf-of exchange (round 4 item 9).
16. **T091 scope.** The background service is asked one question (`edit` on configuration for a job action). The test compares the two decisions on the 44 answer-key `job-action`/`edit` cases and both against the key; other actions have no background counterpart.
17. **T100 config file.** The offline run needs its own include list, so `vitest.access-offline.config.ts` (repository root, beside F-005's `vitest.offline.config.ts`) and the fixture `tests/fixtures/offline/outbound-call.fixture.ts` were added; neither is in T100's file list. The fixture uses 192.0.2.1 (RFC 5737, a documentation address).
18. **T092's surface list** names two tests not built yet (T068, T084), marked "not yet built" in the list.
19. **T111's search** finds `ust_support_admin` in two test files, both refusal fixtures (`generator-access-reconcile.test.ts:70-72`, `access-role-identifiers-usage.test.ts:102-109`); product folders hold none. The test line says the search finds nothing, so T111 is not ticked. **Reviewer note**: accept the fixtures, or say how the refusal should be tested without the name.

20. **F-012's port inventory changed on purpose.** `tests/integration/nothing-leaves.test.ts` lists the background service's port files exactly; T095 adds the planned `access-decision-source.ts` (port §6), so the list now holds eleven. The scan that no background file makes an outbound call is unchanged and covers the new adapter (it passes, **Observed**).

### Checks after this round (Observed, this run)

- `npm test` (full, JUnit report): 3383 tests, 22 failed. After the `nothing-leaves` inventory fix (re-run, passes), 21 remain: the 20 of the round-4 baseline (T-ACC-04 ×10, T-GEN-04 ×2, GEN-005 review ×4, T-OFF-01 of F-005, F-004's "profile lists every hub group" (T045), T042's directory counter (T045), T066 restore) and T100's grant part, which fails only because those tests fail.
- `npm run build`: passed ("all placeholders build-accepted").
- `npm run lint`: passed.
- `npm run type-check`: the one known fail-first error (`canSeeRecord`, T027/T046).
- `check_residency.py`: PASSED (0 region problems, 12 unrecorded-location warnings, none added by F-006). `check_graph_scopes.py`: PASSED.
- `check_traceability.py --feature 006 --stage implement`: FAILED, six requirements without a test (T113 above).
- Security scan: no scan command in `package.json` (`not run`).
- `tasks.md`: only `[ ]` → `[X]`/`[x]` changes (**Observed**, `git diff --word-diff=porcelain`).

### Not ticked, with the reason

| Task | State | Why |
|---|---|---|
| T035 and its chain (T042, T045, T046, T049, T055, T056, T058, T059, T064, T066's restore, T067, T068, T069, T074 to T078, T087, T088, T093, T098) | As round 4 | Base not merged (G4 note 5); the records mock carries no roles until T046. T066's restore also needs a person's decision (round 4, "AM-16 restore: source gap") |
| T080, T081, T083, T084, T085, T089 | Not built | Reading the log needs RS-15's reviewer-only list in the records mock, which needs the mock to know the reviewer's role (T046). Every log-route, export and "who saw what" test reads through it |
| T082 | As round 4 | Its scope-change case waits on T068 |
| T100 | Built | The fixture part passes; the grant part fails only on the known blocked tests (T-ACC-04 ×10, T-GEN-04 ×2, T-FC-03 restore, T042 counter). No F-006 suite tried to leave the computer (**Observed**) |
| T102 | Not built | Its four hops include the CON-08 call and the event of a route that writes through the store; the routes that would show it end to end (T077, T089) are not built |
| T104 | Partly | Sequences 3 and 5 have no test yet; the connector and mock `SPEC.md` deltas (D11, D15) are for RS-14, RS-16, RS-17 and the reviewer list, which are not built. ADR statuses still read "proposed": accepting them is the architect's, not changed here |
| T106, T107, T108, T111 | Written below | Each row is filled; rows whose test is not built are marked so, so the test lines ("every row names a passing test or is sandbox") are not met yet |
| T112 | Not run in full | Needs T078's `check:access-platform` and the 2.4.0 pack |
| T113 | Run | `TRACEABILITY FAILED`: six requirements without a test (below) |
| T114 | Updated | The section below covers what is built; it is completed when the rest is |

### T106 threat-model checks (D04)

**Security scan**: `package.json` has no scan command (**Observed**), so none was run (`not run`).

| Threat | Test | Result this round |
|---|---|---|
| S-01, L-08 | T-INJ-01 `tests/security/access-injection.test.ts` | Pass (**Observed**; its T045 counter case fails, blocked) |
| S-02, S-03 | T-TOK-01/02 `access-injection.test.ts` | Pass |
| S-04 | T-ACT-03 `access-privileged-roles.test.ts` | Pass |
| S-05 | T-FC-01 `access-fail-closed-and-repair.test.ts` | Pass |
| S-06, S-33, S-34, S-07, S-08 | T-SET-03 to T-SET-08 `access-settings-routes.test.ts`; T-FC-04 | Pass; S-07's store side is sandbox |
| S-09, S-30 | T-VIS-01/03 `access-visibility-routes.test.ts`, T-CAN-01/02 `access-canary-sweep.test.ts`, T-CNT-01 `access-counts.test.ts` | Pass |
| S-10 | T-MASK-01/03 `access-hidden-fields.test.ts`, T-CNT-01 | Pass |
| S-11 | T-ACT-04/05 `access-privileged-roles.test.ts` | Pass |
| S-12, S-13, S-35 | T-SCH-01 to T-SCH-06 | Unit part passes (`access-scope-change.test.ts`); route and store parts **not built** (T064, T068) |
| S-14, S-29 | T-LOG-07, T-LOG-12, T-LOG-13 `access-log-unavailable.test.ts` | Pass |
| S-15, S-16, S-17, S-26 | T-LOG-05, T-LOG-06, T-LOG-11 `records-mock-access-log.test.ts`, `record-store-service-identity.test.ts` | Pass; real privileges are sandbox |
| S-18, L-02, L-04 | T-LOG-04 | **Not built** (T080) |
| S-19, L-03 | T-RCP-01, T-LOG-09 | **Not built** (T083, T085) |
| S-20, S-31 | T-RCP-02, T-RCP-03 | T-RCP-03 passes (`access-log-writer.test.ts`); T-RCP-02 **not built** (T085) |
| S-21, S-36 | T-EVT-02 `access-security-events.test.ts` | Pass |
| S-22, L-06 | T-EVT-01 | **Not built** (T085) |
| S-23 | T-BG-01 `background-access-decision.test.ts` | Pass (this round) |
| S-24 | T-KEY-01 `answer-key-not-loaded.test.ts` | Pass |
| S-25 | F-004's tests | Pass |
| S-27, L-05, L-09 | T-IMP-01/02 `access-impact-route.test.ts` | Pass, except the answer-key totals (T067, T035) |
| S-28, L-07 | T-EXP-01 to 03 | **Not built** (T084) |
| S-32 | T-FC-03, T-FC-04, T115 | Map and refusals pass; restore **fails** (source gap); T115 passes |
| L-01 | T-LOG-02 | Unit part passes (`access-logged-read.test.ts`); route part **not built** (T080) |
| Timing (CHK036), real store privileges | — | Not provable in simulation (sandbox) |

### T107 hand-off: what a person must run in sandbox mode

| Item | Owner | Evidence it produces |
|---|---|---|
| The F-006 access suites with `mode=sandbox` against the UST tenant's store | Tech lead | Test report labelled sandbox |
| `npm run check:access-platform -- --mode sandbox` (SC-019 stays "not run" until then; the script is T078, not yet built) | Security lead | Named differences in owning teams, column profiles and record owners |
| The certification items of `S/connector-impact.md` §5 | Tech lead | Certification checklist |
| [Confirm] the bound action shape against the vendor documentation (DEC-F006-04) | Architect | Note in ADR-003 |
| The service identity's rights as a Dataverse application user: create-only on the log, count-only, refused all else (DEC-F006-20) | Security lead | T-LOG-11 run in sandbox |
| Column security through the Web API (FS O15) | Compliance owner | T-MASK-01 run in sandbox |
| **Record owner = owning team** on the real store (FR-009): each record's owning team is the one its scope and level name; `--mode sandbox` reports any mismatch | Security lead | Platform match report |

### T108 NFR verification (D05)

| NFR | Result this round |
|---|---|
| NFR-001, NFR-INT-09 | **Observed** early warning: T-OFF-01 for F-006 (`access-offline.test.ts`) shows no outbound call; the run fails only on the known blocked tests |
| NFR-002 | **Observed**: T-REF-01 passes (11 reasons, each with a case and a test) |
| NFR-SEC-A03 | **Observed** early warning: T-ACT-02 passes (`access-role-matrix.test.ts`); sandbox not run |
| NFR-SEC-A12 | **Observed**: T-INJ-01 and T-ROLE-03 pass |
| NFR-SEC-L01, NFR-SEC-L04 | T-LOG-05 passes (**Observed**); T-LOG-01 not built (T080); store time is sandbox, not run |
| NFR-DAT-02 | **Observed** early warning: T-LOG-06 passes in the mock; real privileges sandbox, not run |
| NFR-RF-01 | **Observed**: T-RFP-01 passes (this round) |
| NFR-PRV-04 | **Observed** early warning: T-MASK-01 passes; T-LOG-02 unit part passes, route part not built; column security sandbox, not run |
| NFR-INT-11 | Not run (sandbox, by a person) |
| P-ACC-01 | **Observed** early warning: median 0.89 ms, p95 1.00 ms over 200 requests (in-memory store), `.sim-output/performance/p-acc-01.json` |

### T111 items left to others

| Item | Carrier |
|---|---|
| AI context rules FS-ACC-06; NFR-AI-11, NFR-AI-12 not triggered (no AI runs) | F-019 |
| Document rules FS-ACC-07 and the file move | F-007 |
| Joiners and leavers FS-ACC-09 | F-009 |
| Privileged access NFR-SEC-A05 | F-008 |
| Recertification NFR-SEC-A08 | P-03 |
| Log retention NFR-DAT-01, NFR-DAT-03 | A-07, compliance owner |
| Dataverse capacity NFR-LIC-02 | Cost model |
| Reports FS-RPT-04 | F-027 |
| Feed and notifications FS-SOC-05 | F-035, F-032 |
| Drafts BRU-03 | P-02 |
| Release re-run NFR-RF-04 | F-036 |
| **Open item for the next replanning** (tasks feedback 2 item 6, N1): the owner rule for `hub-wide` and `network-and-retail-facing` records | Next replanning |

- NFR-INT-06: `git diff --stat main -- apps/` prints nothing (**Observed**): no change to the web app, no direct call added.
- SC-016's F-008 clause (no new work): F-008 uses the F-006 identifiers (`services/bff/src/api/elevation-routes.ts:16-17`, `data/synthetic/pack-additions-types.ts:6`, `mocks/sys-011-security-monitoring/rules/admin-restricted-read.ts:6`; **Observed**).
- `grep -rl ust_support_admin services packages mocks data connectors apps tests`: two test files, both refusal fixtures (difference 19).

### T113 traceability (Observed)

`check_traceability.py --feature 006 --stage implement` exit 1. Six requirements without a test (11 in round 4): BRU-003 and FS-ACC-06 (carried by others, T111), FS-ACC-07 (T064, T068), FS-ACC-08 and FS-RPT-05 (T080), NFR-RF-05 (T083). The report is regenerated in `traceability.md`.

## Build round 6 (2026-12-03, continuation run)

**Gate** (**Observed**): `check_gate.py --feature 006 --gate G4` exit 1, G3 **STALE** for the same six plan documents as rounds 4 and 5 (`data-model.md`, `plan.md`, `threat-model.md`, `contracts/access-bff.openapi.yaml`, `contracts/access-model-port.md`, `contracts/record-store-access.openapi.yaml`). Carried on under AGENTS.md "Stale approvals during implement and converge" and G4 note 3. **Base still not merged** (**Observed**: `git log --merges -1` is `cc39da7`; `data/synthetic/config/pack.json` reads `packVersion` 2.3.0). Under G4 note 5, T035 and its chain stay open and the run does not stop for it.

### What was checked this round

Every open task was read against its "depends on" list and what the records mock can do today (**Observed**: `mocks/shared/persona.ts` gives a seeded user no `groupIds`; `listAccessLogEntries` in `mocks/record-store/operations.ts` refuses everyone because no user carries a role). The finding of round 5 holds: every open task but T081 needs the records mock to know a user's roles (T046, which depends on T035), the regenerated 2.4.0 pack (T035), or a person's decision (T066 restore, "AM-16 restore: source gap"). T081 was the one task whose parts mostly do not need roles, because the store refuses its operations to every user whatever their role.

### T081, built, not ticked

`tests/security/access-log-integrity.test.ts`, 59 cases. **Observed**: 58 pass, 1 fails.

- Pass: for each of the nine roles (its seeded holder with the lowest id, from `access-answer-key.json`) and the service identity, update and delete of an entry through the store are 403 and the entry is unchanged; through the backend-for-frontend, PATCH, PUT and DELETE on `/api/v1/access-log/entries/{id}` are 404 and the entry is unchanged; a create sending `createdon` or `createdby` is 400 and nothing is kept, and a create without them gets both from the store; the service identity creates an entry and counts records (200), and is refused reading the log and list, read, update, delete and link on all 23 tables the F-005 contract declares, with no row count changed; for each role, a user token is refused `createAccessLogEntry` and the count query (403) and no entry is written.
- **Fails**: "the bound scope action is 403 for the service identity on every table". The mock answers 404 because it does not serve the bound action yet (RS-14, T074, which waits on T064 and the T046/T035 chain). The case was kept apart from the 23 table cases so only this part shows red.
- **Fail-first** (**Observed**, mutation check): the code under test was built in T011/T019, before this suite. `accessLogChangeRefusal` in `mocks/record-store/record-rules.ts` was changed to answer 204; 11 cases failed (the nine roles, the service identity, plus the bound action case); the change was reverted.

### Differences from the task text (numbering continues round 5's)

21. **T081 "through the BFF".** The BFF contract declares no change or delete of an access log entry, so the backend has no such route: the test expects 404 and an unchanged entry, not 403. The 403 refusal is the store's (RS-15), proved in the same suite. **Proposal**: the reviewer confirms that "no route" is the intended refusal at the backend.

### Not ticked, with the reason

As round 5's table, plus T081 above. No other task moved: each still needs T035 (base merge by the coordinator), T046 (roles in the records mock, after T035), or the AM-16 restore decision.

### Checks after this round (Observed, this run)

- `npm test` (full): 3442 tests, 3411 passed, 22 failed, 9 skipped. The 22 are round 5's 21 (T-ACC-04 ×10, T-GEN-04 ×2, GEN-005 review ×4 (TS-MOCK-06, F-043 local start ×2, T-SEED-04), F-005's T-OFF-01, F-004's "profile lists every hub group" (T045), T042's directory counter (T045), T066 restore, and T100's grant part), plus T081's bound action case (T074). No new failure outside these.
- `npm run build`: passed ("all placeholders build-accepted").
- `npm run lint`: passed.
- `npm run type-check`: the one known fail-first error (`canSeeRecord`, T027/T046).
- `check_residency.py`: PASSED (0 region problems, 12 unrecorded-location warnings, none added by F-006). `check_graph_scopes.py`: PASSED.
- `check_traceability.py --feature 006 --stage implement`: FAILED, the same six requirements without a test as round 5 (BRU-003, FS-ACC-06, FS-ACC-07, FS-ACC-08, FS-RPT-05, NFR-RF-05); `traceability.md` regenerated.
- Security scan: `package.json` has no scan command (`not run`).
- `tasks.md`: unchanged this round (no task's test line passes in full).

### What a person must do for the build to move

1. **Coordinator**: merge F-010 then F-007 into `sdd/F-006` (G4 note 5). That unblocks T035, then T045/T046 and everything that needs roles in the records mock (T042, T049, T055 to T059, T064, T067 to T069, T074 to T078, T080 to T089, T093, T098, and the last case of T081).
2. **Product owner / architect**: choose an option for the AM-16 restore source gap (round 4), which T066 and T076 need.
3. **Reviewer**: decide on round 5 item 19 (`ust_support_admin` in two refusal fixtures, T111) and round 6 item 21 (404 at the backend for a log change).

## Plan documents updated

Every one of these was named by its task, except the three schemas of "Decisions and differences in this round" item 4, which are listed here for a person to accept or reject:
- `specs/006-access-model/test-strategy.md` (T103: T-FC-03 case (c), G3 decision 2) and `specs/006-access-model/threat-model.md` (T103: §5 queue-loss row accepted at G3, decision 3). `plan.md`'s P6 row already reads PASS under constitution 1.2.0 and matches what was built, so it was not changed. These two files are re-approved at G5.
- `specs/005-record-store-connector-and/contracts/records-seed.schema.json`, `specs/048-local-data-pack-at/contracts/local-pack.schema.json` and `specs/048-local-data-pack-at/contracts/plants.schema.json` (build round 3; not named by a task).
- `specs/004-sign-in-with-entra/contracts/environment-profile.schema.json` (T073, F-004's contract, additive).
- `specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml` and `pack-additions.schema.json` (T116: `access_repair` added to the rule enums, additive to F-008's merged contracts).
- `specs/006-access-model/traceability.md` (T113's report, regenerated by the script).

No plan document of F-006 itself was changed (build round 4 included). Build round 4 changed no contract file.

Revise round 1 (pr feedback 1), each directed by the feedback:
- `specs/006-access-model/data-model.md` §8, `contracts/access-bff.openapi.yaml` (detail pattern) and `packages/canonical-model/schemas/access-log-entry.schema.json`: the `refusal` detail key (item 9).
- `specs/006-access-model/contracts/access-answer-key.schema.json`: `packVersion` 2.4.0 (item 1, T035).
- `specs/010-web-app-shell/contracts/environment-profile.schema.json` and `specs/004-sign-in-with-entra/contracts/environment-profile.schema.json`: 1.2.0 = 1.1.0 plus `identity.repairAdministratorGroupId`, additive (item C, DEC-F006-10).
- `specs/006-access-model/change-requests.md` (new): CR-F006-01, -02, -03.
- `docs/architecture/architecture.md`, `connectors/record-store/SPEC.md`, `mocks/record-store/SPEC.md` (T104).
- `specs/006-access-model/traceability.md` (regenerated by the script).

Revise round 2 (pr feedback 2), each directed by the feedback:
- `specs/006-access-model/architecture/ADR-001` to `ADR-006`: status "accepted" (decision 5).
- `specs/006-access-model/change-requests.md`: CR-F006-04 (item 5); decisions 6 and 7 on CR-F006-01 and -02; decision 8's reading of CR-F006-03 condition 2.
- `specs/006-access-model/tasks.md`: ten boxes `[ ]` → `[-]` with the suffix the feedback gives (items 5 and 7), three ticked (item 4).
- `specs/006-access-model/traceability.md` (regenerated by the script).
- No contract changed. The scope change route's 403 is in its contract already (`changeRecordScopeAndSensitivity`, response 403).

## Earlier reading notes (build rounds 2 to 5)

**Superseded** by "How to read this change" at the top of this file (T114). Kept as history: file names below predate the revise-round split of `access-controlled-records.ts` into seven files.

Read the pure package first, in this order. Each file is small, imports only the ones before it, and has a header naming its rule ids:
1. `packages/access-model/vocabulary.ts`: roles, actions, scopes, levels, receipts and refusal reasons.
2. `settings.ts`: the seven setting rows and `checkSettings`, which fails closed.
3. `user-access.ts`: `accessOf`, a user's roles, scopes and clearances from token groups and settings.
4. `role-rights.ts`: the data-model §3 table as data; no rule is a branch.
5. `visibility.ts`: `canSee` and `linkScopeOf`.
6. `decide-action.ts`: `decideAction`, in the fixed order no role → visibility → own draft → table.
7. `areas.ts`: `areasFor`.
8. `scope-change.ts`, `settings-change.ts`, `impact-preview.ts`, `logged-read.ts`: the AM-07, AM-08/09/16, R-12 and AM-11 decisions.

Each has a unit test of the same name under `tests/unit/access-*.test.ts`, with the rule id in the test name.

Then the edges:
- `services/bff/src/access/` holds the settings reader, the log writer, the security events and the outbox sender.
- `connectors/record-store/record-store-connector.ts` holds the service context, the two service operations and the scope-change action. Search for "F-006".
- `mocks/record-store/`: the access-log routes and RS-15.
- `mocks/sys-011-security-monitoring/rules/access-repair.ts`.
- F-004's profile loader: the repair group rule.

Then the BFF layer, in request order (build round 4):
1. `services/bff/src/server.ts`. `apiRouteOf` maps a method and path to a route; an unlisted pair is 404. Steps 1–6 are listed in the header.
2. `services/bff/src/access/refusal-log.ts`. Every refusal is written here: entry first, then `access.denied`.
3. `services/bff/src/api/me-access-route.ts`. `BackendAccessServices` (what the server is given) and `GET /api/v1/me/access`.
4. `services/bff/src/api/access-settings-routes.ts`. GET, PUT (normal: log, then save, then event; repair: save, then log or hold) and the impact preview (count every cell; one failure gives no totals).
5. `services/bff/src/access/access-controlled-records.ts`. The only way to records: role step, store call as the user, second check and masking, then `logReturnedRows` (reads and exports) or `withChangeLogged` (changes).
6. `services/bff/src/access/access-log.ts`. `write` (parts of 100 ids) and `hold` (AM-14 queue of 50).

Test support: `tests/support/access-world.ts` is in memory, for decisions and logging. `tests/support/access-backend.ts` runs the real records mock, for routes.

Then the background service and the pack (build round 5):
1. `services/background/src/domain/ports/access-decision-source.ts`: the question (`mayTakeJobAction`) and the three job actions.
2. `services/background/src/adapters/access-decision-source.ts`: the answer — the BFF's settings reader, `accessOf`, `decideAction(edit, configuration)`; a refusal goes through `refusal-log.ts` with `door=background-service`.
3. `services/background/src/domain/trigger-policy.ts` (`mayTakeJobAction`, `refusalReason`) and `held-aside.ts` (`refuseNonAdministrator`): where F-012 used to compare the caller kind.
4. `tests/security/ring-fencing-surfaces.ts`: every surface, its role rule and its test; `tests/support/seeded-access-settings.ts` reads the seeded rows and users for tests and the simulated start script.

## Verification failure, fix attempt (2026-12-03): not fixed, on purpose

**Observed** in `.sdd-verify/verify.log`: lint passed; `type-check` failed with one error,
`tests/unit/records-mock-access-decision.test.ts(7,10): TS2305 ... no exported member 'canSeeRecord'`.
Verification stops there, so the test step did not run.

Root cause: this is the known fail-first import recorded above (T027 rewrote the test; T046 adds `canSeeRecord`).
T046 is not built, and it depends on T035, which is also not built (both unticked in `tasks.md`).

Why nothing was changed: T046 is not a minimal fix. It changes six files (`mocks/shared/persona.ts`,
`mocks/record-store/access-rules.ts`, a new `mocks/record-store/role-rights-copy.ts`, `tests/support/records-fixtures.ts`,
`data/synthetic/seed-access.ts`) and regenerates `data/synthetic/answer-key/answer-key.json` against pack 2.4.0 from T035.
A stub `canSeeRecord` that just called `canUserSee` would only hide the gap. It would ignore the role-rights rule the test
checks against the answer key, so the error would become a failing test or, worse, a false pass. Removing or skipping the
test is not allowed. The fix is to finish T035 and then T046 in a build run.

Next human action: restart the implement run so it builds T035 and then T046 (and the other unticked tasks) before verification.

**Superseded** by "Revise round 1" below: T035 and T046 are built and the type check is clean.

## Revise round 1 — pr feedback 1 (2026-12-04)

**Gate** (**Observed**): `check_gate.py --feature 006 --gate G4` exit 1. G3 is STALE for the six plan documents `pr-review.md` lists for re-approval at this gate, plus `contracts/access-answer-key.schema.json` (packVersion 2.4.0, pr feedback 1 item 1, T035). G4 is STALE for the convergence Phase 10 of `tasks.md` (same list). Carried on under AGENTS.md "Stale approvals during implement and converge". This round changed `tasks.md` only by ticking boxes. Plan documents edited this round: `data-model.md` §8 and `contracts/access-bff.openapi.yaml` (the `refusal` detail key, item 9), `contracts/access-answer-key.schema.json` (2.4.0), and the two environment profile schemas of F-004 and F-010 (item C). The coordinator committed checkpoints `6f23aa8` and `5cef9c2` during the round; the implementer made no commit.

Delegations (G09): five foreground implementer agents, run one after another, each with a bounded brief: (1) US3 scope change T064/T074/T075/T068/T077; (2) US4 log reading T087/T083/T084/T089/T080/T085/T102; (3) mock rules and platform match T056/T058/T055/T069/T078/T093/T098 and the pack canaries; (4) T120 and two review fixes; (5) the access-controlled-records split; and a docs pass T104. Each result was checked: the product claims by reading the changed code (**verified**: the log write passes the entry's request id, refusals go through the protected event sender, the change-feed defect, the earlier fixes survived the split), and every test claim by the implementer's own full run below. Two defects the agents left were found by agent 3 and fixed by the implementer: a vendor column name outside `mapping.ts` (F-005 T-MAP-01) and an import cycle (F-012 T-13).

### Merge resolutions checked

| Coordinator's resolution | Checked | Result |
|---|---|---|
| F-010's `services/bff/src/auth/hub-roles.ts` kept as the base | F-006 decisions use `packages/access-model` `rolesOfGroups`; F-010's shell keeps `rolesHeldBy` | **Correct.** `tests/unit/access-user-access.test.ts` now calls the package's `rolesOfGroups`, not F-010's `rolesHeldBy` (item B) |
| The auth outcome carries F-010's roles and F-006's `objectId` (also on `no_hub_role`) | F-010's step 9 tests refuse an `objectId` in the outcome | **Corrected.** The outcome is F-010's shape again. `decideAuthOutcomeWithCaller` returns `{ outcome, verifiedObjectId }`; `server.ts` logs a refusal with the verified id (AM-13). The early steps return `{ ended, … }`, so a token claim named `kind` can never be read as an outcome. `tests/unit/access-auth-caller.test.ts` (3 cases, the forged `kind` claim included) |
| The directory generator combines F-010's account list with F-006's placements; `failedDirectoryChecks(items, config, accounts, groupIdsByKey)` | `data/synthetic/directory/directory-checks.ts:102`, `generate-directory.ts:394` | Signature **correct**; the placements themselves were redone (item A) |
| `deriveMockSeed` takes `recordsContext` then `documentsContext` | `data/synthetic/derive-seeds.ts:63-73`, `generate-pack.ts:230` | **Correct** |
| The profile type accepts 1.1.0 and 1.2.0 | `services/bff/src/config/environment-profile.ts` and F-010's schema | **Correct**; the schemas now say what 1.2.0 is (item C) |
| The generated files are the base's (GEN-006) | Regenerated through `npm run generate` this round (item D) | Pack 2.4.0, 844 items |

### Items A to D

- **A. Shell coverage.** `npm run generate` passes the shell-coverage check, which is unchanged. **Reviewer note** (differs from the decision's example): no extra role group is placed on any account at all; `alsoInGroups` is gone from `config/directory.json`. Placing them on non-single-role accounts broke F-010's tests ("fails when no account holds two or more roles", "the regulatory manager holds one role") and F-006's SIM 6.2 layout test (T024). Instead the six stable alias ids now resolve to accounts that hold their role alone: SEED-USER-001 and 002 engager, 004 se_lead, 005 approver (003 engager and 006 support_admin unchanged). The team groups are `hubGroup: false` (they give scope and clearance, not entry), because F-004's T113 pins 11 hub groups; so T045's "list the eight new groups in `identity.hubGroupIds`" does not apply (**Reviewer note**).
- **B. Type errors**, each fixed on F-006's side: `SEEDED_USERS` is exported again from `data/synthetic/seeded-users.ts` (built from the alias profiles; it refuses an alias whose levels differ by scope); `mocks/document-store/access-rules.ts` reads a per-scope clearance (`clearanceIn`), and its user list is the six aliases (`documentsUserIds`); `canSeeRecord` is exported (T046); `access-user-access.test.ts` uses the package's `rolesOfGroups`. F-007's and F-010's tests pass unchanged (**Observed**, full run).
- **C. Profile versions** (DEC-F006-10). F-010's schema: `schemaVersion` enum `["1.1.0", "1.2.0"]`, optional `identity.repairAdministratorGroupId`, and a rule that the property needs 1.2.0. F-004's schema: the same property and an explanation that the loader uses F-010's schema. **Reviewer note**: the fixtures stay at 1.1.0 with no repair group, because F-010's tests pin `simulated.json` at 1.1.0 and require the web-mode files to differ from it only in mode. F-006's test support raises a profile to 1.2.0 (`raiseToRepairProfile` in `tests/support/access-backend.ts`); `tests/unit/environment-profile-repair-group.test.ts` proves 1.2.0 is accepted and 1.1.0 with the property, 1.0.0, and a non-administrator repair group are refused.
- **D. Generate.** `npm run generate` ran; the pack is 2.4.0 (T035's test passes). The five tests allowed to fail are the five that need the GEN-009 seed review record a person writes: `records-seed-version`, `records-offline`, `local-start-simulation` ×2, `local-start-f008`. Their message is "The seed GEN-009 has no review record yet … governance/approvals/004-sign-in-with-entra/directory-review-GEN-009.yaml" (**Observed**).

### Items 1 to 9

1. **Open tasks.** See "Tasks this round" below.
2. **Zero failures but the five.** See "Checks".
3. **Search logs its hits (T118).** Kept hits are read with their facts, go through `loggedReadOf` per table, and the entry is written before the reply; if it cannot be written the search fails `log_unavailable`. `tests/security/access-search-logging.test.ts` (failed first: "expected [] to have a length of 1", "expected false to be 'log_unavailable'"). **Reviewer note**: T118's text says "exactly one entry for the request"; the build writes one entry per table the search read, all with the request's id, because `recordTable` holds one table (data-model §8) and a cross-table entry would be a second log design (T118 says not to make one).
4. **Repair detail.** The entry says `action=repair_map_group` or `action=repair_restore`, never `repair=`. The tests that pinned `repair=` are fixed; `tests/support/access-log-detail.ts` and the last describe of `access-fail-closed-and-repair.test.ts` check that every entry's detail keys are in the §8 list; the scope-change, log-route and search suites call the same check.
5. **A failed settings save** writes a `failed` entry after the `allowed` one (normal and repair). T-SET-09 in `access-settings-routes.test.ts` (stale If-Match → 409, entries `allowed` then `failed`) failed first, then passed.
6. **T114**: "How to read this change", at the top of this file.
7. **CR-F006-03**: below.
8. **Security scan**: no scan command exists (**Observed**, `package.json`); carried to G7 with the product CI (pr feedback 1 item 8). T106's threat table below maps every threat to its test without the scan.
9. **Partial export and create.** A partial export's entry names the returned rows and adds `refusal=<receipt>` to its detail; if it cannot be written nothing is returned. A create writes its entry before the store call (naming none) and, once the record exists, an entry naming the new id; a failed create adds a `failed` entry naming none. `refusal` is added to the data-model §8 key list, the BFF contract's detail pattern and the canonical schema. `tests/security/access-export-create-log.test.ts` (failed first: "to match /;refusal=…/", "writes … naming the new id"). **Reviewer note**: a create therefore has two `allowed` entries; T080's test accepts exactly one entry naming the record.

### More fixes this round (found while building)

- **The change feed returned no row to anyone.** F-005's `listChangesSince` asks the store for ids only, so the second check dropped every row. The BFF now reads each changed record as the user; a removed record is left out (fail closed). `tests/security/access-change-feed.test.ts` (failed first: "expected 0 to be greater than 0"); T068's change-feed check is restored.
- **Idempotency-Key** (contract `IdempotencyKey`, BE-13, API-08): required on the settings PUT, the scope change and the log export; a repeat within 24 hours is decided first against the current settings, then its input is checked, and only an allowed repeat with valid input gets the first reply, with no store call, entry or event (pr feedback 2 item 1, pr feedback 3 item 1; see "Revise round 3"); replies that ask the caller to retry (`unavailable`, `outcome_unknown`, `log_unavailable`, `throttled`) are not kept. `services/bff/src/api/idempotent-replies.ts`. Tests T-SET-10 and the "Idempotency-Key" describe of `access-scope-change.test.ts` (failed first: "expected 409 to be 200", "expected 200 to be 400"). **Assumption**: replies are kept in memory, as F-008's elevation route does; a durable store would need an ADR.
- **Review "worth fixing"**: the search total is the visible hits of the page (FR-029; **Assumption**, labelled in code); a `failed` entry that cannot be written records the `log_unavailable` diagnostic; `access-controlled-records.ts` (586 lines, one 260-line closure) is split into seven files of at most 164 lines, no function over 40 lines, with identical test results before and after (676 tests, test by test); the ring-fencing pack test now reads the 19 pack canaries held in the records seed plus the 12 N2 canaries as every user they must not reach (562 user-and-canary pairs, no leak). **Gap**: the other 21 pack canaries are held only in `sys-002` (9) and `sys-021` (12); no hub route serves those seeds yet, so no test covers them; the test lists each with `coveredBy: null` and the reason. The N+1 read per search hit is left (advisory).
- **Found by the log suites**: a failing event sender made a refusal throw (refusals now use the protected sender); the log write lost the request id (the service context now carries the entry's id, T102).

### CR-F006-03 — F-006's edits to F-005 and F-048 contracts (T122)

- **Raised by** the implementer agent session, 2026-12-04. **Why**: FR-019 (one user set from the identity seed) names every seeded user by the hub user id, so the seed contracts that pinned `SEED-USER-###` had to take that id. Made in build round 3 with no task naming the files (convergence C6).
- **What changes** (before → after, `git diff 9ae7512^ HEAD`):

| File | Before | After |
|---|---|---|
| `specs/005-record-store-connector-and/contracts/records-seed.schema.json` `permittedViewers` items | pattern `^(SEED-USER-[0-9]{3}\|MOCK-(READONLY\|TEST)-PERSONA)$` | pattern `^(<hub user uuid>\|MOCK-(READONLY\|TEST)-PERSONA)$` (not additive) |
| same file, `responsiblePersonId` | `^SEED-USER-[0-9]{3}$` | the hub user uuid pattern `^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$` (not additive) |
| same file, `@srih.entitySet` enum | 13 entity sets | adds `srih_documents` (additive) |
| `specs/048-local-data-pack-at/contracts/local-pack.schema.json` `seededUserId` | `^SEED-USER-[0-9]{3}$` | the hub user uuid pattern, with a description (not additive) |
| same file, `viewerId` description; `kind` enum | — ; no `hub-document` | names F-006; adds `hub-document` (additive) |
| `specs/048-local-data-pack-at/contracts/plants.schema.json` access plant `visibleTo`, `hiddenFrom` | `const` `MOCK-TEST-PERSONA` / `MOCK-READONLY-PERSONA` | a CON-08 plant names hub user uuids; every other connector's plant keeps the two personas (if/then/else) |
| `connectors/record-store/record-store-connector.ts` default contract | F-005's slice | `loadAccessContracts()` (F-005's slice plus the F-006 overlay; round 4 item 3) |

  The `driveId` and `itemIdInDrive` lines in the same `local-pack.schema.json` diff are F-007's (CR-F007-02), not F-006's.
- **Decision** (pr feedback 1 item 7): accepted by the F-005 and F-048 owner, on two conditions.
  - **Condition 1, seeds regenerated through the generator**: met (**Observed**): every seed in this round came from `npm run generate`; no seed file was edited by hand. Re-run byte-identity: see "Checks".
  - **Condition 2, every F-005 and F-048 test passes unchanged**: every F-005 and F-048 test passes (**Observed**, full run, apart from `records-seed-version` and `records-offline`, two of the five allowed failures). **Needs input**: eleven F-005 test files differ from the base branch (`git diff b8c547b^2 --stat`), for example `records-seed.test.ts` now expects a hub user id where it expected `SEED-USER-###`. Those edits were made in build rounds 2 and 3 under tasks-gate decisions (tasks feedback 1 item 1, "Planned change to F-005 tests"; tasks feedback 2 to 5, T031 (d) and (e)). In this round only `tests/unit/records-mock-access-decision.test.ts` (rewritten by T027 under the same decision; its first case now proves that owners are seeded hub users) and the support file `tests/support/records-fixtures.ts` (T046's planned business-view rule) changed. If "unchanged" means "since the tasks gate", condition 2 holds; if it means "since F-005 merged", it does not. Reverting the schema edits alone is not possible: the regenerated seeds would then fail F-005's own schema, and FR-019 would break. The implementer does not choose between the two approved sources (A4 rule 4); **the F-005 and F-048 owner says which reading they meant**.

### Tasks this round

**Ticked** (each test line passes in full in the final run, **Observed**): T035, T042, T045, T046, T049, T055, T056, T058, T059, T064, T069, T077, T078, T080, T081, T082, T083, T084, T087, T089, T100, T102, T104, T107, T108, T112 (continuation run), T113, T114, T117, T118, T119, T120, T122, T123, T124. T045's "eight new groups in `identity.hubGroupIds`" does not apply (item A, Reviewer note); its counter part passes. T077's route passes T068's suite; the `moveStatus` part of T068 belongs to T074 and T075.

**Not ticked, with the reason:**

| Task | Built | Why it stays open |
|---|---|---|
| T106 | Threat table below | "Every row names a passing test or is sandbox": four rows pass only in part (`moveStatus`, the restore, the answer-key impact totals, 21 pack canaries no route serves) |
| T121 | CR-F006-02 drafted | The alignment after the decision is not done (nothing may be renamed first) |
| T066 | All but the restore | The restore waits on CR-F006-01 (`it.todo`) |
| T067 | All but one clause | "The four totals equal the answer key's": the access answer key has no impact totals and its schema (`contracts/access-answer-key.schema.json`) has no place for them. **Proposal**: add an `impactTotals` block to the schema and the generator in a G3 change request, or drop the clause from T-IMP-01. The test compares with the pure preview over the seeded users instead |
| T068, T074, T075 | All but `moveStatus` | A Document's derived `moveStatus` has no column in any Web API contract (F-005's Document schema, F-006's overlay), so neither the mock nor CON-08 can carry it. **Needs input** (architect): add the column to the overlay contract, or derive it in the BFF from the held-move table |
| T076 | All but the restore | CR-F006-01 |
| T085 | All but the restore event | CR-F006-01 (`it.todo`) |
| T088 | Built | Its test line includes T085, whose restore case waits |
| T093, T098 | Parity test, description texts | "`MOCK_VERSION` is 1.1.0" and "lists RS-14 to RS-17" contradict F-005's `tests/unit/records-mock-description.test.ts:9` (1.0.0) and F-005/F-008's `tests/unit/records-mock-rules.test.ts:25-27` (exactly RS-01 to RS-14), which must pass unchanged; and the RS-14 id waits on CR-F006-02. Both cases are `it.todo` naming the blocker. **Proposal**: change the two tests together with T121 once CR-F006-02 is decided |
| T111 | Written (round 5) | `ust_support_admin` still in two refusal fixtures (round 5 item 19, a reviewer's decision) |
| T112 | Ticked in the continuation run | Every step run or marked not run, each failure named (see "Continuation run of revise round 1") |

### P10 gaps for the code gate (T117)

Tests without their own first failing run, listed as gaps, not passes:

| Test | What was seen | Why the first failing run is missing |
|---|---|---|
| T066 repair parts (T-FC-03 map, T-FC-04) | Mutation check (round 4): `mayRepair` returning `false` made T-FC-03 fail (**Observed**) | Code built first (round 2) |
| T081 (`access-log-integrity`) | Mutation check (round 6): `accessLogChangeRefusal` answering 204 failed 11 cases (**Observed**) | Code built first (T011, T019) |
| T067 "outside simulated mode, the user totals are null" | Passed when added | Added during a self-check after the code; failing without it is **Inferred** |
| T091 (`access-one-decision`) | Failed first only on a test defect | Failing without T095 is **Inferred** (the module would be missing) |
| T082's scope-change case | Mutation: `log_unavailable` mapped to `unavailable` in the route made it fail (**Observed**, agent 1) | Written after the route |
| T082's settings-change case (added this round) | Passed on its first run | The route already refused before saving (round 4); failing without it is **Inferred** |
| `access-mock-parity`, the records-mock HTTP comparison in `records-mock-access-rules`, the pack-canary leak check | Passed on first run | The behaviour existed (T058 built first in the same agent run); the canary test only widened coverage |
| T120's 403 for a user with no hub group, and the background job-action test | Passed before any wiring | F-004 refuses that token before F-006 code runs; the background source was already wired |

"Checking out the test into a worktree of a commit before its code" (T117) was not done: `git checkout` and new worktrees are refused in this session, and the coordinator's checkpoint commits mix code and tests.

### Open decisions for the reviewer (T124 and this round)

Each with the agent's proposal and who decides; the same list is in the G5 pack.

| # | Decision | Proposal | Decides |
|---|---|---|---|
| 1 | The text hashed for `oldValueHash`/`newValueHash` (round 4 item 6) | SHA-256 of the value's `JSON.stringify` text, as built | Security lead |
| 2 | A 422 incomplete-settings reply is not logged as a refusal (round 4 item 8) | Keep: it is a validation reply | Compliance owner |
| 3 | The backend answers 404, not 403, for a change or delete of a log entry (round 6 item 21) | Keep: the contract declares no such route; the store's 403 is proved | Architect |
| 4 | `ust_support_admin` in two refusal fixtures (round 5 item 19) | Keep: they prove the old name is refused | Tech lead |
| 5 | ADR-001 to ADR-006 still read "proposed" (T104) | Accept at this gate | Architect, security lead, tech lead (per ADR) |
| 6 | CR-F006-01 AM-16 restore source | Option (b), a hub table with an ADR | Product owner and architect |
| 7 | CR-F006-02 RS-14 id | F-006's rules move to the next free ids | Architect |
| 8 | CR-F006-03 condition 2 reading | "Unchanged since the tasks gate" | F-005 and F-048 owner |
| 9 | `moveStatus` contract gap (T068, T074, T075) | Derive it in the BFF from the held-move table | Architect |
| 10 | Impact totals in the answer key (T067) | Add `impactTotals` to the answer key schema (G3 CR) | Tech lead |
| 11 | `MOCK_VERSION` 1.1.0 and the rule list (T093, T098) | Change F-005's two description tests with T121 | F-005 owner, architect |
| 12 | A create writes two entries (item 9 vs T080 "one entry") | Keep two | Compliance owner |
| 13 | Search writes one entry per table (T118 "exactly one entry") | Keep one per table | Compliance owner |
| 14 | Search `nextCursor` comes from the store: if every later hit is hidden, "more results" could hint at hidden records (FR-029) | Drop `nextCursor` when the page dropped any hit | Security lead |
| 15 | A conflict on the scope change writes a `failed` entry, not the `refused` one data-model §12 describes | Keep `failed` (nothing was refused) | Compliance owner |
| 16 | The old level a user cannot see gives 404 (BFF contract) where test-strategy T-SCH-02 says 403 | Follow the contract | Architect |
| 17 | Sandbox on-behalf-of: `storeTokenFor(claims)` would become `storeTokenFor(claims, userAssertion): Promise<…>` | ADR and G3 CR before sandbox | Architect |
| 18 | Answer key: EV-008's receipt `scope` vs expected `action`; EV-011 cannot have a `failed` entry while the log refuses every write; no scripted export | Correct the generator's scripted events in the next round | Tech lead |
| 19 | The overlay's `AccessLogEntryRow` can never validate a stored row (additionalProperties false without `createdon`) | Add the two store columns to the overlay schema | Architect |
| 20 | **Inferred, untested**: if one part of a split entry is written and a later part fails, a general read holds every part again under new ids, which could duplicate the written parts | Hold only the parts not written; add a test | Tech lead |
| 21 | The records mock reads its settings once from the seed, so a settings change through the route does not change what the mock filters (**Inferred**) | Re-read per run reset; early warning only | Tech lead |
| 22 | The background adapter imports BFF modules | Move the settings reader and refusal writer to `packages/` | Architect |

### T106 threat-model checks (D04), refreshed

**Security scan**: `not run`. `package.json` has no scan command (**Observed**); carried to G7 with the product CI (pr feedback 1 item 8). Results below are from the final full run of this round (**Observed**) unless marked.

| Threat | Test | Result |
|---|---|---|
| S-01, L-08 | T-INJ-01 `access-injection` | Pass |
| S-02, S-03 | T-TOK-01/02 `access-injection`, `access-auth-caller` | Pass |
| S-04 | T-ACT-03 `access-privileged-roles` | Pass |
| S-05 | T-FC-01 `access-fail-closed-and-repair` | Pass |
| S-06, S-33, S-34, S-07, S-08 | T-SET-03 to T-SET-10 `access-settings-routes`; T-FC-04 | Pass; S-07's store side is sandbox |
| S-09, S-30 | T-VIS-01/03 `access-visibility-routes`, T-CAN-01/02 `access-canary-sweep`, `access-ring-fencing-pack`, T-CNT-01 `access-counts`, `access-change-feed`, `access-search-logging` | Pass; 21 pack canaries in sys-002/sys-021 not covered (no route serves them) |
| S-10 | T-MASK-01/03 `access-hidden-fields`, T-CNT-01 | Pass |
| S-11 | T-ACT-04/05 `access-privileged-roles` | Pass |
| S-12, S-13, S-35 | T-SCH-01 to T-SCH-06 `access-scope-change` (unit and integration), `records-mock-scope-change` | Pass, except `moveStatus` (contract gap) |
| S-14, S-29 | T-LOG-07, T-LOG-12, T-LOG-13 `access-log-unavailable` | Pass |
| S-15, S-16, S-17, S-26 | T-LOG-05, T-LOG-06, T-LOG-11 `records-mock-access-log`, `access-log-integrity`, `record-store-service-identity` | Pass; real privileges are sandbox |
| S-18, L-02, L-04 | T-LOG-04 `access-log-entries` | Pass |
| S-19, L-03 | T-RCP-01 `access-events-and-receipts`, T-LOG-09 `access-log-routes` | Pass |
| S-20, S-31 | T-RCP-02 `access-events-and-receipts`, T-RCP-03 `access-log-writer` | Pass |
| S-21, S-36 | T-EVT-02 `access-security-events`, `access-events-and-receipts` | Pass |
| S-22, L-06 | T-EVT-01 `access-events-and-receipts` | Pass, except the restore event (CR-F006-01) |
| S-23 | T-BG-01 `background-access-decision` | Pass |
| S-24 | T-KEY-01 `answer-key-not-loaded` | Pass |
| S-25 | F-004's tests, `access-auth-caller` | Pass |
| S-27, L-05, L-09 | T-IMP-01/02 `access-impact-route` | Pass, except the answer-key totals (decision 10) |
| S-28, L-07 | T-EXP-01 to 03 `access-report-export` | Pass |
| S-32 | T-FC-03, T-FC-04, T115 | Map and refusals pass; restore refused (CR-F006-01) |
| L-01 | T-LOG-02 `access-logged-read`, `access-log-entries` | Pass |
| Timing (CHK036), real store privileges, column security through the Web API | — | Not provable in simulation (sandbox, T107) |

### Checks after this round (Observed, 2026-12-04, after the last code change)

| Check | Result |
|---|---|
| `npm run build` | Passed: "foundation: all placeholders build-accepted" |
| `npm test` (full, JSON report `.sdd-verify/vitest-final.json`) | 4,389 tests: 4,369 passed, **5 failed**, 11 skipped, 4 todo. The 5 are exactly the five item D allows, each failing only on the missing GEN-009 seed review record: `records-seed-version` ("sys-001.json … The seed GEN-009 has no review…"), `records-offline` (replays it), `local-start-simulation` ×2, `local-start-f008`. Every F-004, F-005, F-007, F-008, F-010 and F-048 test otherwise passes. The 4 todo: T066/T085 restore (CR-F006-01), T093 version and rule list (two) |
| `npm run lint` | Passed |
| `npm run type-check` | Passed (no error) |
| Security scan | `not run`: no scan command (carried to G7, pr feedback 1 item 8) |
| `check_residency.py` | PASSED: 0 region problems, 12 unrecorded-location warnings (none added by F-006) |
| `check_graph_scopes.py` | PASSED: 0 problems |
| `check_traceability.py --feature 006 --stage implement` | FAILED on two requirements without a test, both carried by other features (T111): BRU-003 (P-02) and FS-ACC-06 (F-019). Was six. `traceability.md` regenerated |
| `npm run generate` (re-run) | Byte-identical: `git status data/synthetic` empty after the run; pack 2.4.0, 844 items |
| `npm run validate` | "Pack validation passed; showcase remains pending" |
| `npm run check:access-platform -- --mode simulated` | "result: no difference against the mocks", "sandbox: not run"; 23 records in `hub-wide` or the composite scope listed as not covered (no owner rule, open item) |
| `npm run probe` | Exit 1, `result=incomplete`: every hub door is `not-tested` (`door-not-present`, no backend runs in a standalone probe run); `documentDoors=pass`. **Inferred**: not caused by F-006 (F-043's probe needs a running hub) |
| `npm run start:local` | Not run by hand: it starts long-running servers. Its tests (`local-start-*`) fail only on GEN-009 (above) |
| `tasks.md` | Only `[ ]` → `[X]` changes this round |

### Continuation run of revise round 1 (2026-12-04)

The builder of this round was cut off after its last code change, with the split files uncommitted. This run re-ran every check against the working tree as it stands (**Observed**, results identical to the table above): build ✔; lint ✔; type-check ✔ (no error); `npm test` 4,389 tests, 4,369 passed, 5 failed, 11 skipped, 4 todo, the five being exactly item D's, each failing on the GEN-009 review record (the local start fails on `part=mock-SYS-001`, the identity seed); `check_residency.py` PASSED; `check_graph_scopes.py` PASSED; `check_traceability.py --feature 006 --stage implement` FAILED only on BRU-003 and FS-ACC-06 (carried by P-02 and F-019; no F-006 behaviour to test, so no test was written just to name them); `npm run generate` byte-identical (`git status data/synthetic` empty). `tasks.md` differs from the merge commit `b8c547b` only by `[ ]` → `[X]` (word diff: 35 of each after T112).

**T112 ticked** (test: "all exit 0, or each failure named"). Every quickstart step, with what was seen:

| Step | Run | Result |
|---|---|---|
| `npm ci` | Not run | It reinstalls `node_modules` from the registry; the installed tree is the one every other step used. Node 24.18.0 (**Observed**) |
| `npm run build`, `lint`, `type-check` | Run | Exit 0 |
| `npm run generate`, `npm run validate` | Run | Exit 0. 24 of 24 seeds and the pack at 2.4.0; `seeded-hub-users.json` 44 entries; `accountCounts` seeded 43, sim62 39, syn53 45 (quickstart step 2's values, **Observed**); re-run byte-identical |
| `npm test` (step 3's suites included) | Run | Every access suite passes; the five named failures above |
| `npm run start:local` | Through its tests | Fails: `part=mock-SYS-001 result=failure`, the GEN-009 review record (item D) |
| `npm run probe` | Run | Exit 1, `result=incomplete`, `documentDoors=pass`. Every hub door is `not-tested`, `door-not-present`: a standalone probe run registers no hub door adapter (`mocks/ring-fence-probe/probe.ts:88-95`), so step 5's "`access.denied` carries `door=` and `requestId=`" is not seen here. It is seen in `access-events-and-receipts` (T-EVT-02, passes) |
| `npm run check:access-platform -- --mode simulated` | Run | Exit 0, "result: no difference against the mocks", "sandbox: not run"; 23 `hub-wide` or composite records not covered (open item, T111) |

**Still open** (13): T066, T067, T068, T074, T075, T076, T085, T088, T093, T098, T106, T111, T121. Each waits on a decision a person makes (table "Not ticked, with the reason" above; decisions 4, 6, 7, 9, 10 and 11). Nothing in them can be built without changing an approved contract or a test another feature owns, which A1 and the decisions forbid the implementer to choose. T111's web-app check, re-run against the merged base (`git diff --stat b8c547b^2 b8c547b -- apps/` and `git diff --stat b8c547b -- apps/`): both empty, so F-006 adds no direct call from the web app (NFR-INT-06). The diff against `main` is F-010's shell, which the base brings.

### Second continuation run of revise round 1 (2026-12-04)

This run started at the first open task, T066, and checked again whether each of the 13 open tasks can be built without a person's decision. None can (**Inferred** from the sources named):
- **T066, T076, T085, T088.** The restore needs a source for "the last saved valid version". CR-F006-01 is undecided, and every option changes an approved contract or adds a store.
- **T067.** The answer key has no place for impact totals (decision 10, a G3 change).
- **T068, T074, T075.** `moveStatus` has no column in any approved contract (decision 9).
- **T093, T098, T121.** The RS-14 id waits on CR-F006-02. The required description texts would also contradict F-005 tests that must pass unchanged (decision 11).
- **T106.** It depends on the rows above.
- **T111.** The two `ust_support_admin` refusal fixtures wait on decision 4. Renaming them only to satisfy the search would hide the refusal case the fixtures prove.

Nothing in code, tests or seeds changed in this run. Every check was re-run against the working tree (**Observed**), with results identical to "Checks after this round":
- build ✔, lint ✔, type-check ✔;
- `npm test`: 4,389 tests, 4,369 passed, 5 failed, 11 skipped, 4 todo. The 5 are exactly item D's: `records-seed-version`, `records-offline`, `local-start-simulation` ×2, `local-start-f008`;
- `check_residency.py` PASSED and `check_graph_scopes.py` PASSED;
- `check_traceability.py --feature 006 --stage implement` FAILED only on BRU-003 and FS-ACC-06, which other features carry (T111);
- `npm run generate` is byte-identical (`git status data/synthetic` is empty);
- `tasks.md` against `b8c547b`: 35 `[ ]` → `[X]` and nothing else.

T107's hand-off table (build round 5) stands; `npm run check:access-platform -- --mode sandbox` now exists and prints "sandbox: not run" unless a person runs it. T108's table (round 5) stands with these changes: NFR-SEC-L01 and NFR-SEC-L04 T-LOG-01 pass (`access-log-entries`, **Observed**); NFR-PRV-04 T-LOG-02's route part passes; NFR-001 and NFR-INT-09 T-OFF-01 (`access-offline`) passes in full.

## Revise round 2 — pr feedback 2 (2026-12-04)

The last round, with a narrow scope by decision: fix blocking 3, close what needs no new design, and move the rest to F-049 (CR-F006-04). Built in the foreground, no subagent. Every behaviour change below has a test that was run and seen to fail before the code changed (**Observed**).

### Item 1 — blocking 3: a kept reply is given only after the access decision runs again

**The defect.** A repeated Idempotency-Key was answered with the kept reply before any decision, so a caller whose role mapping had been removed still got the first reply (FR-008, FR-015, P7).

**Fail first** (**Observed**):
- `tests/integration/access-report-export.test.ts`, "fr_008 export, remove the role mapping, replay the same key": `expected 200 to be 403`.
- `tests/integration/access-settings-routes.test.ts` T-SET-10, "refuses the repeat … when the caller lost hub_administrator": `expected 200 to be 403`.
- `tests/integration/access-scope-change.test.ts`, "a repeated Idempotency-Key is refused again and logged again": `expected [200, 200] to deeply equal [403, 403]`.

**The fix**, on every route that keeps replies:
- `server.ts`: on a repeat of a settings change or a scope change, the route's decision runs first. `refusalBeforeSettingsReplay` (`access-settings-routes.ts`) runs the same input checks and `decideSettingsChange` against the current settings. The scope change's decision is the route itself, which refuses until F-049.
- `access-report-export-route.ts`: on a repeat, `refusalBeforeExportReplay` (`access-report-export.ts`) runs the same body check and the reviewer-role decision against the current settings.
- A refusal is logged and sent like any refusal, by the same function the first call uses (`refused`, `decideExporter`, `refuseScopeChange`). An allowed repeat gets the kept reply and writes no entry and no event, as T-SET-10's first case and T-EXP-01's `api_08` case still prove.
- A repeat whose first reply was a 400 gets the 400 again: the input is checked before any decision, on the first call and on the repeat. *(Superseded by revise round 3: a repeat is now decided before its input is checked.)*

The test the feedback names passes: export, remove the role mapping (`tests/support/setting-rows.ts`, `removeRoleMapping`, writes the row in the mock around the BFF), replay the same key → 403, exactly one `export` `refused` entry for the repeat's request id, and one `access.denied`.

**Observation outside this round's list (not changed).** F-012's background service keeps replies the same way, with no new decision before a repeat (`services/background/src/api/routes.ts:54-61`). pr feedback 2 says to start no work it does not list, so this is reported for the F-012 owner and not changed.

### Item 2 — verification

See "Checks after revise round 2". `tests/unit/records-mock-access-decision.test.ts` imports `canSeeRecord` from `mocks/record-store/access-rules.ts`, which exports it (line 60); nothing needed fixing.

### Item 3 — decision 20: the defect was real

**Fail first** (**Observed**): `tests/unit/access-log-hold.test.ts`, "holds only the unwritten parts of a split entry after a partial write". An entry of 150 record ids is split into parts 1 and 2; the store takes part 1 and refuses part 2; the entry is then held. Before the fix, part 1 was written twice: the late write held both parts again under new ids (`expected [[1,2,false], [1,2,true], [2,2,true]]` to be `[[1,2,false], [2,2,true]]`).

**The fix** (`access-log.ts`): a failed `write` remembers which parts it did not write, keyed by the input object (a `WeakMap`). `hold` of the same input holds only those parts, with the ids they already had. Both callers (`logReturnedRows`, `saveRepair`) pass the same input object to `write` and `hold`. Every record id is now written once.

### Item 4 — T085, T088 and T111 closed (ticked)

- **T085** (`tests/security/access-events-and-receipts.test.ts`): every door's event and receipt case passes. The scope change (EV-007) is refused until F-049, so its case now expects one `access.denied`; the restore's event case is an `it.todo` for F-049. The SC-016 set is still exactly the four types (`permission.change` comes from EV-009, the settings change).
- **T088** (the logging steps in `AccessControlledRecords`): built in revise round 1 (`access-logging-steps.ts`); its tests T080, T082 and T085 pass.
- **T111**: the carried items are the table "T111 items left to others" (build round 5), with these results from this round (**Observed**):
  - `git diff --stat b8c547b -- apps/` is empty: F-006 adds no web-app change and no direct call (NFR-INT-06). The diff against `main` lists only F-010's shell, which the merged base brings (`git log main..HEAD -- apps/` shows three F-010 commits and nothing else).
  - `grep -rl ust_support_admin services packages mocks data connectors apps tests` finds two test files, `tests/unit/access-role-identifiers-usage.test.ts` and `tests/unit/generator-access-reconcile.test.ts`. Both are refusal fixtures that prove the name is refused; decision 4 keeps them.
  - The F-008 identifiers (SC-016's F-008 clause) are as listed in build round 5.

**Under F-049, from T085 and T088** (pr feedback 2 item 4): the scope change's `permission.change` event with the outbox key `access:<LogEntryId>:1`; the scope change's `scope-change` entry written inside the store's bound action, with `childrenReset`, `linksReset` and `documentsHeld`; the restore's `admin.action` event with `action=repair_restore`. Until then the scope change writes one `refused` entry and sends one `access.denied`, and the restore is refused the same way.

### Items 5 to 7

- **Item 5.** CR-F006-04 is in `change-requests.md`. In `tasks.md` T066, T067, T068, T074, T075, T076, T093, T098 and T121 are `[-]` with "(moved to F-049, CR-F006-04)". Nothing else in `tasks.md` changed except the three ticks of item 4 and T106 (item 7).
- **Item 6.** Fail first (**Observed**): the new refusal suite in `access-scope-change.test.ts` failed for the S&E leads (`expected 200 to be 403`). Now:
  - the scope change route checks its input limits, then answers 403 to every caller with one `refused` entry (action `scope-change`, receipt `action`, the table and record asked for) and one `access.denied`, before any store call (the test counts the store sends: none);
  - a restore is refused 403 with one `refused` `settings-change` entry naming the caller and one `access.denied`, the rows unchanged (T-FC-03, now checking the entry as well as the event);
  - neither operation lists 501 in the contract, so 403 is used;
  - the scope change's success suites are `describe.skip`, kept for F-049.
- **Item 7.** T106 is `[-]` with "(security scan carried to G7, PR feedback 1 item 8)". Its threat-to-test map is below.

### Decisions applied (G5 pack section 5)

| # | Applied |
|---|---|
| 1, 2, 3, 4, 12, 13, 15 | Proposal kept; no change |
| 5 | ADR-001 to ADR-006 marked accepted |
| 6, 7, 9, 10, 11, 19, 21, 22 | Carried to F-049 with the proposal as the starting decision (CR-F006-04) |
| 8 | Recorded in `change-requests.md`, CR-F006-03 |
| 14 | Built. Fail first (**Observed**): "fr_008 a page that dropped a hit … carries no nextCursor" failed; `searchRecords` now drops `nextCursor` when it dropped a hit, and keeps it when it dropped none (both tested in `access-search-logging.test.ts`) |
| 16 | Carried to F-049: the scope change route refuses every caller until then, so no reply yet tells an unseen old level apart. F-049 follows the contract (404) |
| 17 | Carried to F-049 (an ADR and a G3 change request before any sandbox run) |
| 18 | Carried to F-049. The generator fix for EV-011 (a log that refuses every write cannot hold a `failed` entry) and a scripted export would change the generated answer key, and `contracts/access-answer-key.schema.json` pins `packVersion` to the `const` `2.4.0`. A new pack content needs a new pack version, which is a contract change. EV-008 is a scope change, which moved |
| 20 | Built (item 3) |

### T106 threat-model checks (D04), revise round 2

The table of revise round 1 stands, with these rows changed (**Observed** in this round's full run). Security scan: `not run`, carried to G7 (pr feedback 1 item 8).

| Threat | Test | Result |
|---|---|---|
| S-12, S-13, S-35 (scope change) | "until F-049 the scope change route refuses every caller" in `access-scope-change`; `records-mock-scope-change` for the mock's action | Pass for the refusal; the change itself is F-049's |
| S-06, S-33, S-34 (settings and replay) | T-SET-10 both cases `access-settings-routes`; T-EXP-01 replay case `access-report-export` | Pass |
| S-14, S-29 (log availability) | T-LOG-07, T-LOG-12, T-LOG-13; `access-log-hold` partial write | Pass |
| S-09, S-30 (search) | `access-search-logging`, including the `nextCursor` cases | Pass |
| S-22, L-06 (events) | T-EVT-01 `access-events-and-receipts` | Pass; the restore event is F-049's |
| S-32 (repair) | T-FC-03, T-FC-04, T115 | Mapping and refusals pass; restore refused until F-049 |

### Checks after revise round 2

All **Observed** on 2026-12-04, after the last code and test change.

| Check | Result |
|---|---|
| `npm run build` | Passed |
| `npm run lint` | Passed |
| `npm run type-check` | Passed (no error) |
| `npm test` (final full run, `.sdd-verify/vitest-round2-final2.log`) | 4,399 tests: 4,362 passed, **5 failed**, 28 skipped, 4 todo. The 5 are exactly pr feedback 1 item D's, each on the missing GEN-009 seed review record: `records-seed-version`, `records-offline`, `local-start-simulation` ×2, `local-start-f008`. The 28 skipped include the 17 scope-change route tests kept for F-049 |
| Earlier full runs this round | Run 1 had 8 failures: the five, plus EV-007's expected `allowed` in `access-log-entries` and `access-log-routes` and `records-offline`'s replay of it. Those two tests were changed to follow the refusal (item 6). Run 2 had 6 failures: the five, plus F-010's `tests/unit/shell/use-shell-session.test.tsx` "after no answer replaces the shell…". It passed when run alone (18 of 18) and in run 3. This round changed nothing under `apps/` or `tests/unit/shell/`. **Inferred**: a timing-sensitive test under full-suite load, reported for the F-010 owner |
| Security scan | `not run`: no scan command; carried to G7 (pr feedback 1 item 8) |
| `check_residency.py` | PASSED: 0 region problems, 12 unrecorded locations (none added) |
| `check_graph_scopes.py` | PASSED: 0 problems |
| `check_traceability.py --feature 006 --stage implement` | FAILED, as the feedback expects: SIM-MCK-17 has no task (T093, T098 moved; carrier F-049); BRU-003 (P-02) and FS-ACC-06 (F-019) have no test, carried by other features. FR-012, FR-013, FR-014, FR-026, FR-031 and FR-032 keep tasks and tests for their F-006 parts and are partly covered, carrier F-049. `traceability.md` regenerated |
| `check_gate.py --feature 006 --gate G4` | Exit 1: G3 STALE for the plan documents re-approved at this gate (`data-model.md`, `plan.md`, `threat-model.md`, four contracts) and G4 STALE for `tasks.md`. Carried on under AGENTS.md "Stale approvals during implement and converge" |
| `tasks.md` | Against the last commit: 13 `[ ]` → 10 `[-]` and 3 `[X]`, plus the two suffixes the feedback gives. Nothing else. 114 ticked, 10 moved or carried, 0 open |

## Revise round 3 — pr feedback 3 (2026-12-04)

One item, blocking 1 of review pass 3. Built in the foreground, no subagent. No generator, seed or `tasks.md` change; `npm run generate` was not run.

### Item 1 — a repeat is decided before its body is checked

**The defect.** On a repeated Idempotency-Key, `refusalBeforeExportReplay` and `refusalBeforeSettingsReplay` checked the input first and, when it failed, returned no decision, so the server gave the kept reply. A caller who had lost the role got the kept CSV page or settings reply by adding an undeclared property or leaving out If-Match (FR-008, FR-015, P7).

**Fail first** (**Observed**, `npm test -- … -t "Idempotency-Key"` before the code changed):
- `access-report-export.test.ts`, "replay the same key with an undeclared property: 403 …": `expected 200 to be 403`.
- `access-report-export.test.ts`, "an allowed repeat with an undeclared property is 400, never the kept page": `expected 200 to be 400`.
- `access-settings-routes.test.ts` T-SET-10, "refuses a repeat with no If-Match … when the caller lost hub_administrator": `expected 200 to be 403`.
- `access-settings-routes.test.ts` T-SET-10, "answers an allowed repeat with no If-Match 400 naming If-Match": `expected 200 to be 400`.
- The same-body export case (feedback case (a)) and the same-input settings case already passed after round 2; they stay as regression cases.

**The fix.**
- `access-report-export.ts`: `decideExporter` takes only what the refusal logs as asked (`logQuery`), not the checked body. `refusalBeforeExportReplay` decides first; when the body failed its check the refusal logs the query as `queryRecord: "unreadable"`. A refused repeat gets the refusal; an allowed repeat with a failed body gets that 400; an allowed repeat with a valid body gets the kept page.
- `access-settings-routes.ts`: `refusalBeforeSettingsReplay` runs the full `decideSettingsChange` when the input is valid, as before. When the input failed its check it runs `changeRoleDecisionOf`, the role half of that decision (hub_administrator while complete, the repair group while unusable, same refusal reasons), then gives the refusal or the 400.
- A refused repeat is logged on every repeat (fail closed, pr feedback 2 item 1); "is not logged twice" in the contract applies to allowed repeats (decided in pr feedback 3; F-049 aligns the contract wording).
- The first call is unchanged: its input is still checked before the decision.

**Item 2 — stale comments.** `idempotent-replies.ts` (header), `server.ts`, `access-report-export-route.ts`, and this file's "How to read this change" (point 2a, the routes paragraph) and the revise round 1 Idempotency-Key bullet now say: decided first, then the input is checked, then the kept reply. Round 2's "a 400 is given again" bullet is marked superseded.

### Checks after revise round 3

All **Observed** on 2026-12-04, after the last code and test change.

| Check | Result |
|---|---|
| `npm run build` | Passed |
| `npm run lint` | Passed |
| `npm run type-check` | Passed |
| `npm test` (`.sdd-verify/vitest-round3.log`) | 516 files, 4,403 tests: 4,380 passed, 0 failed, 19 skipped, 4 todo. The five GEN-009 failures of round 2 are gone now that the review record is committed |
| Security scan | `not run`: no scan command; carried to G7 (pr feedback 1 item 8) |
| `check_residency.py` | PASSED: 0 region problems, 12 unrecorded locations (none added) |
| `check_graph_scopes.py` | PASSED |
| `check_traceability.py --feature 006 --stage implement` | FAILED on the same three ids as round 2: SIM-MCK-17 (F-049), BRU-003 (P-02), FS-ACC-06 (F-019) |
| `check_gate.py --feature 006 --gate G4` | Exit 1, the same STALE list as round 2 (G3 plan documents, G4 `tasks.md`); none of those files changed this round |
