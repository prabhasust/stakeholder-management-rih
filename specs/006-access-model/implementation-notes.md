# Implementation notes — F-006 Access model

Labels: **Source** (with ID), **Decision** (a person's, dated), **Proposal**, **Observed** (run in this checkout on the date given), **Inferred**.

`tasks.md` is changed only by ticking boxes. Everything else the implementer needs to record is here.

## How to read this change

_Filled by T114._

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
