# In-process interfaces — F-006 Access model

**Ready for review (G3).** Contract for the TypeScript interfaces F-006 adds or extends inside one process (P5, IA-02). HTTP interfaces are in `access-bff.openapi.yaml` and `record-store-access.openapi.yaml`. Names, values and rule ids are those of `data-model.md`. Every function in §1 is **pure**: no network, no clock, no randomness (BE-22).

## 1. `packages/access-model/` (new shared module; imports only `packages/canonical-model/`)

```ts
type RoleId = "engager" | "relationship_owner" | "se_lead" | "approver" | "data_steward"
  | "executive" | "hub_administrator" | "compliance_reviewer" | "support_admin";   // role-identifiers.json
type Action = "view" | "create" | "edit" | "approve" | "export" | "delete";
type KindClass = "business" | "report" | "configuration" | "technical";
type TeamScope = "network" | "retail-facing";
type Scope = TeamScope | "hub-wide" | "network-and-retail-facing";
type Sensitivity = "general" | "sensitive" | "restricted";
type Receipt = "role" | "action" | "scope" | "sensitivity" | "field";
type RefusalReason = "no_role" | "action_not_allowed" | "own_draft" | "out_of_scope" | "below_clearance"
  | "not_found" | "hidden_field" | "settings_unusable" | "log_not_writable" | "scope_change_refused" | "self_grant_refused";

interface AccessSettings { /* access-settings.schema.json, parsed */ }
type SettingsRead = { kind: "complete"; settings: AccessSettings }
                  | { kind: "unusable"; problems: { key: string; problem: "missing" | "invalid" | "owning-team-gap" | "opinion-field-not-hidden" | "no-administrator-mapping" }[] };

interface UserAccess {            // data-model §6; never stored
  hubUserId: string;
  roles: RoleId[];
  scopes: TeamScope[];
  clearance: Partial<Record<TeamScope, Sensitivity>>;
  holdsColumnProfile: boolean;
  hubWideClearance: Sensitivity;   // highest per-scope clearance; "general" for a role holder with no team scope (§6, DEC-F006-19)
  hiddenFields: string[];          // "table.field"
}

interface RecordFacts {           // what the decision needs about one record; never a field value
  table: string; kindClass: KindClass; scope?: Scope; sensitivity?: Sensitivity;
  responsiblePerson?: string; submittedBy?: string; status?: string; hasParent: boolean; isLink: boolean;
}

type Decision = { allowed: true; receipt: Receipt }
              | { allowed: false; reason: RefusalReason; receipt: Receipt };   // reason: tests only, never logged

function checkSettings(rows: Record<string, unknown>): SettingsRead;                  // AM-08, R-09
function accessOf(tokenGroups: readonly string[] | undefined, read: SettingsRead, hubUserId: string): UserAccess; // AM-01, AM-10, §6
function canSee(user: UserAccess, scope: Scope | undefined, sensitivity: Sensitivity | undefined): boolean;      // AM-04; clearance tested for every scope, hub-wide included (§6)
function decideAction(user: UserAccess, action: Action, record: RecordFacts): Decision;                         // AM-01..AM-04
function linkScopeOf(artefact: { scope: Scope; sensitivity: Sensitivity }, person: { scope: Scope; sensitivity: Sensitivity }): { scope: Scope; sensitivity: Sensitivity };  // AM-06
function decideScopeChange(user: UserAccess, record: RecordFacts, target: { scope: TeamScope; sensitivity: Sensitivity }): Decision; // AM-07
function decideSettingsChange(admin: UserAccess, adminTokenGroups: readonly string[], current: SettingsRead,
  key: string, value: unknown, mode: "normal" | "repair", lastValidVersions?: Record<string, unknown>):
  Decision | { allowed: false; reason: "incomplete"; field: string };               // AM-08, AM-09, AM-16
// In "repair" mode only two changes are allowed: value equals lastValidVersions[key] (restore), or the change maps
// the repair administrator group to hub_administrator and does nothing else. Any other change is refused.
function loggedReadOf(user: UserAccess, rows: readonly { facts: RecordFacts; openedOpinionFields: string[] }[],
  settings: AccessSettings): { logged: boolean; recordIds: string[]; count: number; fieldNames: string[]; receipt: Receipt } ; // AM-11
function areasFor(user: UserAccess): { areas: string[]; actions: Record<KindClass, Action[]> };                  // FR-007
function previewSettingsImpact(current: AccessSettings, proposed: AccessSettings,
  users: readonly { groupIds: string[] }[] | null, recordCounts: readonly { scope: Scope; sensitivity: Sensitivity; count: number }[]):
  { usersGainingAccess: number | null; usersLosingAccess: number | null; recordsBecomingVisible: number; recordsBecomingHidden: number };   // R-12
// users is the seeded users in simulated mode and null in production (not built yet): the two user totals are then null.
// recordCounts come from count-only queries; the function returns totals only, never a breakdown by scope or level.
```

Rules every caller relies on: `decideAction` refuses before it looks at the record when the user has no role; a record not visible always gives `{ allowed: false, reason: "out_of_scope" | "below_clearance" | "not_found", receipt: "scope" }` (R-13); the role rights come from one table (`role-rights.ts`), never from branches.

## 2. `services/bff/src/auth/hub-roles.ts` (new; the name F-010 expects, G2 note 2)

```ts
/** The role identifiers the token's groups give, from setting identity.hubGroupRoles. Empty when none. */
function rolesHeldBy(tokenGroups: readonly string[], hubGroupRoles: AccessSettings["identity.hubGroupRoles"]): RoleId[];
```

F-004's `checkHubGroups` and `decideAuthOutcome` are unchanged and run first. `accessOf` calls `rolesHeldBy`.

## 3. `services/bff/src/access/` (new)

```ts
interface AccessSettingsReader {   // reads the seven srih_setting rows as the signed-in user, once per request; no cache (IA-12)
  read(store: UserRecordStore): Promise<SettingsRead | { kind: "store-unavailable" }>;
}

interface AccessLog {              // implemented on CON-08 (table srih_accesslogentry)
  // Written with the BACKEND SERVICE IDENTITY, never the caller's token (AM-13): a refusal of a user with no role is logged too.
  // The entry names the acting user (actingUser) from the verified token. recordTable and recordIds are checked against
  // their patterns first; a value that does not match becomes "invalid:<length>" (AM-15). A request over 100 ids is
  // split into linked entries (partNumber, partCount) so every id is held; "written: true" means every part is written.
  write(entry: AccessLogEntryInput): Promise<{ written: true } | { written: false }>;   // never throws for a store failure
  // AM-14: a general read whose entry could not be written is held here (at most 50, metadata only) and retried; false when full.
  hold(entry: AccessLogEntryInput): { held: true } | { held: false /* queue full: caller fails closed */ };
  query(q: { record: string } | { from: string; to: string }, cursor?: string): Promise<AccessLogPage>;
}

interface AccessControlledRecords {   // wraps F-005's RecordsGateway.forUser; the only way BFF code reaches records
  read(table: string, id: string): Promise<Result<RecordView>>;
  list(table: string, query: ListQuery): Promise<Result<Page<RecordView>>>;
  search(keyword: string, cursor?: string): Promise<Result<SearchPage>>;
  changesSince(table: string, point: string): Promise<Result<Page<RecordView>>>;
  readChangeHistory(table: string, id: string): Promise<Result<ChangeHistory>>;
  exportRows(table: string, query: ListQuery): Promise<Result<{ rows: RecordView[]; count: number }>>;  // file formats: later features
  create(table: string, fields: Fields): Promise<Result<Saved>>;
  update(table: string, id: string, version: string, changes: Fields): Promise<Result<Saved>>;
  archive(table: string, id: string, version: string): Promise<Result<Saved>>;
  approve(table: "srih_positionversion", id: string, version: string): Promise<Result<Saved>>;   // decision only; workflow is F-022
  changeScopeAndSensitivity(table: string, id: string, version: string, target: ScopeTarget): Promise<Result<ScopeChangeResult>>;
}
```

Each read operation, in this order: (1) `decideAction` with the action of the operation (AM-01 to AM-03); (2) the store call as the signed-in user; (3) `canSee` and hidden-field masking on every returned row (second check, R-01); (4) `loggedReadOf`; (5) `AccessLog.write` — if `written: false`, return `log_unavailable` and nothing else (FR-017), **except** a general read (no `sensitive` or `restricted` record in the reply, logged only for a ring-fenced scope or an opinion field): its entry goes to `AccessLog.hold` and the reply is sent, and if `hold` returns `held: false` (queue full) the read fails closed with `log_unavailable` (AM-14). A refusal is always written (step 1) with the service identity, whatever the caller's rights. Each write operation (create, update, archive, approve, settings change) writes its entry **before** the store call, with the decision's outcome; if that write fails nothing is sent to the store; if the store call then fails, a second entry with outcome `failed` is written. `changeScopeAndSensitivity` is the exception: its entry is written by the store action in the same transaction (§4); (6) `SecurityEventSender.send` (failure is a payload-free diagnostic only). A refusal at step 1 writes a `refused` entry and sends `access.denied` with `door=backend-for-frontend;requestId=<id>`. `Result` and errors are F-002's shared types; F-006 adds the categories `not_allowed` and `log_unavailable`.

## 4. CON-08 port addition (`connectors/record-store/port.ts`)

```ts
changeScopeAndSensitivity(context: CallContext, table: string, id: string, version: string,
  target: { scope: TeamScope; sensitivity: Sensitivity }, log: { requestId: string; detail?: string }):
  Promise<Result<{ version: string; childrenReset: number; linksReset: number; logEntryId: string }>>;
```

Maps to the bound action of `record-store-access.openapi.yaml`, which writes the access log entry and one held `IncompleteMove` per linked Document in the same transaction (research R-07; the reply also returns `documentsHeld`). The access log table has a new table rule `append-only-log` in `packages/canonical-model/table-rules.ts` (scope `hub-wide`, sensitivity `general`, no update, no archive; create **only by the backend service identity**), and two further port operations that are the **only** operations a service identity may call (every other CON-08 operation still refuses a service identity, as F-005 requires):

```ts
appendAccessLogEntry(context: ServiceCallContext, entry: AccessLogEntryRow): Promise<Result<{ id: string }>>;      // create on srih_accesslogentry only; entry.id is the BFF's logEntryId, written as srih_accesslogentryid and returned unchanged (data-model §8)
countRecords(context: ServiceCallContext, table: string, cell: { scope: Scope; sensitivity: Sensitivity }): Promise<Result<number>>;  // count only, no row (R-12)
```

`ServiceCallContext` is a new type that cannot be built from a signed-in user's token, and `appendAccessLogEntry` and `countRecords` refuse a `CallContext` that carries one; a test proves both refusals (T-LOG-11). The service identity is the BFF's managed identity: no secret, no new Graph scope. Reading a held `IncompleteMove` is part of reading its Document; F-007 completes it with `completeMove(context, documentId)` (F-007's operation, not built here).

## 5. `SecurityEventSender` (F-008's port; declared here only as F-006 calls it, research R-06)

**Decision** (convergence feedback 1, 2026-12-03, option 1 of OI-F006-IMPL-01): the event is F-008's merged `SecurityEvent` (`packages/security-domain/src/ports.ts`), built by F-008's `buildSecurityEvent` **unchanged**. F-006 declares no event type of its own; it narrows only what it sends:

```ts
import type { SecurityEvent } from "packages/security-domain";   // F-008's nine fields, unchanged
// What F-006 sends (data-model §9):
//   type:        "record.read" | "record.export" | "access.denied" | "permission.change" | "admin.action" (repair only)
//   user:        the directory object id (token oid) or "unknown"; never preferred_username or a sign-in name
//   scope:       one ring-fence scope per event; "hub-wide" when the target's scope is unknown; never empty
//   sensitivity: the most restrictive among this event's records; "restricted" when unknown; never empty
//   record:      a real { table, id }; srih_setting + setting row id for a settings change;
//                { table: "srih_accesslogentry", id: logEntryId } when the target is malformed or absent
//   result:      "allowed" | "denied" | "failed"   (a refusal is "denied")
//   detail:      keys only from F-008's list: door, requestId, rows, adminRole, refusal, action
//                (rows=<recordCount>; refusal=<receipt>|invalid_target; action=repair_restore|repair_map_group)
interface SecurityEventSender { send(event: SecurityEvent, eventKey: string): Promise<"inserted" | "duplicate">; }
```

The product sender is an adapter over F-008's `enqueueSecurityEvent(outbox, clock, eventKey, event)` (P-A, tasks feedback 2 item 8). The key is `access:<logEntryId>:<partNumber>:<scope>` (data-model §9). A request that touches records in several scopes sends one event per scope. **An event F-008's builder refuses is a defect**: the adapter lets `SecurityEventRefused` surface to the caller's test, and a test proves every event F-006 can build is accepted and reaches the outbox (rule 6). Tests use `tests/stand-ins/test-security-event-sender.ts`, which runs the same F-008 builder (DEC-F006-06).

## 6. Background service port (`services/background/src/domain/ports/access-decision-source.ts`, new; FR-025)

```ts
interface AccessDecisionSource {
  /** Is this caller allowed to take this job action? Job actions are `edit` on the configuration class (A-09). */
  mayTakeJobAction(callerTokenGroups: readonly string[] | undefined, callerId: string,
    jobAction: "manual-trigger" | "send-back" | "discard"): Promise<Decision>;
}
```

Implemented in `services/background/src/adapters/` with `packages/access-model` and the same settings read (R-02). It replaces the `callerKind` administrator check for the three job actions; F-012's audit-log and elevation ports are unchanged.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `specs/005-record-store-connector-and/plan.md` (port, gateway) | F-005 | `412609e38497` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/baseline/integration-simulation-spec.md` (§5.2) | v1.5 | `8c40d051c99b` |
