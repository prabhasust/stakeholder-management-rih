// GET /api/v1/me/access (T049; FR-001, FR-002, FR-007, FR-015; contracts/access-bff.openapi.yaml getMyAccess):
// the areas and actions the signed-in user's roles allow. It is worked out for this request from the token's groups
// and the access settings, read as the user (never cached), and never stored. It guides the web app's menu only;
// every request is decided again on the server (FR-003). A user whose groups give no role is refused 403, and the
// refusal is logged by the service identity like every other (AM-01, AM-13).
import type { ServerResponse } from "node:http";
import type { AccessLogListPort, AiLogWriterCallContext, AiLogWriterPort, CountCell, CountQuery, PositionStorePort, RegisterStorePort, ScopeChangePort, UsageMark } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { accessOf, areasFor, type AllowedAreas } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import type { AccessSettingsReader } from "../access/access-settings-reader";
import { logRefusal, type RefusalLogDependencies } from "../access/refusal-log";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { SourceGateways } from "../interactions/source-gateways";
import type { UserWorkbooks } from "../exports/workbooks-gateway";
import type { UserNotes } from "../onenote/notes-gateway";
import type { UserCalendar } from "../outlook/calendar-gateway";
import type { RecordsGateway } from "../records/records-gateway";

/** The access services the server is given. Absent, every F-006 route replies 503 (fail closed). */
export interface BackendAccessServices extends RefusalLogDependencies {
  gateway: RecordsGateway;
  /**
   * The user's own delegated token for the record store, for this request. In simulated mode it is the run's mock
   * token for that user. Undefined when there is none: the store is then not asked, and the request fails closed.
   */
  storeTokenFor(claims: VerifiedClaims): string | undefined;
  /**
   * Counts one table's records in one (scope, sensitivity) cell as the backend service identity: a count only, no
   * row (R-12, DEC-F006-12, constitution 1.2.0 P6). Used by the impact preview alone.
   */
  countRecords(table: TableName, cell: CountCell): Promise<ConnectorResult<number>>;
  /**
   * F-034 (CR-04): a count-only read of one table by a CountQuery, as the backend service identity: a number, never a row.
   * `requestId` is the door call's own, so the store's request log shows which page asked. Absent, the usage report answers 503.
   */
  countWhere?(table: TableName, query: CountQuery, requestId?: string): Promise<ConnectorResult<number>>;
  /**
   * F-034 (CR-04, CR-09, CR-10): creates one usage mark as the backend service identity. Create only: a mark already there is
   * counted as success and nothing is changed. Absent, no mark is written and the hub works as before.
   */
  markWeeklyActivity?(mark: UsageMark): Promise<ConnectorResult<{ id: string }>>;
  /** The users the impact preview counts: the seeded users in simulated mode; null elsewhere (not built yet). */
  impactUsers: readonly { groupIds: string[] }[] | null;
  /** CON-08's bound scope-change action (T077). Absent, a scope change replies 503 (fail closed). */
  scopeChanges?: ScopeChangePort;
  /** CON-08's list of access log entries, called as the signed-in reviewer (T087, RS-15). Absent, the log routes reply 503. */
  accessLogEntries?: AccessLogListPort;
  /**
   * F-014: CON-08's register operations (hierarchy queries, change sets), called as the signed-in user. Absent, the
   * register doors that need them answer 503 (fail closed, CR-F014-01).
   */
  registerStore?: RegisterStorePort;
  /**
   * F-022: CON-08's three position actions, called as the signed-in user. Absent, a door that needs one (the check for a
   * version the caller cannot see) answers 503 (fail closed).
   */
  positionStore?: PositionStorePort;
  /**
   * F-016: the mail and document gateways "View source" and the source chooser read through, as the signed-in user.
   * Absent, those doors answer 503 (fail closed).
   */
  sources?: SourceGateways;
  /**
   * F-018: the document store as the signed-in user, able to label what it stores. Apart from `sources`, which only
   * reads. Absent, a kept attachment stays waiting (fail closed).
   */
  documentStoreFor?: SourceGateways["documentsFor"];
  /**
   * F-024: the names on F-008's retention label list (its `retentionLabels` setting, read through CON-12), which a
   * document retention mapping may name. Absent, a change of that mapping answers 503 (fail closed).
   */
  retentionLabelNames?: () => Promise<readonly string[]>;
  /**
   * F-024 (FR-016): the client tenant's SharePoint host, which a document's edit address must be on. A setting a person
   * enters for sandbox and live (T099); absent in simulated mode, where no document has an edit address.
   */
  sharePointTenantHost?: string;
  /**
   * F-018: the signed-in user's own calendar, for capture only (F-016 reads no calendar, DEC-F016-09). Absent, capture
   * reads no meeting (fail closed).
   */
  calendarFor?: (claims: VerifiedClaims, requestId: string) => UserCalendar;
  /**
   * F-020 (CR-F020-01): the one identity that creates AI Suggestion log rows, and the port it does it through. The
   * context is made for each request so the rows carry that request's id. Absent, a proposal cannot be stored and the
   * capture proposal door answers `not_available` (fail closed).
   */
  aiLogWriter?: { port: AiLogWriterPort; contextFor(requestId: string): AiLogWriterCallContext };
  /**
   * F-033: the signed-in user's own workbooks (CON-07), for the S&E master spreadsheet stage. Absent, a workbook stage
   * answers 503 (fail closed).
   */
  workbooksFor?: (claims: VerifiedClaims, requestId: string) => UserWorkbooks;
  /**
   * F-033: the signed-in user's own notebooks (CON-06), for the OneNote import and its page reads. Absent, the notebook
   * doors answer 503 (fail closed).
   */
  notesFor?: (claims: VerifiedClaims, requestId: string) => UserNotes;
}

/** The reply body (contract schema MyAccess): roles, menu areas, and per record-kind class the actions held somewhere. */
export interface MyAccess {
  roles: string[];
  areas: string[];
  actions: AllowedAreas["actions"];
}

export type MyAccessOutcome =
  | { kind: "allowed"; body: MyAccess }
  | { kind: "not_allowed" }
  | { kind: "log_unavailable" }
  | { kind: "unavailable" };

export async function decideMyAccess(
  services: BackendAccessServices,
  settingsReader: AccessSettingsReader,
  claims: VerifiedClaims,
  requestId: string,
): Promise<MyAccessOutcome> {
  const token = services.storeTokenFor(claims);
  if (token === undefined) return { kind: "unavailable" };
  const read = await settingsReader.read(services.gateway.forUser({ reference: claims.oid, token }, requestId));
  if (read.kind === "store-unavailable") return { kind: "unavailable" };

  // Unusable settings give no role at all (AM-10), so the user is refused like a user with no role.
  const user = accessOf(claims.groups, read, claims.oid);
  if (user.roles.length === 0) {
    const logged = await logRefusal(services, { objectId: claims.oid, requestId, action: "read", receipt: "role" });
    return logged ? { kind: "not_allowed" } : { kind: "log_unavailable" };
  }
  const { areas, actions } = areasFor(user);
  return { kind: "allowed", body: { roles: [...user.roles], areas, actions } };
}

export function sendMyAccess(response: ServerResponse, body: MyAccess, requestId: string): void {
  response.statusCode = 200;
  response.setHeader("content-type", "application/json");
  response.setHeader("x-request-id", requestId);
  // What a user may do changes with their groups and the settings, so no browser or proxy keeps it.
  response.setHeader("cache-control", "no-store");
  response.end(JSON.stringify(body));
}
