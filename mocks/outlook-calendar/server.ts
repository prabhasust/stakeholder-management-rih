// The calendar mock: stands in for the Microsoft Graph v1.0 calendar slice CON-03 uses (SYS-021; FR-027 to FR-030).
// Test code, never deployed to a client (FR-030, SIM-MCK-18). It answers only the routes of
// contracts/outlook-calendar-graph.openapi.yaml, over TLS 1.2 or higher on loopback (127.0.0.1:3446 by default), to mock
// tokens it issued for a live run. What it applies and leaves out: description.ts and
// S/mock-specifications/calendar-mock.md.
//
// One call goes: find the route -> check the token and its kind (OM-02) -> the self-throttle (OM-06) -> the run's
// fault -> the operation, on the caller's own calendar only (OM-01) -> the log -> the reply.
import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { randomBytes } from "node:crypto";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { issueMockCredential } from "../shared/persona";
import type { MockRun, MockRunManager } from "../shared/run-manager";
import { loadMockSeed } from "../shared/seed-loader";
import type { OutlookMockDescription } from "../outlook-mail/description";
import {
  OUTLOOK_RUN_PERSONA, bearerToken, listenOnLoopback, requestIdOf,
  type ListeningOutlookMock, type OutlookMockOptions, type OutlookRequestLogEntry, type OutlookRun,
} from "../outlook-mail/server";
import { isDelegatedKind, isLoopbackReceiver, seededUserIds } from "./access-rules";
import { CalendarStore, type CalendarChange, type GraphEvent } from "./calendar-store";
import { describeCalendarMock } from "./description";
import { takeInCalendar } from "./engine-intake";
import {
  DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, MALFORMED_EVENT, graphError, notFound, replyForFault, sendReply, sleep,
  type MockReply,
} from "./faults";
import { SELF_THROTTLE, SelfThrottle } from "./self-throttle";
import { SubscriptionBook, addressEchoes, cappedExpiry, subscriptionReply } from "./subscriptions";

const SEED_NAME = "sys-021";
const SYSTEM_ID = "SYS-021";
export const DEFAULT_OUTLOOK_CALENDAR_MOCK_PORT = 3446;
const EVENT_SELECT = "id,subject,start,end,organizer,attendees,location,isOnlineMeeting,seriesMasterId,isCancelled,body,sensitivity,iCalUId";
// CR-F017-BRIEF: the contract's second `$select` value, with no body. The mock then sends no body, as Graph would.
const EVENT_SELECT_WITHOUT_BODY = "id,subject,start,end,organizer,attendees,location,isOnlineMeeting,seriesMasterId,isCancelled,sensitivity,iCalUId";
const isAllowedSelect = (select: string | null): boolean => select === EVENT_SELECT || select === EVENT_SELECT_WITHOUT_BODY;
/** An event as the mock sends it: the body is left out when the read asked for no body. */
function shapedEvent<T extends object>(event: T, select: string | null): Record<string, unknown> {
  const copy = structuredClone(event) as Record<string, unknown>;
  if (select === EVENT_SELECT_WITHOUT_BODY) delete copy.body;
  return copy;
}
// Without a page-size preference a page holds up to the contract's 100 events, so a short read needs no second page.
const DEFAULT_PAGE_SIZE = 100;
const PAGE_SIZE_PREFERENCE = /odata\.maxpagesize=(\d{1,3})/;
const CLIENT_STATE = /^[A-Za-z0-9_-]{43,128}$/;
const MAX_BODY_BYTES = 64 * 1024;

export interface CalendarStatusView {
  runId: string;
  faultMode: string;
  /** Requests by `operation:status`; counts only, never a value (P-04). */
  requestCounts: Record<string, number>;
  calendarCount: number;
  eventCount: number;
  activeSubscriptions: number;
}

export interface OutlookCalendarMock {
  createRun(settings?: { simulationNow?: Date }): OutlookRun;
  endRun(runId: string): boolean;
  /** Returns the run to its seed with no subscription left (SIM-MCK-06, Story 4 scenario 16). */
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningOutlookMock>;
  describe(): OutlookMockDescription;
  requestLog(runId: string): OutlookRequestLogEntry[];
  /** Test-only: the `$select` of each event read and list so far (CR-F017-BRIEF). */
  selectsAsked(runId: string): string[];
  statusView(runId: string): CalendarStatusView;
  seedSummary(runId: string): { packVersion: string; calendarCount: number; eventCount: number } | undefined;
  /** Copies of one user's events, for tests. */
  calendar(runId: string, userId: string): GraphEvent[];
  /** Test-only, in-process: a person deleting an event in Outlook (DEC-F017-21). Resolves once notifications are sent. */
  removeEvent(runId: string, ownerUserId: string, eventId: string): Promise<boolean>;
}

type Operation = "listCalendarView" | "calendarViewDelta" | "getEvent" | "createSubscription" | "renewSubscription" | "deleteSubscription";

interface Route {
  operation: Operation;
  id?: string;
}

/** A page still to be read: what the list holds, from where, and for whom. */
interface PendingPages {
  userId: string;
  items: Array<Record<string, unknown>>;
  offset: number;
  pageSize: number;
  /** Set on a delta read: the change-log position the last page's delta link names. */
  deltaSequence?: number;
  window: { start: number; end: number };
}

/** A delta token: the window, the change-log position it was cut at, and its user. */
interface DeltaPosition {
  userId: string;
  sequence: number;
  window: { start: number; end: number };
}

interface RunExtras {
  /** When the run was made, on the run's clock; the run's simulated time counts from here. */
  createdAt: number;
  log: OutlookRequestLogEntry[];
  /** The `$select` of every event read and list, for tests (CR-F017-BRIEF). Field names only. */
  selects: string[];
  pages: Map<string, PendingPages>;
  deltas: Map<string, DeltaPosition>;
}

const PATHS = {
  calendarView: /^\/v1\.0\/me\/calendarView$/,
  delta: /^\/v1\.0\/me\/calendarView\/delta$/,
  event: /^\/v1\.0\/me\/events\/([^/]+)$/,
  subscriptions: /^\/v1\.0\/subscriptions$/,
  subscription: /^\/v1\.0\/subscriptions\/([^/]+)$/,
};

/** The read and subscription routes; nothing else is served (no write on events, no `/users/`, OM-03). */
function findRoute(method: string, pathname: string): Route | undefined {
  if (method === "GET" && PATHS.calendarView.test(pathname)) return { operation: "listCalendarView" };
  if (method === "GET" && PATHS.delta.test(pathname)) return { operation: "calendarViewDelta" };
  const event = PATHS.event.exec(pathname);
  if (method === "GET" && event) return { operation: "getEvent", id: decodeURIComponent(event[1]) };
  if (method === "POST" && PATHS.subscriptions.test(pathname)) return { operation: "createSubscription" };
  const subscription = PATHS.subscription.exec(pathname);
  if (subscription && method === "PATCH") return { operation: "renewSubscription", id: decodeURIComponent(subscription[1]) };
  if (subscription && method === "DELETE") return { operation: "deleteSubscription", id: decodeURIComponent(subscription[1]) };
  return undefined;
}

function readJsonBody(request: IncomingMessage): Promise<unknown> {
  return new Promise((resolve) => {
    let received = 0;
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => {
      received += chunk.length;
      if (received <= MAX_BODY_BYTES) chunks.push(chunk);
    });
    request.on("end", () => {
      if (received > MAX_BODY_BYTES) return resolve(undefined);
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        resolve(undefined);
      }
    });
    request.on("error", () => resolve(undefined));
  });
}

const newToken = (): string => randomBytes(18).toString("base64url");
const invalidRequest = (): MockReply => graphError(400, "ErrorInvalidRequest", "The request is not valid.");

function pageSizeOf(request: IncomingMessage): number {
  const asked = Number(PAGE_SIZE_PREFERENCE.exec(String(request.headers.prefer ?? ""))?.[1] ?? DEFAULT_PAGE_SIZE);
  return asked >= 1 && asked <= 100 ? asked : DEFAULT_PAGE_SIZE;
}

function windowOf(query: URLSearchParams): { start: number; end: number } | undefined {
  const start = Date.parse(query.get("startDateTime") ?? "");
  const end = Date.parse(query.get("endDateTime") ?? "");
  return Number.isNaN(start) || Number.isNaN(end) || end <= start ? undefined : { start, end };
}

/** True for a SubscriptionRequest the contract allows (the address is checked separately). */
function isSubscriptionRequest(body: unknown, now: number): body is { notificationUrl: string; expirationDateTime: string; clientState: string; resource: string; changeType: string } {
  if (typeof body !== "object" || body === null) return false;
  const fields = body as Record<string, unknown>;
  const allowed = new Set(["changeType", "notificationUrl", "resource", "expirationDateTime", "clientState"]);
  return Object.keys(fields).every((key) => allowed.has(key))
    && fields.changeType === "created,updated,deleted"
    && fields.resource === "me/events"
    && typeof fields.notificationUrl === "string" && fields.notificationUrl.startsWith("https://")
    && typeof fields.clientState === "string" && CLIENT_STATE.test(fields.clientState)
    && typeof fields.expirationDateTime === "string" && Date.parse(fields.expirationDateTime) > now;
}

export function createOutlookCalendarMock(options: OutlookMockOptions): OutlookCalendarMock {
  const { manager } = options;
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfter = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  manager.registerStateFactory(SEED_NAME, (seed, simulationNow) => new CalendarStore(seed, simulationNow));

  const tokens = new Map<string, { runId: string; userId: string }>();
  const extras = new Map<string, RunExtras>();
  const subscriptions = new SubscriptionBook();
  const throttle = new SelfThrottle();
  let localCertificate: string | undefined;
  // The receivers trust the shared local certificate (DEC-F007-12); the mock trusts it back when it posts to them.
  const certificatePem = (): string => (localCertificate ??= readFileSync(createLocalCertificate().certificatePath, "utf8"));
  const storeOf = (runId: string): CalendarStore | undefined => manager.getBackendState<CalendarStore>(runId);
  const freshExtras = (createdAt: number): RunExtras => ({ createdAt, log: [], selects: [], pages: new Map(), deltas: new Map() });
  /**
   * The run's simulated time: its start time plus the time passed on its clock since it was made. The seed's events
   * were moved to that start time, so subscription expiry is measured on the same line as the events.
   */
  const simulatedNow = (run: MockRun): number =>
    run.simulationNow.getTime() + run.time.now().getTime() - (extras.get(run.runId)?.createdAt ?? run.time.now().getTime());

  manager.onReset((runId) => {
    const current = extras.get(runId);
    if (!current) return;
    extras.set(runId, freshExtras(current.createdAt));
    subscriptions.clearRun(runId);
    throttle.clearRun(runId);
  });

  /** Notifies each change's owner's live subscriptions, unless the run is down (the delta read recovers them). */
  async function notifyChanges(run: MockRun, changes: readonly CalendarChange[]): Promise<void> {
    if (run.faultMode === "down") return;
    for (const change of changes) {
      await subscriptions.notify(run.runId, change.ownerUserId, change.eventId, change.changeType, simulatedNow(run), certificatePem());
    }
  }

  // The engine reaches every run of this mock through these registrations (F-043 FR-011).
  for (const eventType of ["calendar.invite", "calendar.end"] as const) {
    manager.intakeRegistry.register(SYSTEM_ID, eventType, async (event, context) => {
      const run = manager.getRun(context.runId);
      const store = storeOf(context.runId);
      if (!run || !store) return { outcome: "refused", reason: "unknown-meeting" };
      const result = takeInCalendar(event, store);
      await notifyChanges(run, result.changes);
      return result.reply;
    });
  }

  function log(run: MockRun, entry: Omit<OutlookRequestLogEntry, "at" | "origin">): void {
    extras.get(run.runId)?.log.push({ ...entry, origin: "hub", at: run.time.now().getTime() });
    manager.recordRequest(run.runId, { requestIdentifier: entry.requestId, fieldNames: [], dataClasses: [], outcome: `${entry.operation}:${entry.outcome}`, origin: "hub" });
  }

  /** Cuts one page from a pending list; the last page of a delta read carries the delta link instead of a next link. */
  function page(origin: string, runExtras: RunExtras, pending: PendingPages, path: string, faultMode: string): MockReply {
    const value: unknown[] = pending.items.slice(pending.offset, pending.offset + pending.pageSize);
    const rest = pending.offset + pending.pageSize;
    const body: Record<string, unknown> = { value };
    if (rest < pending.items.length) {
      const skipToken = newToken();
      runExtras.pages.set(skipToken, { ...pending, offset: rest });
      body["@odata.nextLink"] = `${origin}/v1.0${path}?$skiptoken=${skipToken}`;
    } else if (pending.deltaSequence !== undefined) {
      const deltaToken = newToken();
      runExtras.deltas.set(deltaToken, { userId: pending.userId, sequence: pending.deltaSequence, window: pending.window });
      body["@odata.deltaLink"] = `${origin}/v1.0${path}?$deltatoken=${deltaToken}`;
    }
    // bad_data: a malformed event among good ones; duplicate: the first event again, same id (calendar-mock.md).
    if (faultMode === "bad_data") value.push({ ...MALFORMED_EVENT });
    if (faultMode === "duplicate" && value.length > 0) value.push(structuredClone(value[0]));
    return { status: 200, body };
  }

  /** The changes to a user's events since a delta position: the current event, or a removal with its id only. */
  function changesSince(store: CalendarStore, position: DeltaPosition): Array<Record<string, unknown>> {
    const latest = new Map<string, CalendarChange>();
    for (const change of store.changes) {
      if (change.sequence > position.sequence && change.ownerUserId === position.userId) latest.set(change.eventId, change);
    }
    const inWindow = new Set(store.inWindow(position.userId, position.window.start, position.window.end).map((event) => event.id));
    return [...latest.values()].flatMap((change): Array<Record<string, unknown>> => {
      const held = store.find(position.userId, change.eventId);
      if (!held) return [{ id: change.eventId, "@removed": { reason: "deleted" } }];
      return inWindow.has(held.id) ? [structuredClone(held) as unknown as Record<string, unknown>] : [];
    });
  }

  async function operate(route: Route, request: IncomingMessage, url: URL, run: MockRun, store: CalendarStore, userId: string): Promise<MockReply> {
    const runExtras = extras.get(run.runId) ?? freshExtras(run.time.now().getTime());
    const origin = `https://${request.headers.host ?? "127.0.0.1"}`;
    const query = url.searchParams;
    const now = simulatedNow(run);
    switch (route.operation) {
      case "getEvent": {
        if (!isAllowedSelect(query.get("$select"))) return invalidRequest();
        runExtras.selects.push(query.get("$select") ?? "");
        const event = store.find(userId, route.id ?? "");
        if (!event) return notFound();
        return run.faultMode === "bad_data" ? { status: 200, body: { ...MALFORMED_EVENT } } : { status: 200, body: shapedEvent(event, query.get("$select")) };
      }
      case "listCalendarView":
      case "calendarViewDelta": {
        const path = route.operation === "listCalendarView" ? "/me/calendarView" : "/me/calendarView/delta";
        const skipToken = query.get("$skiptoken");
        if (skipToken) {
          const pending = runExtras.pages.get(skipToken);
          return pending && pending.userId === userId ? page(origin, runExtras, pending, path, run.faultMode) : invalidRequest();
        }
        const deltaToken = query.get("$deltatoken");
        if (route.operation === "calendarViewDelta" && deltaToken) {
          const position = runExtras.deltas.get(deltaToken);
          if (!position || position.userId !== userId) return graphError(410, "SyncStateNotFound", "The delta token is not known.");
          const items = changesSince(store, position);
          return page(origin, runExtras, { userId, items, offset: 0, pageSize: pageSizeOf(request), deltaSequence: store.changes.length, window: position.window }, path, run.faultMode);
        }
        const window = windowOf(query);
        if (!window || (route.operation === "listCalendarView" && !isAllowedSelect(query.get("$select")))) return invalidRequest();
        if (route.operation === "listCalendarView") runExtras.selects.push(query.get("$select") ?? "");
        const items = store.inWindow(userId, window.start, window.end).map((event) => shapedEvent(event, query.get("$select")));
        const deltaSequence = route.operation === "calendarViewDelta" ? store.changes.length : undefined;
        return page(origin, runExtras, { userId, items, offset: 0, pageSize: pageSizeOf(request), deltaSequence, window }, path, run.faultMode);
      }
      case "createSubscription": {
        const body = await readJsonBody(request);
        if (!isSubscriptionRequest(body, now)) return invalidRequest();
        if (!isLoopbackReceiver(body.notificationUrl)) return graphError(403, "ErrorAccessDenied", "The mock sends notifications to this computer only.");
        if (!(await addressEchoes(body.notificationUrl, certificatePem()))) {
          return graphError(400, "ValidationError", "The receiving address did not echo the validation token in time.");
        }
        const made = subscriptions.add(run.runId, {
          ownerUserId: userId, notificationUrl: body.notificationUrl, clientState: body.clientState, resource: body.resource,
          changeType: body.changeType, expiresAt: cappedExpiry(Date.parse(body.expirationDateTime), now),
        });
        return { status: 201, body: subscriptionReply(made) };
      }
      case "renewSubscription": {
        const body = await readJsonBody(request) as { expirationDateTime?: unknown } | undefined;
        const own = subscriptions.ownActive(run.runId, userId, route.id ?? "", now);
        if (!own) return notFound();
        const asked = Date.parse(String(body?.expirationDateTime ?? ""));
        if (Number.isNaN(asked) || asked <= now || Object.keys(body ?? {}).length !== 1) return invalidRequest();
        own.expiresAt = cappedExpiry(asked, now);
        return { status: 200, body: subscriptionReply(own) };
      }
      case "deleteSubscription": {
        const own = subscriptions.ownActive(run.runId, userId, route.id ?? "", now);
        if (!own) return notFound();
        own.state = "removed";
        return { status: 204 };
      }
    }
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    const route = findRoute(request.method ?? "", url.pathname);
    if (!route) {
      request.resume();
      return sendReply(response, notFound());
    }
    // OM-02: only a token this mock issued for a live run is accepted; a real token is not.
    const token = bearerToken(request);
    const issued = token ? tokens.get(token) : undefined;
    const run = issued ? manager.getRun(issued.runId) : undefined;
    const store = run ? storeOf(run.runId) : undefined;
    if (!issued || !run || !store) {
      request.resume();
      return sendReply(response, graphError(401, "InvalidAuthenticationToken", "The access token is missing or was not issued by this mock."));
    }
    const requestId = requestIdOf(request);
    const finish = (reply: MockReply): void => {
      if (!request.readableEnded) request.resume();
      log(run, { requestId, operation: route.operation, userId: issued.userId, outcome: String(reply.status) });
      sendReply(response, reply);
    };
    if (!isDelegatedKind(request.headers["x-mock-token-kind"])) return finish(graphError(403, "ErrorAccessDenied", "The token kind is not delegated."));
    // OM-06: the mock's own throttle, per run and user.
    // The run's own clock, so a test that moves the run's time moves the throttle window too (mid-build decision 3).
    if (!throttle.allow(`${run.runId}|${issued.userId}`, run.time.now().getTime())) {
      return finish(graphError(429, "ApplicationThrottled", "Too many requests.", { "Retry-After": String(SELF_THROTTLE.retryAfterSeconds) }));
    }
    const faultReply = replyForFault(run.faultMode, retryAfter);
    if (faultReply) return finish(faultReply);
    if (run.faultMode === "slow") await sleep(slowDelay);
    return finish(await operate(route, request, url, run, store, issued.userId));
  }

  return {
    createRun(settings = {}) {
      // The seed is checked against the pack version first, so a stale seed stops the run (SYN-SEED-04).
      loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
      const run = manager.create(OUTLOOK_RUN_PERSONA, SEED_NAME, settings.simulationNow ?? new Date());
      extras.set(run.runId, freshExtras(run.time.now().getTime()));
      const issuedTokens: Record<string, string> = {};
      for (const userId of seededUserIds()) {
        const credential = issueMockCredential(userId, run.runId).credential;
        tokens.set(credential, { runId: run.runId, userId });
        issuedTokens[userId] = credential;
      }
      return { runId: run.runId, tokens: issuedTokens };
    },
    endRun(runId) {
      for (const [token, issued] of tokens) if (issued.runId === runId) tokens.delete(token);
      extras.delete(runId);
      subscriptions.clearRun(runId);
      throttle.clearRun(runId);
      return manager.end(runId);
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run ? manager.reset(runId, run.personaId) : false;
    },
    listen: (port) => listenOnLoopback(port, handle, graphError(503, "ServiceUnavailable", "The calendar mock failed.")),
    describe: describeCalendarMock,
    requestLog: (runId) => [...(extras.get(runId)?.log ?? [])],
    selectsAsked: (runId) => [...(extras.get(runId)?.selects ?? [])],
    statusView(runId) {
      const run = manager.getRun(runId);
      const counts = storeOf(runId)?.counts();
      const requestCounts: Record<string, number> = {};
      for (const entry of extras.get(runId)?.log ?? []) {
        const key = `${entry.operation}:${entry.outcome}`;
        requestCounts[key] = (requestCounts[key] ?? 0) + 1;
      }
      return {
        runId,
        faultMode: run?.faultMode ?? "none",
        requestCounts,
        calendarCount: counts?.calendarCount ?? 0,
        eventCount: counts?.eventCount ?? 0,
        activeSubscriptions: run ? subscriptions.activeCount(runId, simulatedNow(run)) : 0,
      };
    },
    seedSummary(runId) {
      const store = storeOf(runId);
      return store ? { packVersion: store.seedPackVersion, ...store.counts() } : undefined;
    },
    calendar: (runId, userId) => storeOf(runId)?.eventsOf(userId) ?? [],
    async removeEvent(runId, ownerUserId, eventId) {
      const run = manager.getRun(runId);
      const change = storeOf(runId)?.removeEvent(ownerUserId, eventId);
      if (!run || !change) return false;
      await notifyChanges(run, [change]);
      return true;
    },
  };
}
