// The backend server on `node:https`, TLS 1.2 or higher (FR-005, FR-006, NFR-002).
// Every request to /api/* goes through the same steps, and the first failure ends it with no hub data:
//   1 request identifier  2 rate limit  3 input limits  4 token checks (auth-decision.ts)
//   5 F-006 request validation (no body where the route takes none; at most 4,000 characters of JSON where it takes one)
//   6 the route
// Each request to /api/* writes exactly one log line (FR-011). Nothing is remembered between requests:
// the token is checked again every time (Story 2 scenario 3).
// F-009: when the profile names the background service (`jobControl`), the job-control relay routes join step 6:
// their input limits are checked before step 4, and the relay decides on the confirmed groups (job-control/relay.ts).
// F-006: a 403 of step 4 for a verified token (no hub group, no groups claim) is also written to the access log by the
// service identity and sent as access.denied (AM-13); the decision itself is F-004's and unchanged.
// F-013: F-008's elevation routes are served at `/bff/v1/…` (DEC-F013-03) after steps 1 to 3, with F-004's token checks
// as their authenticator. A test harness may add routes under `/api/test/` (the proving write door, DEC-F013-01); the
// server refuses to start with them outside simulated mode or without the harness variable (LS-08).
// F-019 (T022): `POST /api/v1/assistant/questions` joins step 6 (assistant/ask-route.ts). Its refusals before a
// question exists (no or unverified token, the per-client limit) are written once to F-006's log (DEC-F019-13).
// F-018: the capture doors join step 6 (api/capture-doors.ts). Two have body limits of their own (CR-F018-04 part D).
import { AsyncLocalStorage } from "node:async_hooks";
import { createServer, type Server } from "node:https";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createAccessSettingsReader } from "./access/access-settings-reader";
import { logRefusal } from "./access/refusal-log";
import { changeRecordScopeAndSensitivity } from "./api/scope-change-route";
import { listAccessLogEntries } from "./api/access-log-routes";
import { createAccessReportExport, type ExportOutcome } from "./api/access-report-export";
import { serveReportExport } from "./api/access-report-export-route";
import { hasBody, MAX_SETTINGS_BODY_CHARACTERS, readJsonBody } from "./api/access-request-validation";
import {
  changeAccessSetting, getAccessSettings, previewAccessSettingsImpact, refusalBeforeSettingsReplay, sendJson, type RouteOutcome,
} from "./api/access-settings-routes";
import { createIdempotentReplies } from "./api/idempotent-replies";
import { decideMyAccess, sendMyAccess, type BackendAccessServices } from "./api/me-access-route";
import { createElevationRoutes, type ElevationRouteDependencies } from "./api/elevation-routes";
import { createCursorKey, type CursorKey } from "./api/record-cursor";
import {
  getRecordDoor, listRecordsDoor, searchRecordsDoor, type RecordDoorCall, type RecordDoorOutcome, type RecordDoorServices,
} from "./api/record-doors";
import { getInteractionDoor, getTimelineDoor, getTimelineFilterChoicesDoor } from "./api/interaction-doors";
import { getInteractionSourceDoor, listSourceDocumentsDoor } from "./api/interaction-source-doors";
import { listInteractionTypesDoor } from "./api/interaction-type-doors";
import { roleLensRouteOf, serveRoleLensDoor } from "./api/role-lens-doors";
import { f039RouteOf } from "./api/f039-doors";
import { approvedAssistantsOf, type InterfaceSettings } from "./assistant-interface/settings";
import { askOnBehalfOfUser } from "./assistant-interface/interface-route";
import { listOperations } from "./assistant-interface/operations";
import { callerApplicationOf, clientClassOf, clientClassRefusal, type ClientClass, type ClientClassRefusal } from "./auth/caller-application";
import { serveAppAction, type AppActionServices } from "./app-actions/app-action-door";
import { serveDynamicsDoor, type DynamicsServices } from "./dynamics/dynamics-doors";
import { listRemovedInteractionsDoor } from "./api/interaction-removed-door";
import {
  confirmInteractionDoor, createInteractionDoor, refuseHardDeleteDoor, removeInteractionDoor, restoreInteractionDoor, updateInteractionDoor,
} from "./api/interaction-write-doors";
import { registerOperationTakesBody, registerRouteOf, serveRegisterDoor, type RegisterDoorServices } from "./api/register-doors";
import type { RegisterDoorOutcome, RegisterReplies } from "./api/register-door-call";
import { serveRiskDoor } from "./api/risk-door-registry";
import { riskOperationTakesBody, riskRouteOf, type RiskDoorServices } from "./api/risk-doors";
import { serveRelationshipDoor } from "./api/relationship-door-registry";
import { adminOperationTakesBody, adminOperationTakesQuery, adminRouteOf, serveAdminDoor, type AdminDoorServices } from "./admin/admin-routes";
import { holdsBusinessRole, type UsageMarker } from "./admin/usage-marks";
import { relationshipOperationTakesBody, relationshipRouteOf, type RelationshipDoorServices } from "./api/relationship-doors";
import { serveCommitmentDoor } from "./api/commitment-door-registry";
import { activityOperationTakesBody, activityRouteOf, serveActivityDoor, type ActivityDoorServices } from "./api/activity-doors";
import {
  dataQualityOperationTakesBody, dataQualityOperationTakesQuery, dataQualityRouteOf, MAX_DATA_QUALITY_BODY_CHARACTERS, serveDataQualityDoor,
  type DataQualityDoorServices,
} from "./api/data-quality-doors";
import { registerCommitmentFollowUp } from "./commitments/commitment-follow-up";
import { commitmentOperationTakesBody, commitmentRouteOf, type CommitmentDoorServices } from "./api/commitment-doors";
import { serveBriefingDoor } from "./briefings/briefing-door-registry";
import { briefingBodyLimitOf, briefingOperationTakesBody, briefingOperationTakesQuery, briefingRouteOf, type BriefingDoorServices } from "./briefings/briefing-doors";
import { serveDocumentDoor } from "./api/document-door-registry";
import { serveIssueDoor } from "./api/issue-door-registry";
import { issueOperationTakesBody, issueRouteOf } from "./api/issue-doors";
import { servePositionDoor } from "./api/position-door-registry";
import { positionOperationTakesBody, positionRouteOf } from "./api/position-doors";
import { policyWatchOperationIsWrite, policyWatchOperationTakesBody, policyWatchRouteOf, servePolicyWatchDoor, type PolicyWatchDoorServices, type ReceiptPortalServices } from "./policy-watch/routes";
import type { IssueDoorServices } from "./api/issue-door-call";
import { bodyLimitOf } from "./api/access-request-validation";
import { documentOperationTakesBody, documentRouteOf } from "./api/document-doors";
import type { DocumentDoorServices } from "./api/document-door-call";
import { serveAccountabilityDoor } from "./api/accountability-door-registry";
import type { AccountabilityDoorServices } from "./api/accountability-door-call";
import { accountabilityRouteOf, isUnderAccountabilityBase } from "./api/accountability-doors";
import { createAccessDiagnostics } from "./logging/access-diagnostics";
import { decideAuthOutcomeWithCaller, type AuthOutcome, type MembershipSource } from "./auth/auth-decision";
import { groupsOfNamedUser } from "./directory-access/confirm-membership";
import { JoseTokenVerifier } from "./auth/jose-token-verifier";
import type { TokenVerifier, VerifiedClaims } from "./auth/token-verifier";
import type { CallerAuthenticator } from "../../../packages/security-domain/src/ports";
import { sendLiveness, sendReadiness } from "./api/health-routes";
import { buildSignedInUser, sendSignedInUser } from "./api/me-route";
import { sendProblem, type ProblemKind } from "./api/problem";
import { ClientRateLimit } from "./api/rate-limit";
import { resolveRequestId } from "./api/request-id";
import { whoCanSeeResolverOf, type EnvironmentProfile } from "./config/environment-profile";
import {
  matchRelayRoute, MAX_RELAY_BODY_CHARACTERS, relayJobControl, type JobControlServices, type RelayedReply, type RelayRoute,
} from "./job-control/relay";
import type { AuthLog, LogReason } from "./logging/auth-log";
import { StdoutAuthLog } from "./logging/stdout-auth-log";
import { askAssistant, logRefusalBeforeQuestion, type AssistantServices } from "./assistant/ask-route";
import { readSuggestedQuestionsRoute } from "./assistant/suggested-questions-route";
import {
  changeAiFieldModeRoute, changeAiSwitchRoute, isSimulationProfile, listAiFieldModesRoute, readAiFieldModeRoute, readAiSwitchRoute,
  type AiControlCall, type AiControlServices,
} from "./assistant/ai-controls-routes";
import type { SecurityEventOutbox } from "../../../packages/security-domain/src/ports";
import { readSaasChanges } from "./saas/changes-route";
import { readSaasHealth } from "./saas/health-route";
import { captureRouteOf, serveCaptureDoor } from "./api/capture-doors";
import { notificationRouteOf, serveNotificationDoor, type NotificationDoorServices } from "./api/notification-doors";
import type { CaptureDoorServices } from "./api/capture-door-call";
import { isMatchingSwitchedOn } from "./capture/calendar-matching-switch";
import { createSendReplies, requestSaasSend } from "./saas/send-request-route";
import type { SaasBackendServices } from "./saas/settings";
import { dashboardRouteOf, serveDashboards } from "./reports/dashboard-routes";
import { exportRouteOf, sendExport, serveExport, type ExportReplies, type KeptExport } from "./reports/export-routes";
import { personalViewRouteOf, servePersonalViews } from "./reports/personal-view-routes";
import type { ReportsServices } from "./reports/report-types";
import { referenceDataRouteOf, serveReferenceData, type ReferenceDataServices } from "./api/reference-data";
import { createWebhookEntryPoint, SAAS_WEBHOOK_PATH } from "./saas/webhook-route";
// F-033: the four new areas, each with its own routes and enable switch (T015).
import { MIGRATION_DOORS } from "./migration/migration-doors";
import { ONENOTE_DOORS } from "./onenote/onenote-doors";
import { readAreaSwitches, serveAreaDoor, type AreaDoorServices, type AreaRoute } from "./api/area-doors";
import { exportRouteOf as listExportRouteOf } from "./exports/routes";
import { EXPORT_DOORS } from "./exports/export-doors";
import { KNOWLEDGE_DOORS } from "./knowledge/knowledge-doors";
import { knowledgeRouteOf } from "./knowledge/routes";
import { migrationRouteOf } from "./migration/routes";
import { onenoteRouteOf } from "./onenote/routes";

/** F-039: the path in front of a Power App action's id. */
const APP_ACTIONS_BASE = "/api/v1/app-actions/";

/** The area door a method and path name, or undefined when they name none. */
function areaRouteOf(method: string | undefined, path: string): AreaRoute | undefined {
  return migrationRouteOf(method, path) ?? onenoteRouteOf(method, path) ?? knowledgeRouteOf(method, path) ?? listExportRouteOf(method, path);
}

const MAX_AUTHORIZATION_CHARACTERS = 8192;

export interface BackendOptions {
  profile: EnvironmentProfile;
  tls: { cert: string | Buffer; key: string | Buffer };
  /** Defaults to the jose adapter. Tests pass a fake to reach one rule at a time. */
  verifier?: TokenVerifier;
  /** Defaults to standard output. */
  authLog?: AuthLog;
  /** The identity mock's local certificate, trusted for key reads in simulated mode only. */
  trustedCertificate?: Buffer;
  /** F-006's access services. Without them every F-006 route replies 503 and no refusal is access-logged. */
  access?: BackendAccessServices;
  /**
   * F-008's elevation services (F-013 DEC-F013-03). The routes are served at the contract's own base, `/bff/v1/…`; the
   * caller comes from F-004's token checks. Without them every `/bff/` call replies 503.
   */
  elevation?: Omit<ElevationRouteDependencies, "authenticator">;
  /**
   * Test only (F-013 DEC-F013-01, LS-08): routes under `/api/test/`, such as the proving write door. Refused at start
   * unless the mode is `simulated` and the test harness variable is set, so no other build can carry them (T-08).
   */
  testRoutes?: TestRoutes;
  /**
   * The read doors' cursor key (F-013 R-09, OI-F013-04). Simulated mode makes one at each start when none is given; a
   * hosted backend must be given the key every instance shares, or every read door answers 503.
   */
  cursorKey?: CursorKey;
  /**
   * F-009: the directory pick-up's membership record and the hub clock. Required: every request is decided on what
   * the directory last said, so a backend with no pick-up confirms nobody (FR-010).
   */
  membership: MembershipSource;
  /**
   * F-009 (T034): what the job-control relay needs. The relay routes exist only when the profile has `jobControl`;
   * with the routes there but no services given, every relayed request gets the contract's 503 (fail closed).
   */
  jobControl?: JobControlServices;
  /**
   * F-019 (T022): CON-11 and the user's assistant token, built by the caller for the profile's mode. Without them, or
   * without the outbox, the ask route answers 503 and nothing is sent (fail closed).
   */
  assistant?: AssistantServices;
  /**
   * F-029: the CON-18 mode settings, read once at start (assistant-interface/settings.ts). Absent means simulated. In any other
   * mode a mock token is refused on the interface routes (IFC-03), so a token the identity mock made never works there.
   */
  interfaceSettings?: InterfaceSettings;
  /**
   * F-034 (D-10): writes the `opened` usage mark after a business-role holder's `GET /api/me` is answered. Absent, no mark is
   * written and the reply is the same.
   */
  usageMarker?: UsageMarker;
  /** F-008's security-event outbox, where the assistant's `ai.query` events go (closes the outbox gap). */
  securityEvents?: SecurityEventOutbox;
  /** F-041: what the SaaS routes need. Without it they answer 503 and nothing leaves the hub (fail closed). */
  saas?: SaasBackendServices;
  /** F-039: CON-19 and the signed-in user's Dynamics 365 token. Without them the Dynamics routes answer 503 (fail closed). */
  dynamics?: DynamicsServices;
  /**
   * F-039 (CR-F039-03): the client ids of the Power Apps allowed to call the app actions. Given (even empty), the caller
   * rule is on: the web client reaches every route but the app actions, a listed Power App reaches only the app actions,
   * and any other client reaches nothing. Left out, the rule is off; the started system always gives it. The assistant
   * interface is outside this rule: only an approved assistant reaches it (F-029, IFC-06).
   */
  powerAppClientIds?: readonly string[];
  /** F-039: CON-20, the door behind `/api/v1/app-actions/{actionId}`. Without it that door answers 503 (fail closed). */
  appActions?: AppActionServices;
  /** F-027: CON-10 and the viewer's reporting token. Without them the dashboard routes answer 503 (fail closed). */
  reports?: ReportsServices;
  /** F-045: CON-16, to read a submission's status as the opening user (DEC-F045-03). Without it a receipt's status is shown as not checked and nothing is sent. */
  receiptPortal?: ReceiptPortalServices;
  /**
   * F-042: CON-25 and the person's token for the reference database. Without it (any mode but simulated) the reference-data
   * routes answer 200 `not_available` and no gateway is built (fail closed).
   */
  referenceData?: ReferenceDataServices;
  /**
   * Test only (F-018 data-model §3.1): switches calendar matching on. Refused at start unless the mode is `simulated`
   * and the test harness variable is set, so no other build can read a calendar before DEC-F018-27 is decided.
   */
  calendarMatchingTestSwitch?: boolean;
  /**
   * Test only (F-025): the clock the relationship doors count days with. The records mock moves the pack's dates to the
   * day the system started, so a test that compares day counts with the answer key fixes the time of day too. Refused at
   * start unless the mode is `simulated` and the test harness variable is set.
   */
  relationshipClock?: () => Date;
}

/** What a test route is given after the request steps passed: the caller, the request id and the parsed URL. */
export interface TestRouteCall {
  claims: VerifiedClaims;
  roles: readonly string[];
  requestId: string;
  url: URL;
  access?: BackendAccessServices;
}

/** Handles a request under `/api/test/`; resolves false when the path is not one of its own (then 404). */
export type TestRoutes = (request: IncomingMessage, response: ServerResponse, call: TestRouteCall) => Promise<boolean>;

const TEST_PATH_PREFIX = "/api/test/";
const ELEVATION_BASE = "/bff";

/** LS-08: test routes only in simulated mode, and only when the test harness started the backend. */
function assertTestRoutesAllowed(options: BackendOptions): void {
  if (options.testRoutes === undefined) return;
  if (options.profile.mode !== "simulated" || process.env.SRIH_TEST_HARNESS !== "1") {
    throw new Error("The backend refuses test routes outside a simulated test harness.");
  }
}

/** F-018: the same rule for the switch that turns calendar matching on. */
function assertMatchingTestSwitchAllowed(options: BackendOptions): void {
  if (options.calendarMatchingTestSwitch !== true) return;
  if (options.profile.mode !== "simulated"|| process.env.SRIH_TEST_HARNESS !== "1") {
    throw new Error("The backend refuses the calendar matching test switch outside a simulated test harness.");
  }
}

/** F-025: the same rule for the relationship clock. */
function assertRelationshipClockAllowed(options: BackendOptions): void {
  if (options.relationshipClock === undefined) return;
  if (options.profile.mode !== "simulated" || process.env.SRIH_TEST_HARNESS !== "1") {
    throw new Error("The backend refuses the relationship test clock outside a simulated test harness.");
  }
}

/** The background service's reply, passed back unchanged: status, body, content type and Retry-After. */
function sendRelayed(response: ServerResponse, reply: RelayedReply, requestId: string): void {
  response.statusCode = reply.status;
  response.setHeader("x-request-id", requestId);
  response.setHeader("cache-control", "no-store");
  if (reply.contentType !== undefined) response.setHeader("content-type", reply.contentType);
  if (reply.retryAfter !== undefined) response.setHeader("retry-after", reply.retryAfter);
  response.end(reply.body);
}

/**
 * The relay body rule: none, optional or required JSON within the input limit. A value of undefined means no body.
 * The body is read even where none is taken, because a client may send an empty POST body in chunks: empty is none.
 */
async function readRelayBody(request: IncomingMessage, route: RelayRoute): Promise<{ ok: true; value: unknown } | { ok: false }> {
  let text = "";
  if (hasBody(request)) {
    request.setEncoding("utf8");
    for await (const chunk of request) {
      text += String(chunk);
      if (text.length > MAX_RELAY_BODY_CHARACTERS) return { ok: false };
    }
  }
  if (text === "") return route.body === "required" ? { ok: false } : { ok: true, value: undefined };
  if (route.body === "none") return { ok: false };
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
}

/** The reasons `confirmMembership` gives (data-model §3). */
const MEMBERSHIP_REASONS: readonly string[] = ["membership_unconfirmed", "account_disabled", "token_predates_change"];

/** The problem reply for a refusal of the token checks. The reason itself goes to the log only. */
function problemOfRefusal(outcome: Extract<AuthOutcome, { kind: "refused" }>): ProblemKind {
  if (outcome.status === 503) return "identity_unavailable";
  if (outcome.reason === "token_predates_change") return "token_predates_change";
  return outcome.status === 401 ? "not_signed_in" : "not_allowed";
}

/** The routes served under /api. A path not listed, or sent with another method, is 404. */
const ME_PATH = "/api/me";
const MY_ACCESS_PATH = "/api/v1/me/access";
const SETTINGS_PATH = "/api/v1/access/settings";
const SETTING_KEY_PREFIX = `${SETTINGS_PATH}/`;
const IMPACT_PATH = `${SETTINGS_PATH}/impact`;
/** /api/v1/records/{table}/{id}/scope-change; the route checks the table and the id against the input limits. */
const SCOPE_CHANGE_PATH = /^\/api\/v1\/records\/([a-z][a-z-]{0,39})\/([^/]+)\/scope-change$/;
const LOG_ENTRIES_PATH = "/api/v1/access-log/entries";
const LOG_EXPORTS_PATH = "/api/v1/access-log/exports";
// F-013's read doors. The table and the id are checked by the door itself against the contract's limits.
const RECORD_LIST_PATH = /^\/api\/v1\/records\/([^/]+)$/;
const RECORD_ONE_PATH = /^\/api\/v1\/records\/([^/]+)\/([^/]+)$/;
const RECORD_SEARCH_PATH = /^\/api\/v1\/records\/([^/]+)\/search$/;
// F-016's two interaction form writes (createInteraction, updateInteraction). They carry the four text fields, so
// they alone take a body of up to 32,000 characters (CR-F016-05, FR-013); every other route keeps 4,000.
const INTERACTIONS_PATH = "/api/v1/interactions";
// `removed`, `source-documents` and `types` are their own operations, not the id of an interaction.
const INTERACTION_ONE_PATH = /^\/api\/v1\/interactions\/(?!removed$|source-documents$|types$)([^/]+)$/;
const MAX_INTERACTION_BODY_CHARACTERS = 32_000;
/** F-034 CR-06: a reorder names up to 200 values with a version each, so its body may be 24,000 characters; every other register body stays at 4,000. */
const MAX_REORDER_BODY_CHARACTERS = 24_000;
// confirmInteraction takes no body (a body is refused), so it is a route of its own, outside BODY_ROUTES.
const INTERACTION_CONFIRM_PATH = /^\/api\/v1\/interactions\/([^/]+)\/confirm$/;
// The two source reads (T029): "View source" for one interaction, and the documents a source may be chosen from.
const INTERACTION_SOURCE_PATH = /^\/api\/v1\/interactions\/([^/]+)\/source$/;
const SOURCE_DOCUMENTS_PATH = "/api/v1/interactions/source-documents";
// The interaction types a user may pick (T043): like the two source reads, no body and no query.
const INTERACTION_TYPES_PATH = "/api/v1/interactions/types";
// The removal doors (T035): remove takes a small body (the kind), restore takes none, and the restore list takes a query.
const INTERACTION_REMOVAL_PATH = /^\/api\/v1\/interactions\/([^/]+)\/removal$/;
const INTERACTION_RESTORE_PATH = /^\/api\/v1\/interactions\/([^/]+)\/restore$/;
const REMOVED_LIST_PATH = "/api/v1/interactions/removed";

// F-016's person timeline read (getTimeline). It takes a body, like the search, so it keeps the 4,000-character limit.
const TIMELINE_QUERY_PATH = "/api/v1/timeline/query";
// getTimelineFilterChoices takes a body of the same size and is served by the same branch (F-016 T027).
const TIMELINE_CHOICES_PATH = "/api/v1/timeline/filter-choices";

// F-019's ask route (contracts/assistant-bff.openapi.yaml `askAssistant`).
const ASSISTANT_ASK_PATH = "/api/v1/assistant/questions";
// F-028's one route: the Ask pane's suggested questions (contracts/ask-pane-bff.openapi.yaml `readSuggestedQuestions`).
const SUGGESTED_QUESTIONS_PATH = "/api/v1/assistant/suggested-questions";
// F-019's AI controls (T029). A field is checked against the AI-enabled field list by the route itself (400 naming
// `column` for any other), so the path takes any two segments here.
const AI_SWITCH_PATH = "/api/v1/ai/switch";
const AI_FIELD_MODES_PATH = "/api/v1/ai/field-modes";
const AI_FIELD_MODE_PATH = /^\/api\/v1\/ai\/field-modes\/([^/]+)\/([^/]+)$/;

type ApiRoute = "me" | "my-access" | "settings" | "setting-change" | "impact" | "scope-change" | "log-entries" | "log-export"
  | "record-list" | "record-one" | "record-search" | "register-read" | "register-write" | "assistant-ask" | "suggested-questions"
  | "ai-switch-read" | "ai-switch-change" | "ai-field-modes" | "ai-field-mode-read" | "ai-field-mode-change"
  | "interaction-write" | "interaction-read" | "interaction-confirm" | "interaction-removal" | "interaction-restore"
  | "interaction-removed" | "interaction-source" | "interaction-types" | "timeline-query" | "risk-read" | "risk-write"
  | "commitment-read" | "commitment-write" | "document-read" | "document-write" | "accountability-read" | "saas-send" | "saas-changes" | "saas-health"
  | "issue-read" | "issue-write" | "position-read" | "position-write" | "position-action" | "capture-read" | "capture-query" | "capture-write" | "relationship-read" | "relationship-write" | "dashboards" | "dashboard-export"
  | "personal-view-read" | "personal-view-write" | "personal-view-delete" | "area-read" | "area-query" | "area-write"
  | "activity-read" | "activity-write" | "notification-read" | "notification-query" | "notification-write"
  | "data-quality-query" | "data-quality-read" | "data-quality-write"
  | "admin-read" | "admin-query" | "admin-write"
  | "role-lens-read"
  | "reference-read" | "reference-query"
  | "f039-read"
  | "briefing-read" | "briefing-query" | "briefing-write"
  // F-045: the policy watch doors. A change that takes no body (removing a link) is its own route, so a body sent to it is refused.
  | "policy-watch-read" | "policy-watch-write" | "policy-watch-action"
  | "assistant-interface-ask" | "assistant-interface-operations";

// F-029's two interface routes (contracts/assistant-interface.openapi.yaml). Every path under the base is the interface's.
const ASSISTANT_INTERFACE_BASE = "/api/v1/assistant-interface/";
const ASSISTANT_INTERFACE_ASK_PATH = `${ASSISTANT_INTERFACE_BASE}questions`;
const ASSISTANT_INTERFACE_OPERATIONS_PATH = `${ASSISTANT_INTERFACE_BASE}operations`;

// F-041's routes (contracts/saas-bff.openapi.yaml), for a hub administrator only.
const SAAS_SEND_PATH = "/api/v1/saas/send-requests";
const SAAS_CHANGES_PATH = "/api/v1/saas/changes";
const SAAS_HEALTH_PATH = "/api/v1/saas/health";

function apiRouteOf(method: string | undefined, path: string): ApiRoute | undefined {
  // F-042's reference-data routes: a table page (a GET with `after`) and a named query (a POST with a body).
  const referenceRoute = referenceDataRouteOf(method ?? "", path);
  if (referenceRoute) return referenceRoute.operation === "readReferencePage" ? "reference-read" : "reference-query";
  // F-027's dashboard reads.
  if (dashboardRouteOf(method ?? "", path)) return "dashboards";
  if (exportRouteOf(method ?? "", path)) return "dashboard-export";
  // F-027's personal views, split like the other doors by what each takes.
  const viewRoute = personalViewRouteOf(method ?? "", path);
  if (viewRoute) return method === "GET" ? "personal-view-read" : method === "DELETE" ? "personal-view-delete" : "personal-view-write";
  // F-015's role lens doors: three GETs, each with a query and no body.
  if (roleLensRouteOf(method, path)) return "role-lens-read";
  // F-039's five doors (Dynamics 365 reads and the Power App action): GET with a query and no body; 501 until T036 and T048.
  if (f039RouteOf(method, path)) return "f039-read";
  // F-045: the policy watch doors, split the same way as the issue and position doors.
  const watchRoute = policyWatchRouteOf(method, path);
  if (watchRoute) return policyWatchOperationTakesBody(watchRoute.operation) ? "policy-watch-write" : policyWatchOperationIsWrite(watchRoute.operation) ? "policy-watch-action" : "policy-watch-read";
  // F-018's capture doors, split by what the door takes: a body, a query, or neither.
  const captureRoute = captureRouteOf(method, path);
  if (captureRoute) return captureRoute.bodyLimit !== undefined ? "capture-write" : captureRoute.takesQuery ? "capture-query" : "capture-read";
  // F-032's notification doors: the list takes a query, the choices save takes a body, the rest neither.
  const notificationRoute = notificationRouteOf(method, path);
  if (notificationRoute) return notificationRoute.takesBody ? "notification-write" : notificationRoute.takesQuery ? "notification-query" : "notification-read";
  // F-033's doors, split the same way. A POST with no body limit (check, load, sign-off) takes no body and no query.
  const areaRoute = areaRouteOf(method, path);
  if (areaRoute) return areaRoute.bodyLimit !== undefined ? "area-write" : areaRoute.takesQuery ? "area-query" : "area-read";
  if (method === "GET" && path === SAAS_HEALTH_PATH) return "saas-health";
  if (method === "POST" && path === SAAS_SEND_PATH) return "saas-send";
  if (method === "GET" && path === SAAS_CHANGES_PATH) return "saas-changes";
  if (method === "POST" && path === ASSISTANT_ASK_PATH) return "assistant-ask";
  if (method === "POST" && path === ASSISTANT_INTERFACE_ASK_PATH) return "assistant-interface-ask";
  if (method === "GET" && path === ASSISTANT_INTERFACE_OPERATIONS_PATH) return "assistant-interface-operations";
  if (method === "GET" && path === SUGGESTED_QUESTIONS_PATH) return "suggested-questions";
  if (path === AI_SWITCH_PATH) return method === "GET" ? "ai-switch-read" : method === "PUT" ? "ai-switch-change" : undefined;
  if (method === "GET" && path === AI_FIELD_MODES_PATH) return "ai-field-modes";
  if (AI_FIELD_MODE_PATH.test(path)) return method === "GET" ? "ai-field-mode-read" : method === "PUT" ? "ai-field-mode-change" : undefined;
  // F-014's register doors: every operation of the register contract, and no other method or path under it.
  // "register-read" is any register door that takes no body (every GET, and archive, confirm and end secondary owner).
  const registerRoute = registerRouteOf(method, path);
  if (registerRoute) return registerOperationTakesBody(registerRoute.operation) ? "register-write" : "register-read";
  // F-023's risk doors, split the same way.
  const riskRoute = riskRouteOf(method, path);
  if (riskRoute) return riskOperationTakesBody(riskRoute.operation) ? "risk-write" : "risk-read";
  // F-025's relationship doors, split the same way.
  const relationshipRoute = relationshipRouteOf(method, path);
  if (relationshipRoute) return relationshipOperationTakesBody(relationshipRoute.operation) ? "relationship-write" : "relationship-read";
  // F-034's administration doors: a write takes a body, the usage report takes a query, the others neither.
  const adminRoute = adminRouteOf(method, path);
  if (adminRoute) return adminOperationTakesBody(adminRoute.operation) ? "admin-write" : adminOperationTakesQuery(adminRoute.operation) ? "admin-query" : "admin-read";
  // F-030's briefing doors, split by what each takes: a body, a query, or neither.
  const briefingRoute = briefingRouteOf(method, path);
  if (briefingRoute) return briefingOperationTakesBody(briefingRoute.operation) ? "briefing-write" : briefingOperationTakesQuery(briefingRoute.operation) ? "briefing-query" : "briefing-read";
  // F-021's commitment doors, split the same way.
  // F-024 T042: the document doors, split the same way.
  const documentRoute = documentRouteOf(method, path);
  if (documentRoute) return documentOperationTakesBody(documentRoute.operation) ? "document-write" : "document-read";
  // F-022 T029, T030: the issue doors, split the same way.
  const issueRoute = issueRouteOf(method ?? "", path);
  if (issueRoute) return issueOperationTakesBody(issueRoute.operation) ? "issue-write" : "issue-read";
  // F-022 T037: the position doors, split the same way. A change that takes no body (submit, retire, discard) is its own route, so a
  // body sent to it is refused, never read.
  const positionRoute = positionRouteOf(method ?? "", path);
  if (positionRoute) {
    if (positionOperationTakesBody(positionRoute.operation)) return "position-write";
    return method === "GET" ? "position-read" : "position-action";
  }
  const commitmentRoute = commitmentRouteOf(method, path);
  if (commitmentRoute) return commitmentOperationTakesBody(commitmentRoute.operation) ? "commitment-write" : "commitment-read";
  // F-026's accountability doors (CR-F026-03): GET on the three paths only. Any other method is not claimed, so it is the
  // router's 404 with no store call (FR-008).
  if (accountabilityRouteOf(method, path)) return "accountability-read";
  // F-035's activity doors, split the same way. Only `sendMention` takes a body; the other four changes carry no body.
  const activityRoute = activityRouteOf(method, path);
  if (activityRoute) return activityOperationTakesBody(activityRoute.operation) ? "activity-write" : "activity-read";
  // F-031's data quality and digest doors: a write with a body, a read that takes a query, or neither (recertify is a POST with no body).
  const dataQualityRoute = dataQualityRouteOf(method, path);
  if (dataQualityRoute) {
    if (dataQualityOperationTakesBody(dataQualityRoute.operation)) return "data-quality-write";
    return dataQualityOperationTakesQuery(dataQualityRoute.operation) ? "data-quality-query" : "data-quality-read";
  }
  if ((method === "POST" && path === INTERACTIONS_PATH) || (method === "PATCH" && INTERACTION_ONE_PATH.test(path))) return "interaction-write";
  if (method === "POST" && INTERACTION_CONFIRM_PATH.test(path)) return "interaction-confirm";
  if (method === "POST" && INTERACTION_REMOVAL_PATH.test(path)) return "interaction-removal";
  if (method === "POST" && INTERACTION_RESTORE_PATH.test(path)) return "interaction-restore";
  if (method === "GET" && path === REMOVED_LIST_PATH) return "interaction-removed";
  if (method === "GET" && (path === SOURCE_DOCUMENTS_PATH || INTERACTION_SOURCE_PATH.test(path))) return "interaction-source";
  if (method === "GET" && path === INTERACTION_TYPES_PATH) return "interaction-types";
  // getInteraction, and the always-refused hard delete: neither takes a body or a query.
  if ((method === "GET" || method === "DELETE") && INTERACTION_ONE_PATH.test(path)) return "interaction-read";
  if (method === "POST" && (path === TIMELINE_QUERY_PATH || path === TIMELINE_CHOICES_PATH)) return "timeline-query";
  if (method === "POST" && RECORD_SEARCH_PATH.test(path)) return "record-search";
  if (method === "GET" && RECORD_LIST_PATH.test(path)) return "record-list";
  if (method === "GET" && RECORD_ONE_PATH.test(path)) return "record-one";
  if (method === "GET" && path === LOG_ENTRIES_PATH) return "log-entries";
  if (method === "POST" && path === LOG_EXPORTS_PATH) return "log-export";
  if (method === "POST" && SCOPE_CHANGE_PATH.test(path)) return "scope-change";
  if (method === "GET" && path === ME_PATH) return "me";
  if (method === "GET" && path === MY_ACCESS_PATH) return "my-access";
  if (method === "GET" && path === SETTINGS_PATH) return "settings";
  if (method === "POST" && path === IMPACT_PATH) return "impact";
  if (method === "PUT" && path.startsWith(SETTING_KEY_PREFIX)) return "setting-change";
  return undefined;
}

/** The routes that take a JSON body; every other route refuses one. */
const BODY_ROUTES: readonly ApiRoute[] = [
  "setting-change", "impact", "scope-change", "log-export", "record-search", "register-write", "assistant-ask", "ai-switch-change",
  "ai-field-mode-change", "interaction-write", "interaction-removal", "timeline-query", "risk-write", "commitment-write", "saas-send",
  "capture-write", "document-write", "relationship-write", "dashboard-export", "personal-view-write", "area-write", "activity-write", "data-quality-write", "admin-write",
  "issue-write", "position-write", "reference-query", "assistant-interface-ask",
  "briefing-write", "notification-write", "policy-watch-write",
];
/** The doors whose reply names `body` when it is over the limit or not JSON (contract BadRequest, threat T-16). */
const BODY_NAMING_ROUTES: readonly ApiRoute[] = ["record-search", "register-write", "interaction-write", "interaction-removal", "timeline-query", "risk-write", "commitment-write", "issue-write", "position-write", "capture-write", "relationship-write", "dashboard-export", "personal-view-write", "area-write", "activity-write", "data-quality-write", "reference-query", "briefing-write", "notification-write", "policy-watch-write"];
/** A relationship body holds a comment of 4,000 characters and a few short fields; over this is 413 (contract TooLarge). */
const MAX_RELATIONSHIP_BODY_CHARACTERS = 8_000;
/** A risk body holds a description and actions of 4,000 characters each, more than the other routes' limit. */
const MAX_RISK_BODY_CHARACTERS = 20_000;
/** A commitment body holds a description and a closure note of 4,000 characters each, and two lists of names (CR-F021-07). */
const MAX_COMMITMENT_BODY_CHARACTERS = 20_000;
/** F-024: an upload body holds the file as base64, up to 4 MB of bytes, and its few fields (contract `x-srih-body-limit`). */
const MAX_UPLOAD_BODY_CHARACTERS = 5_600_000;
/** The routes that take a query string (each checks its own parameters' limits); on any other a query is refused. */
const QUERY_ROUTES: readonly ApiRoute[] = [
  "log-entries", "record-list", "record-one", "register-read", "interaction-removed", "risk-read", "commitment-read", "issue-read", "position-read", "accountability-read", "saas-changes",
  "capture-query", "relationship-read", "document-read", "dashboards", "personal-view-read", "area-query", "activity-read", "data-quality-query", "admin-query", "role-lens-read", "reference-read",
  "f039-read", "briefing-query", "notification-query", "policy-watch-read",
];
/** A saved view holds up to 20 filters of up to 200 characters each. */
const MAX_PERSONAL_VIEW_BODY_CHARACTERS = 8_000;

/** The first value of a request header, or undefined when it was not sent. */
/**
 * Whether a reply is kept for a repeated Idempotency-Key. A reply that says the outcome is unknown or the service was
 * unavailable is not: the caller is told to look and try again, and a repeat must then really be tried again.
 */
const RETRY_PROBLEMS: readonly ProblemKind[] = ["unavailable", "outcome_unknown", "log_unavailable", "throttled"];
function isFinalOutcome(routed: RouteOutcome): boolean {
  return routed.kind !== "problem" || !RETRY_PROBLEMS.includes(routed.problem);
}

/** A path the backend does not serve: 404 with the request id and no body. */
function sendNotFound(response: ServerResponse, requestId: string): void {
  response.statusCode = 404;
  response.setHeader("x-request-id", requestId);
  response.end();
}

/** A change with nothing to say back: 204 with the request id and no body. */
function sendNoContent(response: ServerResponse, requestId: string): void {
  response.statusCode = 204;
  response.setHeader("x-request-id", requestId);
  response.setHeader("cache-control", "no-store");
  response.end();
}

/** A declared door not built yet: 501 with the request id and no body. */
function sendNotImplemented(response: ServerResponse, requestId: string): void {
  response.statusCode = 501;
  response.setHeader("x-request-id", requestId);
  response.end();
}

function headerOf(request: IncomingMessage, name: string): string | undefined {
  const value = request.headers[name];
  return typeof value === "string" ? value : undefined;
}

/** F-019's five AI control routes (assistant/ai-controls-routes.ts). */
function serveAiControl(apiRoute: ApiRoute, services: AiControlServices, call: AiControlCall, path: string, body: unknown): Promise<RouteOutcome> {
  const [, table = "", column = ""] = AI_FIELD_MODE_PATH.exec(path) ?? [];
  if (apiRoute === "ai-switch-read") return readAiSwitchRoute(services, call);
  if (apiRoute === "ai-switch-change") return changeAiSwitchRoute(services, call, body);
  if (apiRoute === "ai-field-modes") return listAiFieldModesRoute(services, call);
  if (apiRoute === "ai-field-mode-read") return readAiFieldModeRoute(services, call, table, column);
  return changeAiFieldModeRoute(services, call, table, column, body);
}

export function createBackendServer(options: BackendOptions): Server {
  assertTestRoutesAllowed(options);
  // F-021: "Add commitment" on an interaction's page. Registering again replaces the same place, so a restart in one process is safe.
  registerCommitmentFollowUp();
  assertMatchingTestSwitchAllowed(options);
  assertRelationshipClockAllowed(options);
  const { profile } = options;
  const verifier = options.verifier
    ?? new JoseTokenVerifier(profile, { trustedCertificate: profile.mode === "simulated" ? options.trustedCertificate : undefined });
  const authLog = options.authLog ?? new StdoutAuthLog();
  const rateLimit = new ClientRateLimit(profile.backend.rateLimit);
  const { access } = options;
  const settingsReader = createAccessSettingsReader();
  // One reply store for the server's life: a repeat of a settings change or a scope change gets its first reply.
  const idempotentReplies = createIdempotentReplies();
  // F-041: kept replies of send requests, and the ones still being served.
  const sendReplies = createSendReplies();
  // F-014's register write doors keep their replies the same way, with the sends still being served (FR-010, FR-027).
  const registerReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  // F-016's interaction writes keep theirs the same way, apart from the register's.
  const interactionReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  const riskReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  const commitmentReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  const relationshipReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  const adminReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  const notificationReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  const captureReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  const issueReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  const documentReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  const viewReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  // F-027's export routes keep the first status and request identifier for a repeat, never the file.
  const exportReplies: ExportReplies = { kept: createIdempotentReplies<KeptExport>(), inFlight: new Map() };
  const activityReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  const dataQualityReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  const calendarMatchingSwitchedOn = isMatchingSwitchedOn(options.calendarMatchingTestSwitch);
  // F-033: the four area switches are read once, here, at start (T015).
  const areaSwitches = readAreaSwitches(process.env, profile.mode);
  const areaReplies: RegisterReplies = { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() };
  // The access report export (T089): its per-user call limit, continuation tokens and kept CSV replies.
  const reportExport = { exporter: createAccessReportExport(), replies: createIdempotentReplies<ExportOutcome>() };
  // F-008's elevation routes (DEC-F013-03). Who is calling is decided by F-004's token checks, as on /api/*, with
  // F-009's membership check from the last directory read (FR-010): the same decision as every other route.
  // F-029 (IFC-04): the client class step runs only for a 1.5.0 profile, the one that lists the hub's own clients.
  // Where it does not run, no client is refused by it. `refusal` is undefined when the client may use the route.
  // The approved list is read from the profile once, here at start, and never from a request (FR-010).
  const approvedAssistantClientIds = approvedAssistantsOf(profile).map((assistant) => assistant.clientId);
  function clientClassStep(azp: string | undefined, onInterface: boolean): { clientClass: ClientClass; refusal?: ClientClassRefusal } | undefined {
    const hubClientIds = profile.identity.hubClientIds;
    if (hubClientIds === undefined) return undefined;
    const clientClass = clientClassOf(azp, {
      webClientId: profile.identity.webClientId,
      hubClientIds,
      powerAppClientIds: options.powerAppClientIds ?? [],
      approvedAssistantClientIds,
    });
    return { clientClass, refusal: clientClassRefusal(clientClass, onInterface) };
  }
  // The elevation authenticator is given only the token, so the request's id travels beside it for the refusal entry.
  const elevationRequestId = new AsyncLocalStorage<string>();
  const elevationAuthenticator: CallerAuthenticator = {
    async authenticate(bearerToken) {
      if (bearerToken === undefined) return undefined;
      const { outcome } = await decideAuthOutcomeWithCaller(`Bearer ${bearerToken}`, verifier, profile, options.membership);
      if (outcome.kind !== "allowed") return undefined;
      // F-029: an assistant client, or a token that names no client, gets no caller, so the route answers as for an unknown one.
      // F-039 (ADR-F039-03): so does a Power App. These routes are not app actions, so only the web app's token may use them.
      const isWebApp = options.powerAppClientIds === undefined
        || callerApplicationOf(outcome.claims.azp, { webClientId: profile.identity.webClientId, powerAppClientIds: options.powerAppClientIds }) === "web-app";
      const refusalReason = clientClassStep(outcome.claims.azp, false)?.refusal?.reason ?? (isWebApp ? undefined : "caller_not_allowed_on_route");
      if (refusalReason) {
        authLog.write({ eventType: "request.refused", outcome: "refused", reason: refusalReason, requestId: elevationRequestId.getStore() ?? "unknown", mode: profile.mode });
        return undefined;
      }
      return { directoryId: outcome.claims.oid, roles: outcome.roles };
    },
  };
  const elevationRoutes = options.elevation ? createElevationRoutes({ ...options.elevation, authenticator: elevationAuthenticator }) : undefined;
  // F-013's read doors: the cursor key is made here in simulated mode, so a restart makes old cursors invalid (R-09).
  // A hosted backend is given its shared key (OI-F013-04, F-011); without one every read door answers 503.
  // F-050: the backend-only words for who can see a record; the profile's setting is never copied to the browser.
  const whoCanSee = whoCanSeeResolverOf(profile);
  const cursorKey = options.cursorKey ?? (profile.mode === "simulated" ? createCursorKey() : undefined);
  const accessDiagnostics = createAccessDiagnostics();
  // F-041's webhook entry point. Every refusal must reach the security tools, so it does not start without an outbox.
  if (options.saas && !options.securityEvents) throw new Error("The SaaS webhook entry point needs the security event outbox.");
  const saasWebhook = options.saas
    ? createWebhookEntryPoint(options.saas.webhook, {
      authLog, mode: profile.mode, securityEvents: options.securityEvents!, clock: options.membership.clock,
    })
    : undefined;

  /** Ends the request with a problem reply and writes the one log line for it. */
  function refuse(response: ServerResponse, kind: ProblemKind, reason: LogReason, requestId: string, retryAfterSeconds?: number, field?: string): void {
    authLog.write({ eventType: "request.refused", outcome: "refused", reason, requestId, mode: profile.mode });
    sendProblem(response, kind, requestId, retryAfterSeconds, field);
  }

  async function handleApi(request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> {
    const requestStartedAt = Date.now();
    const { requestId, invalid } = resolveRequestId(request.headers["x-request-id"]);
    response.setHeader("x-content-type-options", "nosniff");
    if (invalid) return refuse(response, "bad_request", "bad_request", requestId);

    // F-019 (DEC-F019-13): the ask route's refusals before a question exists are written once to F-006's log.
    // F-029 (FR-015, data-model section 1): the interface's question route has the same two refusals before a question exists
    // (no verified token, over the per-address limit), each written once and naming no one, as the Ask pane's are.
    const askRoute = apiRouteOf(request.method, url.pathname);
    const isAssistantAsk = askRoute === "assistant-ask" || askRoute === "assistant-interface-ask";
    const clientAddress = request.socket.remoteAddress ?? "unknown";
    if (!rateLimit.allow(clientAddress)) {
      if (isAssistantAsk && access) await logRefusalBeforeQuestion(access, requestId);
      return refuse(response, "throttled", "throttled", requestId, rateLimit.retryAfterSeconds());
    }

    const authorization = request.headers.authorization;
    const apiRoute = apiRouteOf(request.method, url.pathname);
    // F-009: the job-control relay routes exist only when the profile names the background service (T034). Their
    // path values, query and Idempotency-Key are checked here, before the token (contract order: input limits first).
    // F-029: a path under the interface's base is never a relay route, so any other method on it is the interface's 404 (IFC-07).
    const relayMatch = profile.jobControl && !url.pathname.startsWith(ASSISTANT_INTERFACE_BASE)
      ? matchRelayRoute(request.method, url, { idempotencyKey: headerOf(request, "idempotency-key"), elevationRef: headerOf(request, "x-elevation-ref") })
      : undefined;
    if (relayMatch?.kind === "bad_request") return refuse(response, "bad_request", "bad_request", requestId);
    const relayRoute = relayMatch?.route;
    // Only the log entries route, the list and record doors and the relay's list routes take a query string, each with
    // its own input limits; on any other path one is refused. Search keeps its keyword out of the address, so it takes
    // none (FE-17, BE-20).
    const isQueryAllowed = (apiRoute !== undefined && QUERY_ROUTES.includes(apiRoute)) || relayRoute !== undefined;
    if ((url.search !== "" && !isQueryAllowed) || (authorization !== undefined && authorization.length > MAX_AUTHORIZATION_CHARACTERS)) {
      return refuse(response, "bad_request", "bad_request", requestId);
    }
    // A test route exists only when the test harness mounted one (LS-08); the command's backend has none.
    const isTestRoute = options.testRoutes !== undefined && url.pathname.startsWith(TEST_PATH_PREFIX);
    if (apiRoute === undefined && relayRoute === undefined && !isTestRoute) {
      // F-026 (FR-008, data-model section 9): the view is read only, so any other method or path under its base is the
      // not_found problem, answered here with no store call.
      if (isUnderAccountabilityBase(url.pathname)) return sendProblem(response, "not_found", requestId);
      // F-029 (IFC-07): any other method or path under the interface's base is a fixed not_found problem that holds no input, with
      // one refusal entry that names nobody (it takes no token, so nothing is trusted). Nothing is read or sent.
      if (url.pathname.startsWith(ASSISTANT_INTERFACE_BASE)) {
        if (access) await logRefusalBeforeQuestion(access, requestId);
        return refuse(response, "not_found", "operation_not_offered", requestId);
      }
      return sendNotFound(response, requestId);
    }

    // F-029 (IFC-03, FR-012): the interface's mock-token guard follows the CON-18 mode, not the profile's. In any mode but simulated
    // the sign-in check judges an interface request as a sandbox or live one, so a token the identity mock made is refused.
    const isInterface = url.pathname.startsWith(ASSISTANT_INTERFACE_BASE);
    const interfaceMode = options.interfaceSettings?.mode ?? "simulated";
    const decisionProfile = isInterface && interfaceMode !== "simulated" ? { ...profile, mode: interfaceMode } : profile;
    const { outcome, verifiedObjectId } = await decideAuthOutcomeWithCaller(authorization, verifier, decisionProfile, options.membership);
    if (outcome.kind === "unavailable") return refuse(response, "identity_unavailable", "identity_unavailable", requestId);
    if (outcome.kind === "refused") {
      // Logging never depends on the caller's rights: a verified user with no hub group is logged like any refusal.
      // A refusal before verification names nobody: nothing an unverified token says is trusted.
      // F-009: a membership refusal is written once, with its data-model §3 reason, by `refuse` below, and nowhere
      // else (T031: "nothing else"). F-006's access log keeps every other refusal of a verified token, as before.
      if (access && verifiedObjectId !== undefined && !MEMBERSHIP_REASONS.includes(outcome.reason)) {
        await logRefusal(access, { objectId: verifiedObjectId, requestId, action: "read", receipt: "role" });
      } else if (access && isAssistantAsk && verifiedObjectId === undefined) {
        await logRefusalBeforeQuestion(access, requestId);
      }
      return refuse(response, problemOfRefusal(outcome), outcome.reason, requestId);
    }
    // F-029 (IFC-04, CR-F029-03): which kind of client the token was issued to. It runs before F-039's step, for every route
    // in this function (so a route added later is covered), and only for a 1.5.0 profile. An assistant client is not the web
    // app or a Power App, so on the interface the approved-list check below stands in for F-039's step.
    const classStep = clientClassStep(outcome.claims.azp, isInterface);
    if (classStep?.refusal) {
      if (access) await logRefusal(access, { objectId: outcome.claims.oid, requestId, action: "read", receipt: "role" });
      return refuse(response, classStep.refusal.problem, classStep.refusal.reason, requestId);
    }
    // F-029 (IFC-06, FR-010): only an approved assistant goes on, on both interface routes. It is checked here, before the body is
    // read, so the refusal does not depend on what the caller sent. A profile older than 1.5.0 has no approved list, so all are refused.
    if (isInterface && classStep?.clientClass !== "approved-assistant") {
      if (access) await logRefusal(access, { objectId: outcome.claims.oid, requestId, action: "read", receipt: "role" });
      return refuse(response, "not_allowed", "assistant_not_approved", requestId);
    }
    // F-039 (CR-F039-03): which client application the token was issued to decides which routes it may use. One check,
    // for every route but the interface (settled above), so a route added later is covered without being named here.
    if (options.powerAppClientIds !== undefined && !isInterface) {
      const wanted = apiRoute === "f039-read" && f039RouteOf(request.method, url.pathname)?.operation === "callAppAction" ? "power-app" : "web-app";
      const caller = callerApplicationOf(outcome.claims.azp, { webClientId: profile.identity.webClientId, powerAppClientIds: options.powerAppClientIds });
      if (caller !== wanted) {
        if (access) await logRefusal(access, { objectId: outcome.claims.oid, requestId, action: "read", receipt: "role" });
        return refuse(response, "not_allowed", "caller_not_allowed_on_route", requestId);
      }
    }
    if (relayRoute !== undefined) return serveRelay(request, response, relayRoute, outcome, requestId);
    if (apiRoute === undefined) {
      // Only a test route gets here. It reads its own body; every step above has already run for it.
      authLog.write({ eventType: "sign_in.succeeded", outcome: "succeeded", requestId, objectId: outcome.claims.oid, mode: profile.mode });
      const handled = await options.testRoutes?.(request, response, { claims: outcome.claims, roles: outcome.roles, requestId, url, access });
      if (!handled) sendNotFound(response, requestId);
      return;
    }
    // A route that takes no body refuses one: it could carry a role or a user, so it is refused, never read. A route
    // that takes one reads at most 4,000 characters of JSON.
    let body: unknown;
    const isUpload = apiRoute === "document-write" && documentRouteOf(request.method, url.pathname)?.operation === "uploadDocument";
    if (BODY_ROUTES.includes(apiRoute)) {
      const limit = apiRoute === "interaction-write" ? MAX_INTERACTION_BODY_CHARACTERS
        : apiRoute === "briefing-write" ? briefingBodyLimitOf(briefingRouteOf(request.method, url.pathname)!.operation)!
        : apiRoute === "data-quality-write" ? MAX_DATA_QUALITY_BODY_CHARACTERS
        : apiRoute === "risk-write" ? MAX_RISK_BODY_CHARACTERS
          : apiRoute === "commitment-write" ? MAX_COMMITMENT_BODY_CHARACTERS
          : apiRoute === "issue-write" ? bodyLimitOf(issueRouteOf(request.method ?? "", url.pathname)!.operation)
          : apiRoute === "position-write" ? bodyLimitOf(positionRouteOf(request.method ?? "", url.pathname)!.operation)
          : isUpload ? MAX_UPLOAD_BODY_CHARACTERS
          : apiRoute === "relationship-write" ? MAX_RELATIONSHIP_BODY_CHARACTERS
          : apiRoute === "personal-view-write" ? MAX_PERSONAL_VIEW_BODY_CHARACTERS
          : apiRoute === "area-write" ? areaRouteOf(request.method, url.pathname)?.bodyLimit ?? MAX_SETTINGS_BODY_CHARACTERS
          : registerRouteOf(request.method, url.pathname)?.operation === "reorderReferenceValues" ? MAX_REORDER_BODY_CHARACTERS
          : captureRouteOf(request.method, url.pathname)?.bodyLimit ?? MAX_SETTINGS_BODY_CHARACTERS;
      const read = await readJsonBody(request, limit);
      // F-019: an unreadable question is still a question that passed sign-in, so the ask route answers it (400
      // naming `question`) and writes its one AI query entry (FR-007).
      if (!read.ok && apiRoute === "assistant-interface-ask") {
        // F-029 (IFC-08): a body that is not JSON, or too long to be a question, is a refused request: one refusal entry, no AI query entry.
        if (access) await logRefusal(access, { objectId: outcome.claims.oid, requestId, action: "read", receipt: "role" });
        return refuse(response, "bad_request", "bad_request", requestId, undefined, "body");
      }
      if (!read.ok && apiRoute !== "assistant-ask") {
        // The commitment contract answers a body over its limit with 413 and a body that is not JSON with 400 (CR-F021-07).
        // An upload over its limit is 413 as well, and the rest of the body is not read (F-024 FR-004).
        // F-030's contract answers a body over its operation's limit with 413 too_large, before the seal is read.
        if (apiRoute === "briefing-write" && read.reason === "too_large") return refuse(response, "too_large", "bad_request", requestId);
        if ((apiRoute === "commitment-write" || isUpload) && read.reason === "too_large") return refuse(response, "payload_too_large", "bad_request", requestId);
        // F-022's contract declares a 413 for an issue body over its limit; nothing has been saved.
        // F-045's contract answers 400 `bad_request` for a body over its limit (x-srih-body-limit), so it is not listed here.
        if ((apiRoute === "issue-write" || apiRoute === "position-write") && read.reason === "too_large") return refuse(response, "payload_too_large", "body_too_large", requestId);
        // F-025's contract declares a 413 for a body over its limit; nothing has been read past the limit or saved.
        if (apiRoute === "relationship-write" && read.reason === "too_large") return refuse(response, "payload_too_large", "body_too_large", requestId);
        // F-033's contract declares a 413 for a body over its limit (CR-F033-05); nothing has been read past the limit.
        if (apiRoute === "area-write" && read.reason === "too_large" && areaRouteOf(request.method, url.pathname)?.answersTooLarge) return refuse(response, "payload_too_large", "body_too_large", requestId);
        // F-035's contract declares a 413 for a sendMention body over the limit; nothing has been saved.
        if ((apiRoute === "activity-write" || apiRoute === "notification-write") && read.reason === "too_large") return refuse(response, "payload_too_large", "body_too_large", requestId);
        // F-031's contract declares a 413 for a body over the limit as well; nothing has been read past it or saved.
        if (apiRoute === "data-quality-write" && read.reason === "too_large") return refuse(response, "payload_too_large", "body_too_large", requestId);
        return refuse(response, "bad_request", "bad_request", requestId, undefined, BODY_NAMING_ROUTES.includes(apiRoute) ? "body" : undefined);
      }
      body = read.ok ? read.value : undefined;
    } else if (apiRoute !== "me" && hasBody(request)) {
      return refuse(response, "bad_request", "bad_request", requestId);
    }

    authLog.write({ eventType: "sign_in.succeeded", outcome: "succeeded", requestId, objectId: outcome.claims.oid, mode: profile.mode });
    if (apiRoute === "me") {
      sendSignedInUser(response, buildSignedInUser(outcome.claims, outcome.roles, profile), requestId);
      // D-10: after the reply, so the mark can neither change it nor delay it. It is not waited for and never throws.
      if (options.usageMarker && holdsBusinessRole(outcome.roles)) void options.usageMarker.markOpened(outcome.claims.oid);
      return;
    }
    if (!access) return sendProblem(response, "unavailable", requestId);

    if (apiRoute === "saas-send" || apiRoute === "saas-changes" || apiRoute === "saas-health") {
      if (!options.saas) return sendProblem(response, "unavailable", requestId);
      const check = { access, settingsReader };
      const caller = { claims: outcome.claims, requestId };
      if (apiRoute === "saas-health") {
        const health = await readSaasHealth(check, options.saas, caller);
        if (health.kind === "reply") return sendJson(response, health.body, requestId);
        return sendProblem(response, health.problem, requestId);
      }
      if (apiRoute === "saas-changes") {
        const read = await readSaasChanges(check, options.saas, caller, url.searchParams);
        if (read.kind === "reply") return sendJson(response, read.body, requestId);
        return sendProblem(response, read.problem, requestId, read.retryAfterSeconds, read.field);
      }
      const call = { ...caller, idempotencyKey: headerOf(request, "idempotency-key"), body };
      const sent = await requestSaasSend(check, options.saas, sendReplies, call);
      if (sent.kind === "accepted") return sendJson(response, sent.body, requestId, 202);
      // A send that sent nothing also has its reason in the log (FR-010).
      if (sent.logReason) return refuse(response, sent.problem, sent.logReason, requestId);
      return sendProblem(response, sent.problem, requestId, undefined, sent.field);
    }

    if (apiRoute === "notification-read" || apiRoute === "notification-query" || apiRoute === "notification-write") {
      const services: NotificationDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: notificationReplies, now: () => options.membership.clock.now(),
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = notificationRouteOf(request.method, url.pathname)!;
      const served = await serveNotificationDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      // "Mark one read" is the contract's one 204: no body.
      if (served.kind === "ok" && route.operation === "markNotificationRead") {
        response.statusCode = 204;
        response.setHeader("x-request-id", requestId);
        return void response.end();
      }
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field, detail } = served.problem;
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { detail });
    }

    if (apiRoute === "capture-read" || apiRoute === "capture-query" || apiRoute === "capture-write") {
      const services: CaptureDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: captureReplies,
        securityEvents: options.securityEvents, now: () => options.membership.clock.now(), calendarMatchingSwitchedOn,
        ai: options.assistant === undefined ? undefined : { assistant: options.assistant },
        // F-020: F-021's owner rule judges the owner of a draft commitment by the groups F-009 last saw.
        groupsOfNamedUser: (hubUserId) => groupsOfNamedUser(options.membership.record(), hubUserId),
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = captureRouteOf(request.method, url.pathname)!;
      const served = await serveCaptureDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field, detail } = served.problem;
      // A stale If-Match is 412. Capture's own 409 reasons name themselves in `field`, so they stay 409.
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: field === undefined ? 412 : undefined, detail });
    }

    // F-016's interaction doors: the two form writes (a body of up to 32,000 characters), the page, and the refused delete.
    if (apiRoute === "interaction-write" || apiRoute === "interaction-read" || apiRoute === "interaction-confirm" || apiRoute === "interaction-removal" || apiRoute === "interaction-restore") {
      const services: RegisterDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: interactionReplies,
      };
      const id = (INTERACTION_CONFIRM_PATH.exec(url.pathname) ?? INTERACTION_REMOVAL_PATH.exec(url.pathname) ?? INTERACTION_RESTORE_PATH.exec(url.pathname) ?? INTERACTION_ONE_PATH.exec(url.pathname))?.[1];
      const operation = apiRoute === "interaction-confirm" ? "confirmInteraction"
        : apiRoute === "interaction-removal" ? "removeInteraction"
          : apiRoute === "interaction-restore" ? "restoreInteraction"
            : request.method === "POST" ? "createInteraction" : request.method === "PATCH" ? "updateInteraction" : "refuseHardDelete";
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const door = { claims: outcome.claims, requestId, body };
      let served: RegisterDoorOutcome;
      if (request.method === "GET") served = await getInteractionDoor(services, { ...door, id: id ?? "" });
      else if (operation === "createInteraction") served = await createInteractionDoor(services, { ...door, operation, headers });
      else if (operation === "confirmInteraction") served = await confirmInteractionDoor(services, { ...door, operation, id, headers });
      else if (operation === "updateInteraction") served = await updateInteractionDoor(services, { ...door, operation, id, headers });
      else if (operation === "removeInteraction") served = await removeInteractionDoor(services, { ...door, operation, id, headers });
      else if (operation === "restoreInteraction") served = await restoreInteractionDoor(services, { ...door, operation, id, headers });
      else served = await refuseHardDeleteDoor(services, { ...door, operation: "refuseHardDelete", id, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field, detail } = served.problem;
      // The interaction contract answers a stale If-Match with 412, as the register's does.
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: 412, detail });
    }

    // F-016's restore list (T035): the interactions of one removal kind, for the holders of that kind's right.
    if (apiRoute === "interaction-removed") {
      const services: RegisterDoorServices = { access, cursorKey, settingsReader, diagnostics: accessDiagnostics };
      const served = await listRemovedInteractionsDoor(services, { claims: outcome.claims, requestId, body: undefined, query: url.searchParams });
      if (served.kind === "ok") return sendJson(response, served.body, requestId);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      return sendProblem(response, kind, requestId, retryAfterSeconds, field);
    }

    // F-016's two source reads and its type list. None takes a body or a query.
    if (apiRoute === "interaction-source" || apiRoute === "interaction-types") {
      const services: RegisterDoorServices = { access, cursorKey, settingsReader, diagnostics: accessDiagnostics };
      const door = { claims: outcome.claims, requestId, body: undefined };
      let served: RegisterDoorOutcome;
      if (apiRoute === "interaction-types") served = await listInteractionTypesDoor(services, door);
      else if (url.pathname === SOURCE_DOCUMENTS_PATH) served = await listSourceDocumentsDoor(services, door);
      else served = await getInteractionSourceDoor(services, { ...door, id: INTERACTION_SOURCE_PATH.exec(url.pathname)?.[1] ?? "" });
      if (served.kind === "ok") return sendJson(response, served.body, requestId);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      return sendProblem(response, kind, requestId, retryAfterSeconds, field);
    }

    if (apiRoute === "timeline-query") {
      const services: RegisterDoorServices = { access, cursorKey, settingsReader, diagnostics: accessDiagnostics };
      const timelineDoor = url.pathname === TIMELINE_CHOICES_PATH ? getTimelineFilterChoicesDoor : getTimelineDoor;
      const served = await timelineDoor(services, { claims: outcome.claims, requestId, body });
      if (served.kind === "ok") return sendJson(response, served.body, requestId);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      return sendProblem(response, kind, requestId, retryAfterSeconds, field);
    }

    if (apiRoute === "assistant-ask") {
      // Without CON-11 or the outbox no question can be asked and logged: 503, nothing sent (fail closed).
      if (!options.assistant || !options.securityEvents) return sendProblem(response, "unavailable", requestId);
      const asked = await askAssistant(
        { assistant: options.assistant, access, settingsReader, diagnostics: accessDiagnostics, securityEvents: options.securityEvents },
        { claims: outcome.claims, requestId, body },
      );
      if (asked.kind === "answer") return sendJson(response, asked.body, requestId);
      return sendProblem(response, asked.problem, requestId, asked.retryAfterSeconds, asked.field);
    }
    if (apiRoute === "assistant-interface-operations") return sendJson(response, listOperations(), requestId);
    if (apiRoute === "assistant-interface-ask") {
      // Without CON-11 or the outbox no question can be asked and logged: 503, nothing sent (fail closed).
      if (!options.assistant || !options.securityEvents) return sendProblem(response, "unavailable", requestId);
      const asked = await askOnBehalfOfUser(
        { assistant: options.assistant, access, settingsReader, diagnostics: accessDiagnostics, securityEvents: options.securityEvents, approvedAssistantClientIds },
        { claims: outcome.claims, requestId, body },
      );
      if (asked.kind === "reply") return sendJson(response, asked.body, requestId);
      if (asked.kind === "refused") {
        // A refused request: the one refusal entry, as every other refusal after sign-in, and no AI query entry.
        await logRefusal(access, { objectId: outcome.claims.oid, requestId, action: "read", receipt: "role" });
        return refuse(response, asked.problem, asked.reason, requestId, undefined, asked.field);
      }
      return sendProblem(response, asked.problem, requestId, asked.retryAfterSeconds, asked.field);
    }
    if (apiRoute === "suggested-questions") {
      const routed = await readSuggestedQuestionsRoute({ access }, { claims: outcome.claims, requestId });
      if (routed.kind === "problem") return sendProblem(response, routed.problem, requestId, undefined, routed.field);
      return sendJson(response, routed.body, requestId);
    }
    if (apiRoute.startsWith("ai-")) {
      const routed = await serveAiControl(apiRoute, { access, settingsReader, inSimulation: isSimulationProfile(profile) }, { claims: outcome.claims, requestId }, url.pathname, body);
      if (routed.kind === "problem") return sendProblem(response, routed.problem, requestId, undefined, routed.field);
      return sendJson(response, routed.body, requestId);
    }
    if (apiRoute === "record-list" || apiRoute === "record-one" || apiRoute === "record-search") {
      const call: RecordDoorCall = { claims: outcome.claims, requestId, table: "", query: url.searchParams, body };
      const services: RecordDoorServices = { access, cursorKey, settingsReader, diagnostics: accessDiagnostics, whoCanSee };
      let served: RecordDoorOutcome;
      if (apiRoute === "record-search") served = await searchRecordsDoor(services, { ...call, table: RECORD_SEARCH_PATH.exec(url.pathname)?.[1] ?? "" });
      else if (apiRoute === "record-list") served = await listRecordsDoor(services, { ...call, table: RECORD_LIST_PATH.exec(url.pathname)?.[1] ?? "" });
      else {
        const [, table = "", id = ""] = RECORD_ONE_PATH.exec(url.pathname) ?? [];
        served = await getRecordDoor(services, { ...call, table, id });
      }
      if (served.kind === "ok") return sendJson(response, served.body, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      return sendProblem(response, kind, requestId, retryAfterSeconds, field);
    }
    // F-039's doors: the four Dynamics 365 reads (T036). The Power App action answers 501 until T048 builds it.
    if (apiRoute === "f039-read") {
      const route = f039RouteOf(request.method, url.pathname)!;
      if (route.operation === "callAppAction") {
        // CON-20: without the door or the access services nothing is read, so the answer is 503 (fail closed).
        if (options.appActions === undefined || access === undefined) return refuse(response, "unavailable", "connector_disabled", requestId);
        const registerServices: RegisterDoorServices = {
          access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: registerReplies, whoCanSee,
          groupsOfNamedUser: (hubUserId) => groupsOfNamedUser(options.membership.record(), hubUserId),
        };
        const served = await serveAppAction(options.appActions, registerServices, {
          claims: outcome.claims, requestId, actionId: url.pathname.slice(APP_ACTIONS_BASE.length), query: url.searchParams,
        });
        if (served.kind === "reply") return sendJson(response, served.body, requestId);
        if (served.kind === "refused") return refuse(response, served.problem, served.reason, requestId, undefined, served.field);
        // The web app's own refusal, with its own body. A role refusal also gets this hub's one log line.
        const { kind, retryAfterSeconds, field } = served.problem;
        if (kind === "not_allowed") authLog.write({ eventType: "request.refused", outcome: "refused", reason: "role_refused", requestId, mode: profile.mode });
        return sendProblem(response, kind, requestId, retryAfterSeconds, field);
      }
      const served = await serveDynamicsDoor(options.dynamics, {
        claims: outcome.claims, requestId, operation: route.operation, path: url.pathname, query: url.searchParams,
      });
      if (served.kind === "reply") return sendJson(response, served.body, requestId);
      return refuse(response, served.problem, served.reason, requestId, served.retryAfterSeconds, served.field);
    }
    // F-015's role lens doors. A door its task has not built yet answers 501.
    if (apiRoute === "role-lens-read") {
      const services: RegisterDoorServices = { access, cursorKey, settingsReader, diagnostics: accessDiagnostics };
      const route = roleLensRouteOf(request.method, url.pathname)!;
      const served = await serveRoleLensDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams });
      if (served.kind === "ok") return sendJson(response, served.body, requestId);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      return sendProblem(response, kind, requestId, retryAfterSeconds, field);
    }
    if (apiRoute === "register-read" || apiRoute === "register-write") {
      const route = registerRouteOf(request.method, url.pathname)!;
      const services: RegisterDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: registerReplies, whoCanSee,
        groupsOfNamedUser: (hubUserId) => groupsOfNamedUser(options.membership.record(), hubUserId),
        // F-032: an owner change tells the old and the new owner only if they are hub users F-009's last read saw (as the position doors do).
        knownHubUsers: () => [...options.membership.record().entries.keys()],
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const served = await serveRegisterDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      // A door the contract declares that its task has not built yet (F-014 T019 to T035).
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      // The register contract answers a stale If-Match with 412 (F-006's own routes keep 409).
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: 412 });
    }
    if (apiRoute === "risk-read" || apiRoute === "risk-write") {
      const services: RiskDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: riskReplies,
        groupsOfNamedUser: (hubUserId) => groupsOfNamedUser(options.membership.record(), hubUserId),
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = riskRouteOf(request.method, url.pathname)!;
      const served = await serveRiskDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      // A stale If-Match is 412 on the risk doors, as on the register's.
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: 412 });
    }
    if (apiRoute === "commitment-read" || apiRoute === "commitment-write") {
      const services: CommitmentDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: commitmentReplies,
        groupsOfNamedUser: (hubUserId) => groupsOfNamedUser(options.membership.record(), hubUserId),
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = commitmentRouteOf(request.method, url.pathname)!;
      const served = await serveCommitmentDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      // A stale If-Match is 412 on the commitment doors, as on the register's and the risk register's.
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: 412 });
    }
    if (apiRoute === "issue-read" || apiRoute === "issue-write") {
      const services: IssueDoorServices = { access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: issueReplies };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = issueRouteOf(request.method ?? "", url.pathname)!;
      const served = await serveIssueDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field, reason, discardPossible } = served.problem;
      // A stale If-Match is 412 on the issue doors, as on the register's; a refusal names its reason (data-model section 6).
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: 412, reason, discardPossible });
    }
    if (apiRoute === "position-read" || apiRoute === "position-write" || apiRoute === "position-action") {
      const services: IssueDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: issueReplies, now: () => options.membership.clock.now(),
        // The approver and the new owner of a position are named hub users: their access is worked out from F-009's membership record.
        groupsOfNamedUser: (hubUserId) => groupsOfNamedUser(options.membership.record(), hubUserId),
        knownHubUsers: () => [...options.membership.record().entries.keys()],
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = positionRouteOf(request.method ?? "", url.pathname)!;
      const served = await servePositionDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field, reason, discardPossible } = served.problem;
      // A stale If-Match is 412 on the position doors, as on the issue doors; a refusal names its reason (data-model section 6).
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: 412, reason, discardPossible });
    }
    if (apiRoute === "briefing-read" || apiRoute === "briefing-query" || apiRoute === "briefing-write") {
      const services: BriefingDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: registerReplies, connectorMode: profile.mode, calendarMatchingSwitchedOn,
        securityEvents: options.securityEvents, ai: options.assistant === undefined ? undefined : { assistant: options.assistant },
        groupsOfNamedUser: (hubUserId) => groupsOfNamedUser(options.membership.record(), hubUserId),
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = briefingRouteOf(request.method, url.pathname)!;
      const served = await serveBriefingDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "file") {
        // An export goes only to the caller: its safe headers say so (no-store) and nothing else is added.
        response.statusCode = 200;
        for (const [name, value] of Object.entries(served.headers)) response.setHeader(name, value);
        response.setHeader("x-request-id", requestId);
        response.end(served.bytes);
        return;
      }
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      return sendProblem(response, kind, requestId, retryAfterSeconds, field);
    }
    if (apiRoute === "policy-watch-read" || apiRoute === "policy-watch-write" || apiRoute === "policy-watch-action") {
      // F-045: the doors are served as the signed-in user; each story adds its doors to the table in policy-watch/routes.ts.
      const services: PolicyWatchDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: issueReplies, now: () => options.membership.clock.now(),
        groupsOfNamedUser: (hubUserId) => groupsOfNamedUser(options.membership.record(), hubUserId), receiptPortal: options.receiptPortal,
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = policyWatchRouteOf(request.method ?? "", url.pathname)!;
      const served = await servePolicyWatchDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field, reason, decidedByRole, decidedOutcome, receiptConsultationTitle } = served.problem;
      // A stale If-Match is 412 on the watch doors, as on the register's; a refusal names its reason (data-model section 8).
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: 412, reason, decidedByRole, decidedOutcome, receiptConsultationTitle });
    }
    if (apiRoute === "document-read" || apiRoute === "document-write") {
      const services: DocumentDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: documentReplies,
        groupsOfNamedUser: (hubUserId) => groupsOfNamedUser(options.membership.record(), hubUserId),
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = documentRouteOf(request.method, url.pathname)!;
      const served = await serveDocumentDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "file") {
        // A file is sent as it is, with the content door's safe headers; nothing else is added to it.
        response.statusCode = 200;
        for (const [name, value] of Object.entries(served.headers)) response.setHeader(name, value);
        response.setHeader("x-request-id", requestId);
        response.end(served.bytes);
        return;
      }
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field, detail } = served.problem;
      // A stale If-Match is 412 on the document doors, as on the register's; a refusal carries its message words (M-03 to M-27).
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: 412, detail });
    }
    if (apiRoute === "accountability-read") {
      // The view only reads, so its doors get no kept replies for writes.
      const services: AccountabilityDoorServices = { access, cursorKey, settingsReader, diagnostics: accessDiagnostics };
      const route = accountabilityRouteOf(request.method, url.pathname)!;
      const served = await serveAccountabilityDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      return sendProblem(response, kind, requestId, retryAfterSeconds, field);
    }
    if (apiRoute === "admin-read" || apiRoute === "admin-query" || apiRoute === "admin-write") {
      const services: AdminDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: adminReplies, now: () => options.membership.clock.now(),
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = adminRouteOf(request.method, url.pathname)!;
      const served = await serveAdminDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      // The admin contract answers a stale If-Match with 412 (DEC-F034-17); a reused Idempotency-Key names itself and stays 409.
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: field === undefined ? 412 : undefined });
    }
    if (apiRoute === "relationship-read" || apiRoute === "relationship-write") {
      const services: RelationshipDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: relationshipReplies, now: options.relationshipClock,
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = relationshipRouteOf(request.method, url.pathname)!;
      const served = await serveRelationshipDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      // A stale settings If-Match is 412; a reused Idempotency-Key names itself in `field` and stays 409 (contract KeyReused).
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: field === undefined ? 412 : undefined });
    }
    if (apiRoute === "reference-read" || apiRoute === "reference-query") {
      const served = await serveReferenceData(
        { access, settingsReader, diagnostics: accessDiagnostics, referenceData: options.referenceData, securityEvents: options.securityEvents },
        { route: referenceDataRouteOf(request.method ?? "", url.pathname)!, query: url.searchParams, claims: outcome.claims, requestId, body, startedAt: requestStartedAt },
      );
      if (served.kind === "ok") return sendJson(response, served.body, requestId);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      return sendProblem(response, kind, requestId, retryAfterSeconds, field);
    }
    if (apiRoute === "dashboards") {
      // A hosted backend with no shared cursor key serves no paged read (F-013 R-09).
      if (!options.reports || !cursorKey) return sendProblem(response, "unavailable", requestId);
      const served = await serveDashboards(
        { access, settingsReader, diagnostics: accessDiagnostics, reports: options.reports, cursorKey },
        { route: dashboardRouteOf(request.method ?? "", url.pathname)!, query: url.searchParams, claims: outcome.claims, requestId, now: options.membership.clock.now() },
      );
      if (served.kind === "ok") return sendJson(response, served.body, requestId);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field, detail } = served.problem;
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { detail });
    }
    if (apiRoute === "dashboard-export") {
      if (!options.reports) return sendProblem(response, "unavailable", requestId);
      const exported = await serveExport(
        { access, settingsReader, diagnostics: accessDiagnostics, reports: options.reports },
        exportReplies,
        {
          route: exportRouteOf(request.method ?? "", url.pathname)!, claims: outcome.claims, requestId,
          idempotencyKey: headerOf(request, "idempotency-key"), body, now: options.membership.clock.now(),
        },
      );
      return sendExport(response, exported, requestId);
    }
    if (apiRoute === "personal-view-read" || apiRoute === "personal-view-write" || apiRoute === "personal-view-delete") {
      const services: RegisterDoorServices = { access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: viewReplies };
      const route = personalViewRouteOf(request.method ?? "", url.pathname)!;
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const served = await servePersonalViews(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      if (served.kind === "problem") {
        const { kind, retryAfterSeconds, field } = served.problem;
        // A taken name names its field and is 409; a stale If-Match names none and is 412.
        return sendProblem(response, kind, requestId, retryAfterSeconds, field, { conflictStatus: field === undefined ? 412 : undefined });
      }
      if (apiRoute === "personal-view-delete") return sendNoContent(response, requestId);
      if (route.operation === "getPersonalView") response.setHeader("etag", (served.body as { view: { version: string } }).view.version);
      return sendJson(response, served.body, requestId, served.status ?? 200);
    }
    if (apiRoute === "area-read" || apiRoute === "area-query" || apiRoute === "area-write") {
      const services: AreaDoorServices = { access, cursorKey, settingsReader, diagnostics: accessDiagnostics, switches: areaSwitches, replies: areaReplies, securityEvents: options.securityEvents };
      const route = areaRouteOf(request.method, url.pathname)!;
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      // Only the migration doors are built so far (T041 on): a switched-on door not built yet answers 501, a switched-off one 403 and is logged.
      const served = await serveAreaDoor(services, { claims: outcome.claims, requestId, route, method: request.method ?? "GET", query: url.searchParams, body, headers }, { ...MIGRATION_DOORS, ...ONENOTE_DOORS, ...KNOWLEDGE_DOORS, ...EXPORT_DOORS });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field, detail } = served.problem;
      // A stale If-Match is 412 (contract Conflict). A conflict that names a reason (`detail`) is a 409 of the contract's StateConflict.
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { detail, conflictStatus: detail === undefined && field === undefined ? 412 : undefined });
    }
    if (apiRoute === "activity-read" || apiRoute === "activity-write") {
      const services: ActivityDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: activityReplies, whoCanSee, now: options.relationshipClock,
        groupsOfNamedUser: (hubUserId) => groupsOfNamedUser(options.membership.record(), hubUserId),
        isKnownHubUser: (hubUserId) => options.membership.record().entries.has(hubUserId),
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = activityRouteOf(request.method, url.pathname)!;
      const served = await serveActivityDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field } = served.problem;
      // A reused Idempotency-Key names itself in `field` and stays 409 (contract KeyReused).
      return sendProblem(response, kind, requestId, retryAfterSeconds, field);
    }
    if (apiRoute === "data-quality-query" || apiRoute === "data-quality-read" || apiRoute === "data-quality-write") {
      const services: DataQualityDoorServices = {
        access, cursorKey, settingsReader, diagnostics: accessDiagnostics, replies: dataQualityReplies, whoCanSee, now: options.relationshipClock,
        groupsOfNamedUser: (hubUserId) => groupsOfNamedUser(options.membership.record(), hubUserId),
        isKnownHubUser: (hubUserId) => options.membership.record().entries.has(hubUserId),
      };
      const headers = { idempotencyKey: headerOf(request, "idempotency-key"), ifMatch: headerOf(request, "if-match") };
      const route = dataQualityRouteOf(request.method, url.pathname)!;
      const served = await serveDataQualityDoor(services, { claims: outcome.claims, requestId, route, query: url.searchParams, body, headers });
      if (served.kind === "ok") return sendJson(response, served.body, requestId, served.status ?? 200);
      if (served.kind === "not_built") return sendNotImplemented(response, requestId);
      const { kind, retryAfterSeconds, field, detail } = served.problem;
      // A stale If-Match is 412 (contract Conflict); a fixed sentence (an archived record, a setting that cannot be read) replaces the usual detail.
      return sendProblem(response, kind, requestId, retryAfterSeconds, field, { detail, conflictStatus: kind === "conflict" ? 412 : undefined });
    }
    if (apiRoute === "my-access") {
      const decided = await decideMyAccess(access, settingsReader, outcome.claims, requestId);
      if (decided.kind === "allowed") return sendMyAccess(response, decided.body, requestId);
      return sendProblem(response, decided.kind, requestId);
    }
    if (apiRoute === "log-export") {
      return serveReportExport(response, access, reportExport, {
        claims: outcome.claims, requestId, idempotencyKey: headerOf(request, "idempotency-key"), body,
      });
    }
    const repairGroupId = profile.identity.repairAdministratorGroupId;
    let routed: RouteOutcome;
    if (apiRoute === "log-entries") routed = await listAccessLogEntries(access, outcome.claims, requestId, url.searchParams);
    else if (apiRoute === "settings") routed = await getAccessSettings(access, outcome.claims, requestId, repairGroupId);
    else if (apiRoute === "impact") routed = await previewAccessSettingsImpact(access, outcome.claims, requestId, body);
    else {
      // The two changing routes take an Idempotency-Key (contract). A repeat is decided against the current settings
      // first, then its input is checked, and only then is its kept reply given (pr feedback 2 item 1, pr feedback 3
      // item 1; FR-008, FR-015): a refusal is logged and sent as usual, an allowed repeat with bad input gets the 400,
      // and only an allowed repeat with valid input gets the kept reply, with no second store call, entry or event.
      const idempotencyKey = headerOf(request, "idempotency-key");
      if (!idempotentReplies.isValidKey(idempotencyKey)) return sendProblem(response, "bad_request", requestId, undefined, "Idempotency-Key");
      const replayKey = `${request.method} ${url.pathname}`;
      const [, table = "", id = ""] = SCOPE_CHANGE_PATH.exec(url.pathname) ?? [];
      // The seven setting keys are letters and dots, so the path segment is compared as sent, never decoded.
      const settingKey = url.pathname.slice(SETTING_KEY_PREFIX.length);
      const ifMatch = headerOf(request, "if-match");
      const replayed = idempotentReplies.replayOf(outcome.claims.oid, replayKey, idempotencyKey);
      if (replayed) {
        // Until F-049 the scope change refuses every caller (CR-F006-04), so its decision is the route itself.
        const refusal = apiRoute === "scope-change"
          ? await changeRecordScopeAndSensitivity(access, outcome.claims, requestId, { table, id, idempotencyKey, body })
          : await refusalBeforeSettingsReplay(access, outcome.claims, requestId, repairGroupId, settingKey, ifMatch, body);
        routed = refusal ?? replayed;
      } else {
        routed = apiRoute === "scope-change"
          ? await changeRecordScopeAndSensitivity(access, outcome.claims, requestId, { table, id, idempotencyKey, body })
          : await changeAccessSetting(access, outcome.claims, requestId, repairGroupId, settingKey, ifMatch, body);
        if (isFinalOutcome(routed)) idempotentReplies.keep(outcome.claims.oid, replayKey, idempotencyKey, routed);
      }
    }
    if (routed.kind === "problem") return sendProblem(response, routed.problem, requestId, undefined, routed.field);
    // Settings and totals change with every saved change, so no browser or proxy keeps them.
    sendJson(response, routed.body, requestId);
  }

  /**
   * F-008's elevation routes at `/bff/v1/…` (DEC-F013-03), through the same first steps as /api/*: request
   * identifier, rate limit and input limits. The token checks are F-004's, run by the routes' authenticator.
   */
  async function handleElevation(request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> {
    const { requestId, invalid } = resolveRequestId(request.headers["x-request-id"]);
    response.setHeader("x-content-type-options", "nosniff");
    if (invalid) return refuse(response, "bad_request", "bad_request", requestId);
    const clientAddress = request.socket.remoteAddress ?? "unknown";
    if (!rateLimit.allow(clientAddress)) return refuse(response, "throttled", "throttled", requestId, rateLimit.retryAfterSeconds());
    const authorization = request.headers.authorization;
    if (authorization !== undefined && authorization.length > MAX_AUTHORIZATION_CHARACTERS) return refuse(response, "bad_request", "bad_request", requestId);
    if (!elevationRoutes) return sendProblem(response, "unavailable", requestId);
    // The routes match the contract's paths, which are written without the `/bff` base.
    request.url = `${url.pathname.slice(ELEVATION_BASE.length)}${url.search}`;
    const handled = await elevationRequestId.run(requestId, () => elevationRoutes(request, response));
    if (!handled) sendNotFound(response, requestId);
  }

  /**
   * F-009 (T034, data-model §11): a job-control request whose token and membership passed. The relay decides on the
   * confirmed groups and roles the decision left in `outcome`; a refusal is 403 and nothing is sent.
   */
  async function serveRelay(
    request: IncomingMessage, response: ServerResponse, relayRoute: RelayRoute,
    outcome: Extract<AuthOutcome, { kind: "allowed" }>, requestId: string,
  ): Promise<void> {
    const read = await readRelayBody(request, relayRoute);
    if (!read.ok) return refuse(response, "bad_request", "bad_request", requestId);
    authLog.write({ eventType: "sign_in.succeeded", outcome: "succeeded", requestId, objectId: outcome.claims.oid, mode: profile.mode });
    const settings = profile.jobControl!;
    const timeLimitMilliseconds = profile.identity.keyFetchTimeLimitSeconds * 1000;
    if (!options.jobControl) {
      // Routes without the services to relay: the contract's "does not answer" 503, nothing sent (fail closed).
      return sendRelayed(response, {
        status: 503, contentType: "application/problem+json",
        body: JSON.stringify({ type: "urn:srih:problem:dependency-unavailable", title: "The background service is not available.", status: 503, correlationId: requestId }),
      }, requestId);
    }
    const caller = { oid: outcome.claims.oid, confirmedGroups: outcome.claims.groups ?? [], roles: outcome.roles, requestId };
    const relayed = await relayJobControl(relayRoute, read.value, caller, { baseUrl: settings.baseUrl, timeLimitMilliseconds }, options.jobControl);
    if (relayed.kind === "refused") return sendProblem(response, "not_allowed", requestId);
    return sendRelayed(response, relayed.reply, requestId);
  }

  async function route(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://localhost");
    // Before /api and any user token: the SaaS product has neither, only its signature.
    if (request.method === "POST" && url.pathname === SAAS_WEBHOOK_PATH) {
      if (!saasWebhook) return sendProblem(response, "unavailable", resolveRequestId(undefined).requestId);
      return saasWebhook.handle(request, response);
    }
    if (url.pathname === "/api"|| url.pathname.startsWith("/api/")) return handleApi(request, response, url);
    if (url.pathname.startsWith(`${ELEVATION_BASE}/`)) return handleElevation(request, response, url);
    if (request.method === "GET" && url.pathname === "/health/live") return sendLiveness(response);
    if (request.method === "GET" && url.pathname === "/health/ready") return sendReadiness(response, verifier);
    response.statusCode = 404;
    response.end();
  }

  const server = createServer({ cert: options.tls.cert, key: options.tls.key, minVersion: "TLSv1.2" }, (request, response) => {
    route(request, response).catch(() => {
      // An unexpected failure must not leak detail and must not leave the caller with access.
      if (!response.headersSent) response.statusCode = 500;
      response.end();
    });
  });
  // Throttled calls still being counted are reported before the process goes away.
  if (saasWebhook) server.once("close", () => void saasWebhook.flush());
  return server;
}
