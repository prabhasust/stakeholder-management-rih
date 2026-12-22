// The notification doors: the six operations on five paths of contracts/notifications-bff.openapi.yaml (F-032 FR-014, FR-015,
// FR-047, T080). Each is decided as the signed-in caller, a repeat included (P7). The server asks `notificationRouteOf` which door a
// request is, and `serveNotificationDoor` runs it.
//
// The caller's identity comes only from the token. The one place a request may name a user is the list's optional `recipient`
// parameter, which exists only so that a request for another person's list is refused and written to the security log.
import { refusal } from "../../../../packages/access-model";
import { refuse } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import { countUnread } from "../notifications/count";
import { captureSummaryOf } from "../notifications/capture-summary";
import { checkedChoices, readChoices, saveChoices } from "../notifications/choices";
import { readNotificationPage } from "../notifications/list";
import { markAllRead, markOneRead } from "../notifications/mark-read";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { RegisterReader } from "../register/register-reads";
import { issueCursor, readCursor } from "./record-cursor";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";
import { keyOf, once, problem, problemOfWrite, readyReader, refused, unavailable } from "./register-write-doors";
import { createRegisterReader } from "../register/register-reads";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";

export type NotificationOperation =
  | "listMyNotifications" | "countMyUnreadNotifications" | "markNotificationRead" | "markAllNotificationsRead"
  | "getMyNotificationChoices" | "saveMyNotificationChoices";

export interface NotificationRoute {
  operation: NotificationOperation;
  /** The path's notification id, as sent; the door checks it. */
  id?: string;
  kind: "read" | "write";
  takesQuery?: boolean;
  takesBody?: boolean;
}

export interface NotificationDoorCall {
  claims: VerifiedClaims;
  requestId: string;
  route: NotificationRoute;
  query: URLSearchParams;
  body?: unknown;
  headers: { idempotencyKey?: string; ifMatch?: string };
}

export type NotificationDoorServices = RegisterDoorServices;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_PAGE_SIZE = 25;
const NOTIFICATION = "/api/v1/notifications";

interface RouteRow extends Omit<NotificationRoute, "id"> {
  method: "GET" | "PUT" | "POST";
  path: RegExp;
}

const row = (method: RouteRow["method"], path: string, operation: NotificationOperation, more: Partial<RouteRow> = {}): RouteRow =>
  ({ method, path: new RegExp(`^${path}$`), operation, kind: "read", ...more });

// The contract names PUT for "mark one read" and POST for "mark all read".
const ROUTES: readonly RouteRow[] = [
  row("GET", NOTIFICATION, "listMyNotifications", { takesQuery: true }),
  row("GET", `${NOTIFICATION}/unread-count`, "countMyUnreadNotifications"),
  row("PUT", `${NOTIFICATION}/([^/]+)/read`, "markNotificationRead", { kind: "write" }),
  row("POST", `${NOTIFICATION}/read-all`, "markAllNotificationsRead", { kind: "write" }),
  row("GET", "/api/v1/me/notification-choices", "getMyNotificationChoices"),
  row("PUT", "/api/v1/me/notification-choices", "saveMyNotificationChoices", { kind: "write", takesBody: true }),
];

/** The notification door a method and path name, or undefined when they name none. `read-all` is a word, never an id. */
export function notificationRouteOf(method: string | undefined, path: string): NotificationRoute | undefined {
  for (const { method: routeMethod, path: pattern, ...route } of ROUTES) {
    const match = routeMethod === method ? pattern.exec(path) : null;
    if (match) return { ...route, id: match[1] };
  }
  return undefined;
}

type Door = (services: NotificationDoorServices, call: NotificationDoorCall, reader: RegisterReader) => Promise<RegisterDoorOutcome>;

const problemOfRead = (reader: RegisterReader, failure: ConnectorFailureResult, shape: "one" | "many" = "one"): RegisterDoorOutcome =>
  ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, shape) });

const NOT_YOUR_ROLE: RegisterDoorOutcome = { kind: "problem", problem: { kind: "not_allowed" } };

/** The first query parameter that is not declared, is sent twice or is outside its limits. */
function queryProblem(query: URLSearchParams, limits: Record<string, (value: string) => boolean>): RegisterDoorOutcome | undefined {
  for (const name of new Set(query.keys())) {
    const values = query.getAll(name);
    if (!Object.hasOwn(limits, name) || values.length !== 1 || !limits[name](values[0])) return refused(name.slice(0, 60));
  }
  return undefined;
}

const isCursor = (value: string) => /^[A-Za-z0-9_-]{1,2048}$/.test(value);
const isPageSize = (value: string) => /^\d{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 100;

/** Writes the refusal to the security log (operation, reason, request id; never any notification content) and answers 403. */
async function refuseAndLog(reader: RegisterReader, call: NotificationDoorCall): Promise<RegisterDoorOutcome> {
  const action = call.route.kind === "read" ? "view" : "edit";
  const logged = await refuse(reader.request, call.route.operation, action, storeTableOf("notification"), refusal("action_not_allowed"));
  return logged.error.category === "log_unavailable" ? problem("log_unavailable") : NOT_YOUR_ROLE;
}

const listDoor: Door = async (services, call, reader) => {
  const bad = queryProblem(call.query, { cursor: isCursor, pageSize: isPageSize, recipient: (value) => UUID.test(value) });
  if (bad) return bad;
  // A request that names someone else is refused before anything is read (Story 6 scenario 3).
  const named = call.query.get("recipient");
  if (named !== null && named.toLowerCase() !== call.claims.oid.toLowerCase()) return refuseAndLog(reader, call);
  const { cursorKey } = services;
  if (!cursorKey) return unavailable;
  const pageSize = Number(call.query.get("pageSize") ?? DEFAULT_PAGE_SIZE);
  const bound = { operation: "listMyNotifications", user: call.claims.oid, pageSize };
  const sent = call.query.get("cursor");
  const storeCursor = sent === null ? undefined : readCursor(cursorKey, sent, bound);
  if (sent !== null && storeCursor === undefined) return refused("cursor");

  const now = (services.now ?? (() => new Date()))();
  const page = await readNotificationPage(reader, now, pageSize, storeCursor);
  if (!page.ok) return problemOfRead(reader, page.failure, "many");
  // The capture summary is the first item of the first page only, and is worked out as the caller now.
  const summary = sent === null ? await captureSummaryOf(reader) : undefined;
  if (summary !== undefined && !summary.ok) return problemOfRead(reader, summary.failure, "many");
  const { items, nextCursor } = page.value;
  return {
    kind: "ok",
    body: {
      ...(summary === undefined ? {} : { captureSummary: summary.value }),
      items, ...(nextCursor && { nextCursor: issueCursor(cursorKey, nextCursor, bound) }),
    },
  };
};

const countDoor: Door = async (services, _call, reader) => {
  const now = (services.now ?? (() => new Date()))();
  const counted = await countUnread(reader, now);
  if (!counted.ok) return problemOfRead(reader, counted.failure);
  const summary = await captureSummaryOf(reader);
  if (!summary.ok) return problemOfRead(reader, summary.failure);
  return { kind: "ok", body: { unread: counted.value.unread + (summary.value === null ? 0 : 1), atLeast: counted.value.atLeast } };
};

const getChoicesDoor: Door = async (_services, _call, reader) => {
  const choices = await readChoices(reader);
  return choices.ok ? { kind: "ok", body: { choices: choices.value } } : problemOfRead(reader, choices.failure);
};

const markReadDoor: Door = async (services, call, reader) => {
  if (!UUID.test(call.route.id ?? "")) return refused("notificationId");
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  return once(services, call, key.key, async () => {
    const marked = await markOneRead(reader, call.route.id!, (services.now ?? (() => new Date()))());
    if (!marked.ok) return problemOfWrite(reader, marked.failure);
    return marked.value.found ? { kind: "ok", body: undefined } : { kind: "problem", problem: { kind: "not_found" } };
  });
};

const markAllDoor: Door = async (services, call, reader) => {
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  return once(services, call, key.key, async () => {
    const marked = await markAllRead(reader, (services.now ?? (() => new Date()))());
    return marked.ok ? { kind: "ok", body: marked.value } : problemOfWrite(reader, marked.failure);
  });
};

const saveChoicesDoor: Door = async (services, call, reader) => {
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const checked = checkedChoices(call.body);
  if (!checked.ok) return { kind: "problem", problem: { kind: "bad_request", field: checked.field, ...(checked.detail && { detail: checked.detail }) } };
  return once(services, call, key.key, async () => {
    const saved = await saveChoices(reader, checked.value, (services.now ?? (() => new Date()))());
    if (!saved.ok) return problemOfWrite(reader, saved.failure);
    return getChoicesDoor(services, call, reader);
  });
};

const DOORS: Record<NotificationOperation, Door> = {
  listMyNotifications: listDoor, countMyUnreadNotifications: countDoor, markNotificationRead: markReadDoor,
  markAllNotificationsRead: markAllDoor, getMyNotificationChoices: getChoicesDoor, saveMyNotificationChoices: saveChoicesDoor,
};

/** Runs a door for a signed-in user who holds a hub role. Anyone else is refused 403 and logged, before any row is read. */
export async function serveNotificationDoor(services: NotificationDoorServices, call: NotificationDoorCall): Promise<RegisterDoorOutcome> {
  const reader = call.route.kind === "write"
    ? await readyReader(services, call)
    : createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  const user = await reader.user();
  // Settings the store could not give mean the store failed, not that this user was refused.
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  if (user.roles.length === 0) return refuseAndLog(reader, call);
  return DOORS[call.route.operation](services, call, reader);
}

export type { RegisterDoorCall };
