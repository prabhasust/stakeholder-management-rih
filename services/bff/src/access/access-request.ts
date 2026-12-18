// One request through AccessControlledRecords (T048, T059; FR-002, FR-003, FR-015, FR-032, IA-12, AM-01, AM-02, AM-10;
// contracts/access-model-port.md section 3). AccessRequest holds who is asking, the store as that user, and what this
// request's settings read gave. It is created once per forCaller. The reads, the changes and the logging steps all take
// it, so they share one settings read and name the same administrator role on their entries.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import type { ScopeChangePort } from "../../../../connectors/record-store/port";
import {
  accessOf, grantCoversTable, grantHeld, refusal, ROLE_RIGHTS, type AccessSettings, type Action, type Decision, type KindClass, type ReturnedRow, type UserAccess,
} from "../../../../packages/access-model";
import { applySupportAccess, type SupportAccessDependency } from "../directory-access/support-access";
import type { AccessDiagnostics } from "../logging/access-diagnostics";
import type { RecordsGateway, SignedInUser, UserRecordStore } from "../records/records-gateway";
import type { AccessSettingsReader } from "./access-settings-reader";
import type { RefusalLogDependencies } from "./refusal-log";
import type { AccessEventFacts } from "./security-events";

/** Who is asking, all of it from the verified token (never from the request body or query, FR-032). */
export interface AccessCaller {
  /** The verified token's object id: the hub user id used for "own" and "own draft", and the entry's actingUser. */
  objectId: string;
  /** The token's `groups` claim; undefined when the token has none (refused, AM-01). */
  tokenGroups: readonly string[] | undefined;
  requestId: string;
  /** The user's own delegated token for the store, as F-005's gateway takes it. */
  signedInUser: SignedInUser;
}

export interface AccessControlledRecordsDependencies extends RefusalLogDependencies {
  gateway: RecordsGateway;
  settingsReader: AccessSettingsReader;
  /** Where a dropped row is reported (`access.mismatch`), with the request id only. */
  diagnostics: AccessDiagnostics;
  /** CON-08's bound scope-change action (port section 4). Absent, a scope change fails closed as unavailable. */
  scopeChanges?: ScopeChangePort;
  /**
   * F-009 (T055): F-008's active-elevation check on the hub clock. The backend always gives it (startBackend);
   * absent, F-006's decision is unchanged, as F-006's own suites build it.
   */
  supportAccess?: SupportAccessDependency;
}

/** The caller, the store as the caller, and what this request's latest settings read gave. */
export interface AccessRequest {
  caller: AccessCaller;
  store: UserRecordStore;
  dependencies: AccessControlledRecordsDependencies;
  /** The settings of the latest read, for loggedReadOf; undefined until read, or when they were not complete. */
  settings: AccessSettings | undefined;
  /** The user's access from the latest read, for the adminRole an entry names; undefined until read. */
  user: UserAccess | undefined;
  /** Set while a request gathers the rows of all its reads into one access-log entry (F-016 FR-011). */
  gathered?: GatheredRow[];
}

/** One returned record and the store table it is from. */
export type GatheredRow = ReturnedRow & { storeTable: string };

/** Starts a request: the store is opened as the signed-in user once, and nothing has been read yet. */
export function createAccessRequest(dependencies: AccessControlledRecordsDependencies, caller: AccessCaller): AccessRequest {
  const store = dependencies.gateway.forUser(caller.signedInUser, caller.requestId);
  return { caller, store, dependencies, settings: undefined, user: undefined };
}

/** The user's access for this request: the settings are read every time, never cached (IA-12). */
export async function userAccess(request: AccessRequest): Promise<UserAccess> {
  const read = await request.dependencies.settingsReader.read(request.store);
  // Settings the store could not give are unusable: no access at all (AM-10, fail closed).
  const checked = read.kind === "store-unavailable" ? { kind: "unusable" as const, problems: [] } : read;
  request.settings = checked.kind === "complete" ? checked.settings : undefined;
  const fromGroups = accessOf(request.caller.tokenGroups, checked, request.caller.objectId);
  // F-009 (T055, FR-026): a support administrator gets what an active elevation opens, asked now, before the store.
  request.user = await applySupportAccess(fromGroups, request.caller.objectId, request.dependencies.supportAccess);
  return request.user;
}

/** Sends the events of one written entry; a failed send never changes the reply (port section 3, step 6). */
export async function sendEventsOf(request: AccessRequest, facts: AccessEventFacts): Promise<void> {
  try {
    await request.dependencies.sendEvents(facts);
  } catch {
    request.dependencies.diagnostics.record("event_send_failed", request.caller.requestId);
  }
}

/** The administrator role a caller holds, named on their entries (FR-015, T-LOG-03). */
export function adminRoleOf(user: UserAccess | undefined): "hub_administrator" | "support_admin" | undefined {
  if (user?.roles.includes("hub_administrator")) return "hub_administrator";
  if (user?.roles.includes("support_admin")) return "support_admin";
  return undefined;
}

/** A failed reply in the shape of the connector results, with no retry and no time spent. */
export function failure(operation: string, category: SharedErrorCategory, fieldName?: string, reason?: string): ConnectorFailureResult {
  // F-022: a `refused` failure carries its reason (here `change_in_progress`); the key is absent for every other failure.
  const carried = category === "refused" && reason ? { reason } : {};
  return { status: "failure", operation, error: { category, retryable: false, fieldName, ...carried }, durationMilliseconds: 0, retryCount: 0 };
}

/**
 * Whether any role the user holds grants the action on the class at all (the role step before the store call). A
 * `while-elevated` grant counts only while the support step marked the request elevated (CR-F009-04).
 */
function mayEverDo(user: UserAccess, action: Action, kindClass: KindClass, storeTable: string | undefined): boolean {
  return user.roles.some((role) => ROLE_RIGHTS[role][action]
    .some((grant) => grant.kindClass === kindClass && grantCoversTable(grant, storeTable) && grantHeld(grant, user)));
}

/**
 * The role step: no role (AM-01), then whether any role grants the action on the table's class (AM-02). The table is
 * named so a grant about one table only (`personal-view`) never opens the rest of its class.
 */
export function roleStep(user: UserAccess, action: Action, kindClass: KindClass | undefined, storeTable?: string): Decision | undefined {
  if (user.roles.length === 0) return refusal("no_role");
  if (kindClass === undefined || !mayEverDo(user, action, kindClass, storeTable)) return refusal("action_not_allowed");
  return undefined;
}
