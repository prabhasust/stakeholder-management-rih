// CON-03, the Outlook calendar connector: CalendarPort over Microsoft Graph (FR-005 to FR-011, FR-013, FR-019, FR-020,
// FR-023, NFR-002; contracts/outlook-ports.md). It reads the signed-in, opted-in user's own events, never a private,
// confidential or personal one. Every call goes: the common refusals in the contract's order (who is calling, the
// opt-in, then the inputs; mode and location are refused by the factory) -> for each request, the per-user limiter,
// then the breaker -> the Graph request -> each event checked against the contract (a malformed one is rejected and
// counted) -> the privacy skip (a marked one is skipped and counted) -> the one mapping to hub names. A failure at any
// step becomes a ConnectorResult with a shared category.
//
// Changes are read from a change point the caller holds (change-point.ts), and notifications are checked against the
// caller's lookup (notifications.ts): the connector keeps no subscription, client state, change point or opt-in.
//
// Each request is repeated, cut off and counted by the breaker as DEC-F017-05 says (`guarded`). Every request of a call
// sends the caller's request id as `client-request-id`; every body passes F-002's data-class filter first
// (`callGraphWithBody`); and each call ends with one payload-free diagnostic naming any field the filter dropped (`run`).
import { AsyncLocalStorage } from "node:async_hooks";
import { randomBytes, randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { CircuitBreaker, type CircuitBreakerState } from "../shared/circuit-breaker";
import { filterDataClassFields } from "../shared/data-class-filter";
import { createPerUserRateLimiter, type PerUserRateLimiter } from "../shared/rate-limiter";
import { createPayloadFreeDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { retryConnectorCall } from "../shared/retry";
import { decodeChangePoint, encodeChangePoint, isWindow, tokenFromOwnLink } from "./change-point";
import { checkReply, checkSchema, GraphClient, type GraphReply, type GraphRequest } from "./graph-client";
import {
  toCalendarEvent, toEventChange, toSubscriptionGrant, type GraphEvent, type GraphRemovedEvent, type GraphSubscription,
} from "./mapping";
import { checkNotification } from "./notifications";
import {
  CALENDAR_PORT_CAPABILITIES,
  type CalendarCapability,
  type CalendarEvent,
  type CalendarPort,
  type CallContext,
  type ChangePage,
  type EventPage,
  type EventWindow,
  type HealthReport,
  type IncomingNotification,
  type ListEventsInput,
  type NotificationOutcome,
  type OptInState,
  type ReadChangesInput,
  type ReadEventInput,
  type RemovalResult,
  type SubscriptionGrant,
} from "./port";
import { mayReturn, skipPrivacyMarked } from "./privacy-skip";
import type { OutlookCalendarSettings } from "./settings";
import { asFailure, failureOfReply, isFailure, makeFailure } from "./vendor-errors";

/**
 * What one call notes while it runs, for its result and its diagnostic: the retries, the request id every request of
 * the call sends, and the names of fields the data-class filter dropped. Each call gets its own notes for as long as
 * it runs; nothing is kept after it returns.
 */
interface CallNotes {
  retryCount: number;
  requestIdentifier: string;
  omittedFieldNames: string[];
}
const callNotes = new AsyncLocalStorage<CallNotes>();

/** An outgoing body before the filter: each field with its data class from the contract's `x-data-class`. */
type ClassedBody = Record<string, { value: unknown; dataClass: string }>;
/** A field of a subscription body; every one of them is `general` in the contract (SubscriptionRequest, SubscriptionRenewal). */
const general = (value: unknown) => ({ value, dataClass: "general" });

/** What `client-request-id` may hold (contract: at most 64 characters); another value is replaced by a new UUID (D-20). */
const REQUEST_ID = /^[A-Za-z0-9-]{1,64}$/;

/** The fields every event read asks for (contract `selectEvent`). `sensitivity` is read for the skip only. */
const EVENT_SELECT = "id,subject,start,end,organizer,attendees,location,isOnlineMeeting,seriesMasterId,isCancelled,body,sensitivity";
const TARGET = "CON-03";
const GRAPH_ID = /^[A-Za-z0-9=+/_-]{1,512}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** What the calendar service may put in its address check (contract `receivingAddressCheck`). */
const VALIDATION_TOKEN = /^[A-Za-z0-9 ._~:+/=-]{1,1024}$/;
/** 32 random bytes are 43 base64url characters: the client state the contract asks for (DEC-F017-03). */
const CLIENT_STATE_BYTES = 32;
const MAX_TOKEN_LENGTH = 8_192;
const MAX_CURSOR_LENGTH = 2_048;
const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;

/** A window as the connector sends it: both ends as ISO 8601 instants. */
interface CheckedWindow {
  start: string;
  end: string;
}

/** What a list cursor holds: Graph's skip token and the window it belongs to, so it cannot be used on another window. */
interface ListCursor {
  skipToken: string;
  window: CheckedWindow;
}

export class OutlookCalendarConnector implements CalendarPort {
  /** The Graph client. Public so the test harness can watch requests leave; nothing else uses it. */
  public readonly client: GraphClient;
  /** One breaker for the calendar service: it is Outlook that is down, not one user's calls. */
  private readonly breaker: CircuitBreaker;
  /** One window per user, at half the configured limit (F-002); it holds counts only. */
  private readonly limiter: PerUserRateLimiter;

  public constructor(private readonly settings: OutlookCalendarSettings) {
    const limits = settings.limits;
    this.client = new GraphClient(settings);
    this.breaker = new CircuitBreaker(limits.breakerOpenMilliseconds, limits.breakerFailureThreshold);
    this.limiter = createPerUserRateLimiter({
      timeoutMilliseconds: limits.attemptTimeoutMilliseconds,
      retryLimit: limits.retryLimit,
      backOffMilliseconds: limits.backOffMilliseconds,
      circuitBreakerOpenMilliseconds: limits.breakerOpenMilliseconds,
      processingLocation: settings.processingLocation,
      approvedDataClasses: [...settings.approvedDataClasses],
      rateLimit: settings.requestLimit,
    });
  }

  public async listEvents(context: CallContext, input: ListEventsInput): Promise<ConnectorResult<EventPage>> {
    return this.run("listEvents", context, async () => {
      this.refuseCaller(context);
      this.refuseOptedOut(input.optInState);
      const window = checkedWindow(input.window);
      const pageSize = checkedPageSize(input.pageSize);
      const cursor = input.cursor === undefined ? undefined : readCursor(input.cursor, window);

      const query: Record<string, string> = { startDateTime: window.start, endDateTime: window.end, $select: EVENT_SELECT };
      if (cursor) query.$skiptoken = cursor.skipToken;
      const body = await this.get(context, "/me/calendarView", query, `odata.maxpagesize=${pageSize}`);
      const { entries, nextLink } = this.pageOf("listCalendarView", body);
      const sorted = sortEntries(entries);
      const skipToken = nextLink === undefined ? undefined : tokenFromOwnLink(nextLink, this.settings.baseUrl, "$skiptoken");
      return { ...sorted, nextCursor: skipToken === undefined ? null : writeCursor({ skipToken, window }) };
    });
  }

  public async readEvent(context: CallContext, input: ReadEventInput): Promise<ConnectorResult<CalendarEvent>> {
    return this.run("readEvent", context, async () => {
      this.refuseCaller(context);
      this.refuseOptedOut(input.optInState);
      if (typeof input.eventRef !== "string" || !GRAPH_ID.test(input.eventRef)) throw makeFailure("bad_data", { fieldName: "eventRef" });

      const body = await this.get(context, `/me/events/${encodeURIComponent(input.eventRef)}`, { $select: EVENT_SELECT });
      const event = wellFormedEvent(body);
      if (!event) throw makeFailure("bad_data");
      // A privacy-marked event is the same answer as a missing one: the caller learns only that nothing is returned (Q5).
      if (!mayReturn(event)) throw makeFailure("not_found");
      return toCalendarEvent(event);
    });
  }

  /**
   * The changes to the user's events since the point the caller holds, or the whole window on a first read (`null`).
   * The connector keeps nothing: the caller keeps `nextChangePoint` and passes it back next time (FR-012).
   */
  public async readChanges(context: CallContext, input: ReadChangesInput): Promise<ConnectorResult<ChangePage>> {
    return this.run("readChanges", context, async () => {
      this.refuseCaller(context);
      this.refuseOptedOut(input.optInState);
      const { window, deltaToken } = startOfChanges(input);
      const cursor = input.cursor === undefined ? undefined : readCursor(input.cursor, window);

      // Graph takes one of three forms, never more: the next page, the changes since a token, or a first read.
      let query: Record<string, string> = { startDateTime: window.start, endDateTime: window.end };
      if (deltaToken) query = { $deltatoken: deltaToken };
      if (cursor) query = { $skiptoken: cursor.skipToken };
      // A 410 is `delta_expired` (vendor-errors.ts): nothing of the read is passed on, and the caller re-reads the window.
      const body = await this.get(context, "/me/calendarView/delta", query);
      const { entries, nextLink, deltaLink } = this.pageOf("calendarViewDelta", body);

      // Graph's delta does not say whether a present event is new or changed (D-1).
      const changeTypeOfPresentEvent = input.changePoint === null ? "created" : "updated";
      const sorted = sortChangeEntries(entries);
      const page: ChangePage = {
        changes: sorted.kept.map((entry) => toEventChange(entry, changeTypeOfPresentEvent)),
        skippedCount: sorted.skippedCount,
        rejectedCount: sorted.rejectedCount,
        nextChangePoint: null,
        nextCursor: null,
      };
      if (nextLink !== undefined) {
        page.nextCursor = writeCursor({ skipToken: tokenFromOwnLink(nextLink, this.settings.baseUrl, "$skiptoken"), window });
      } else if (deltaLink !== undefined) {
        page.nextChangePoint = encodeChangePoint({ deltaToken: tokenFromOwnLink(deltaLink, this.settings.baseUrl, "$deltatoken"), window });
      } else {
        // The last page must say where to read from next; one that does not is not a reply the contract allows.
        throw makeFailure("bad_data");
      }
      return page;
    });
  }

  /**
   * Subscribes the user's own calendar to the receiving address of the setting. The calendar service first checks the
   * address answers (`answerAddressCheck`); if it does not, nothing is made. The client state is made here, returned
   * once, and not kept: the caller keeps it to check notifications (DEC-F017-03).
   */
  public async setUpSubscription(context: CallContext, input: { optInState?: OptInState }): Promise<ConnectorResult<SubscriptionGrant>> {
    return this.run("setUpSubscription", context, async () => {
      this.refuseCaller(context);
      this.refuseOptedOut(input.optInState);
      const clientState = randomBytes(CLIENT_STATE_BYTES).toString("base64url");
      const reply = await this.callGraphWithBody(context, {
        method: "POST",
        path: "/subscriptions",
        body: {
          changeType: general("created,updated,deleted"),
          notificationUrl: general(this.settings.notificationAddress),
          resource: general("me/events"),
          expirationDateTime: general(this.expiryFromNow()),
          clientState: general(clientState),
        },
      });
      // The service answers 400 ValidationError when the receiving address did not echo its check.
      if (reply.status === 400 && graphErrorCodeOf(reply.body) === "ValidationError") throw makeFailure("bad_data", { ruleId: "address_check_failed" });
      const failure = failureOfReply(reply);
      if (failure) throw failure;
      return toSubscriptionGrant(checkReply("createSubscription", reply.status, reply.body) as GraphSubscription, clientState);
    });
  }

  /** Renews one of the user's own subscriptions for the full lifetime again. Another user's is `not_found`. */
  public async renewSubscription(context: CallContext, input: { subscriptionRef: string; optInState?: OptInState }): Promise<ConnectorResult<SubscriptionGrant>> {
    return this.run("renewSubscription", context, async () => {
      this.refuseCaller(context);
      this.refuseOptedOut(input.optInState);
      refuseSubscriptionRef(input.subscriptionRef);
      const reply = await this.callGraphWithBody(context, {
        method: "PATCH",
        path: `/subscriptions/${input.subscriptionRef}`,
        body: { expirationDateTime: general(this.expiryFromNow()) },
      });
      const failure = failureOfReply(reply);
      if (failure) throw failure;
      return toSubscriptionGrant(checkReply("renewSubscription", reply.status, reply.body) as GraphSubscription);
    });
  }

  /**
   * The opt-out step: removes one of the user's own subscriptions. It takes no opt-in state, and reports `removed`
   * only when the service said so; any failure is reported as that failure, never as `removed` (P-06).
   */
  public async removeSubscription(context: CallContext, input: { subscriptionRef: string }): Promise<ConnectorResult<RemovalResult>> {
    return this.run("removeSubscription", context, async () => {
      this.refuseCaller(context);
      refuseSubscriptionRef(input.subscriptionRef);
      const reply = await this.callGraph(context, { method: "DELETE", path: `/subscriptions/${input.subscriptionRef}` });
      const failure = failureOfReply(reply);
      if (failure) throw failure;
      return { removed: true as const };
    });
  }

  /** Echoes the calendar service's validation token, for the receiving route to send back as text/plain with 200. */
  public async answerAddressCheck(validationToken: string): Promise<ConnectorResult<{ echo: string }>> {
    return this.run("answerAddressCheck", undefined, async () => {
      if (typeof validationToken !== "string" || !VALIDATION_TOKEN.test(validationToken)) throw makeFailure("bad_data", { fieldName: "validationToken" });
      return { echo: validationToken };
    });
  }

  /**
   * Checks a notification body, each entry on its own, against the caller's lookup (notifications.ts). It needs no
   * user token and sends nothing: a notification arrives with no user present. Each refused entry gets one diagnostic,
   * with the call's request id, besides the call's own.
   */
  public async takeNotification(input: IncomingNotification): Promise<ConnectorResult<NotificationOutcome>> {
    return this.run("takeNotification", undefined, () => checkNotification(input.notification, input.lookup, this.settings.lookupTimeLimitMilliseconds, (ruleId) => {
      this.settings.onDiagnostic?.(createPayloadFreeDiagnostic({
        target: TARGET, operation: "takeNotification", outcome: `refused:${ruleId}`, durationMilliseconds: 0, retryCount: 0,
        requestIdentifier: callNotes.getStore()?.requestIdentifier ?? randomUUID(),
      }));
    }));
  }

  /**
   * Available when a TLS connection to the configured address is made and the breaker lets calls through (FR-011).
   * No token is sent and no calendar is read; the answer is a value, never a failure.
   */
  public async health(): Promise<HealthReport> {
    // canPass first: a breaker whose open period has ended closes here, as it would for the next call.
    const passes = this.breaker.canPass();
    const reachable = await this.client.canConnect(this.settings.limits.attemptTimeoutMilliseconds);
    return { state: reachable && passes ? "available" : "unavailable", breaker: this.breaker.getState() };
  }

  public capabilities(): readonly CalendarCapability[] {
    return [...CALENDAR_PORT_CAPABILITIES];
  }

  /**
   * Test-only state report (T-STL-01): what the connector holds between calls. Only the breaker state and the limiter
   * counts, keyed by user reference; never an event, a subscription reference, a client state, a change point or an
   * opt-in state.
   */
  public stateReport(): { breaker: CircuitBreakerState; limiterCounts: Record<string, number> } {
    const limiterCounts = Object.fromEntries(this.limiter.usageReport().map((usage) => [usage.user, usage.requestsInWindow]));
    return { breaker: this.breaker.getState(), limiterCounts };
  }

  /**
   * Runs one operation, turns what it returns or throws into a ConnectorResult, and sends one payload-free diagnostic:
   * target, operation, outcome (`success` or the category), duration, retries, request id and the names of fields the
   * data-class filter dropped (FR-020, FR-023). A call with no user (a notification) gets a new request id.
   */
  private async run<T>(operation: string, context: CallContext | undefined, step: () => Promise<T>): Promise<ConnectorResult<T>> {
    const started = performance.now();
    const notes: CallNotes = { retryCount: 0, requestIdentifier: requestIdentifierOf(context), omittedFieldNames: [] };
    let result: ConnectorResult<T>;
    try {
      const value = await callNotes.run(notes, step);
      result = createSuccessResult({ operation, value, durationMilliseconds: performance.now() - started, retryCount: notes.retryCount });
    } catch (error) {
      const failure = asFailure(error);
      result = createFailureResult({
        operation,
        category: failure.category,
        durationMilliseconds: performance.now() - started,
        retryCount: notes.retryCount,
        retryAfterMilliseconds: failure.retryAfterMilliseconds,
        fieldName: failure.fieldName,
        ruleId: failure.ruleId,
      });
    }
    this.settings.onDiagnostic?.(createPayloadFreeDiagnostic({
      target: TARGET,
      operation,
      outcome: result.status === "success" ? "success" : result.error.category,
      durationMilliseconds: result.durationMilliseconds,
      retryCount: notes.retryCount,
      omittedFieldNames: notes.omittedFieldNames,
      requestIdentifier: notes.requestIdentifier,
      correlationIdentifier: context?.requestContext?.correlationIdentifier,
    }));
    return result;
  }

  /** Only a signed-in user with their own token may read a calendar (FR-005, Q2): a service identity is refused. */
  private refuseCaller(context: CallContext): void {
    const token = context.userToken;
    if (context.identity.kind !== "signed-in" || !token || token.length > MAX_TOKEN_LENGTH) throw makeFailure("unauthorised");
  }

  /** The caller holds the opt-in (F-018); a missing or opted-out state refuses the call (FR-010). */
  private refuseOptedOut(optInState: OptInState | undefined): void {
    if (optInState !== "opted_in") throw makeFailure("forbidden", { ruleId: "opted_out" });
  }

  /** Counts one request for the user, or refuses it `throttled` with the wait until their next window (NFR-002). */
  private refuseOverLimit(context: CallContext): void {
    const acquired = this.limiter.tryAcquire(context.identity.reference);
    if (!acquired.allowed) throw makeFailure("throttled", { retryAfterMilliseconds: acquired.waitMilliseconds });
  }

  /**
   * The one way a body leaves the connector (FR-020): F-002's filter keeps only the fields whose class SYS-021 may
   * receive (`general`, `general-personal`), and the names of the others go to the call's diagnostic, never their values.
   */
  private callGraphWithBody(context: CallContext, request: { method: "POST" | "PATCH"; path: string; body: ClassedBody }): Promise<GraphReply> {
    const values: Record<string, unknown> = {};
    const classes: Record<string, string> = {};
    for (const [name, field] of Object.entries(request.body)) {
      values[name] = field.value;
      classes[name] = field.dataClass;
    }
    const filtered = filterDataClassFields(values, classes, [...this.settings.approvedDataClasses], this.settings.processingLocation);
    callNotes.getStore()?.omittedFieldNames.push(...filtered.omittedFieldNames);
    return this.callGraph(context, { method: request.method, path: request.path, json: filtered.value });
  }

  /**
   * Sends one request as the user, with retries, and returns the reply; the caller decides what its status means.
   * The limiter comes before the breaker (contract order), so a held-back request never reaches Outlook. A throttled
   * or unavailable reply is thrown inside so the attempt is repeated. Every attempt sends the call's request id.
   */
  private async callGraph(context: CallContext, request: Pick<GraphRequest, "method" | "path" | "query" | "prefer" | "json">): Promise<GraphReply> {
    this.refuseOverLimit(context);
    const requestIdentifier = callNotes.getStore()?.requestIdentifier ?? randomUUID();
    return this.guarded(async () => {
      const sent = await this.client.send({
        ...request,
        token: context.userToken,
        tokenKind: "delegated",
        requestIdentifier,
        attemptTimeoutMilliseconds: this.settings.limits.attemptTimeoutMilliseconds,
      });
      const failure = failureOfReply(sent);
      if (failure?.retryable) throw failure;
      return sent;
    });
  }

  /**
   * Runs the attempts of one request (DEC-F017-05): refuses at once while the breaker is open, repeats a throttled,
   * unavailable or timed-out attempt within the call budget and never sooner than `Retry-After`, and cuts each attempt
   * off at the attempt limit. The breaker counts a request that ended unavailable or timed out; any other answer from
   * Outlook but throttled resets it. Nothing is queued or kept for later.
   */
  private async guarded<T>(attempt: () => Promise<T>): Promise<T> {
    if (!this.breaker.canPass()) throw makeFailure("unavailable");
    const limits = this.settings.limits;
    let attempts = 0;
    try {
      const value = await retryConnectorCall(() => { attempts += 1; return attempt(); }, {
        retryLimit: limits.retryLimit,
        backOffMilliseconds: limits.backOffMilliseconds,
        timeoutMilliseconds: limits.callBudgetMilliseconds,
        attemptTimeoutMilliseconds: limits.attemptTimeoutMilliseconds,
        jitter: true,
        throttledWhenRetryAfterExceedsBudget: true,
      });
      this.breaker.recordSuccess();
      return value;
    } catch (error) {
      const category = isFailure(error) ? error.category : undefined;
      if (category === "unavailable" || category === "timeout") this.breaker.recordFailure();
      else if (category !== "throttled") this.breaker.recordSuccess();
      throw error;
    } finally {
      const notes = callNotes.getStore();
      if (notes) notes.retryCount += Math.max(0, attempts - 1);
    }
  }

  /** Sends one GET and returns its body, or throws the failure the reply stands for. */
  private async get(context: CallContext, path: string, query: Record<string, string>, prefer?: string): Promise<unknown> {
    const reply = await this.callGraph(context, { method: "GET", path, query, prefer });
    const failure = failureOfReply(reply);
    if (failure) throw failure;
    return reply.body;
  }

  /** The expiry to ask for: the full subscription lifetime from now (DEC-F017-10); the service may shorten it. */
  private expiryFromNow(): string {
    return new Date(Date.now() + this.settings.subscriptionLifetimeMinutes * 60_000).toISOString();
  }

  /**
   * Checks a page's envelope against the contract and returns its entries unchecked: each entry is checked on its own,
   * so one malformed event does not cost the good ones (FR-013).
   */
  private pageOf(operationId: string, body: unknown): { entries: unknown[]; nextLink?: string; deltaLink?: string } {
    if (typeof body !== "object" || body === null || !Array.isArray((body as { value?: unknown }).value)) throw makeFailure("bad_data");
    const entries = (body as { value: unknown[] }).value;
    const envelope = checkReply(operationId, 200, { ...body, value: [] }) as { "@odata.nextLink"?: string; "@odata.deltaLink"?: string };
    return { entries, nextLink: envelope["@odata.nextLink"], deltaLink: envelope["@odata.deltaLink"] };
  }
}

/** The caller's request id when it fits `client-request-id`; otherwise a new one, so the call can still be traced. */
function requestIdentifierOf(context: CallContext | undefined): string {
  const given = context?.requestContext?.requestIdentifier;
  return typeof given === "string" && REQUEST_ID.test(given) ? given : randomUUID();
}

/** A subscription reference is the service's UUID; anything else is bad_data naming `subscriptionRef`. */
function refuseSubscriptionRef(subscriptionRef: unknown): void {
  if (typeof subscriptionRef !== "string" || !UUID.test(subscriptionRef)) throw makeFailure("bad_data", { fieldName: "subscriptionRef" });
}

/** The code of a Graph error body, when it is one the contract declares; undefined otherwise. Never the message. */
function graphErrorCodeOf(body: unknown): string | undefined {
  try {
    return (checkSchema("GraphError", body) as { error: { code: string } }).error.code;
  } catch {
    return undefined;
  }
}

/** Where a change read starts: the window and, after the first read, the delta token of the caller's change point. */
function startOfChanges(input: ReadChangesInput): { window: CheckedWindow; deltaToken?: string } {
  if (input.changePoint === null) return { window: checkedWindow(input.window) };
  const point = decodeChangePoint(input.changePoint);
  // A window given with a change point must be the point's own window.
  if (input.window !== undefined) {
    const given = isWindow(input.window) ? checkedWindow(input.window) : undefined;
    if (given?.start !== point.window.start || given?.end !== point.window.end) throw makeFailure("bad_data", { ruleId: "change_point_invalid" });
  }
  return { window: point.window, deltaToken: point.deltaToken };
}

/**
 * Sorts one delta page's entries. A removed entry is checked as one and passes the privacy skip (DEC-F017-21); any
 * other entry is checked as an event. An entry sent twice is kept once (FR-013), before the skip counts it.
 */
function sortChangeEntries(entries: readonly unknown[]): { kept: Array<GraphEvent | GraphRemovedEvent>; skippedCount: number; rejectedCount: number } {
  const wellFormed = entries.map(wellFormedChange).filter((entry): entry is GraphEvent | GraphRemovedEvent => entry !== undefined);
  const once = [...new Map(wellFormed.map((entry) => [entry.id, entry])).values()];
  const { kept, skippedCount } = skipPrivacyMarked(once);
  return { kept, skippedCount, rejectedCount: entries.length - wellFormed.length };
}

function wellFormedChange(entry: unknown): GraphEvent | GraphRemovedEvent | undefined {
  if (typeof entry === "object" && entry !== null && "@removed" in entry) {
    try {
      return checkSchema("RemovedEvent", entry) as GraphRemovedEvent;
    } catch {
      return undefined;
    }
  }
  return wellFormedEvent(entry);
}

/**
 * An event checked against the contract, with undeclared properties dropped, or undefined for a malformed one. The
 * privacy marking is left aside for the check and put back after, so an event with a missing or unknown marking is
 * well formed here and then skipped by the privacy skip, never returned (D-15).
 */
function wellFormedEvent(entry: unknown): GraphEvent | undefined {
  if (typeof entry !== "object" || entry === null) return undefined;
  const marking = (entry as { sensitivity?: unknown }).sensitivity;
  try {
    const checked = checkSchema("Event", { ...entry, sensitivity: "normal" }) as GraphEvent;
    return { ...checked, sensitivity: marking as string | undefined };
  } catch {
    return undefined;
  }
}

/**
 * Sorts one page's entries into events to return, privacy-marked ones skipped, and malformed ones rejected. An event
 * sent twice is kept once (FR-013), before the skip counts it.
 */
function sortEntries(entries: readonly unknown[]): Omit<EventPage, "nextCursor"> {
  const wellFormed = entries.map(wellFormedEvent).filter((event): event is GraphEvent => event !== undefined);
  const once = [...new Map(wellFormed.map((event) => [event.id, event])).values()];
  const { kept, skippedCount } = skipPrivacyMarked(once);
  return { events: kept.map(toCalendarEvent), skippedCount, rejectedCount: entries.length - wellFormed.length };
}

/** A window of at most 31 days with its end after its start, as ISO 8601 instants, or bad_data naming `window`. */
function checkedWindow(window: EventWindow | undefined): CheckedWindow {
  if (!isWindow(window)) throw makeFailure("bad_data", { fieldName: "window" });
  return { start: new Date(window.start).toISOString(), end: new Date(window.end).toISOString() };
}

function checkedPageSize(pageSize: number | undefined): number {
  const size = pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) throw makeFailure("bad_data", { fieldName: "pageSize" });
  return size;
}

function writeCursor(cursor: ListCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

/** Reads a cursor this connector wrote for the same window; anything else is bad_data naming `cursor`. */
function readCursor(text: string, window: CheckedWindow): ListCursor {
  const refuse = makeFailure("bad_data", { fieldName: "cursor" });
  if (typeof text !== "string" || text.length === 0 || text.length > MAX_CURSOR_LENGTH) throw refuse;
  let cursor: Partial<ListCursor>;
  try {
    cursor = JSON.parse(Buffer.from(text, "base64url").toString("utf8")) as Partial<ListCursor>;
  } catch {
    throw refuse;
  }
  const sameWindow = cursor.window?.start === window.start && cursor.window?.end === window.end;
  if (typeof cursor.skipToken !== "string" || cursor.skipToken.length === 0 || !sameWindow) throw refuse;
  return { skipToken: cursor.skipToken, window };
}
