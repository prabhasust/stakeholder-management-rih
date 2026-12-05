// CON-03, the Outlook calendar connector: CalendarPort over Microsoft Graph (FR-005 to FR-008, FR-013; contracts/outlook-ports.md).
// It reads the signed-in, opted-in user's own events, never a private, confidential or personal one. Every call goes:
// the common refusals (who is calling, the opt-in, then the inputs) -> the Graph request -> each event checked against
// the contract (a malformed one is rejected and counted) -> the privacy skip (a marked one is skipped and counted) ->
// the one mapping to hub names. A failure at any step becomes a ConnectorResult with a shared category.
//
// Not here yet: the change and subscription operations are stubs that refuse `unavailable` (Assumption A-T4; T029 and
// T030 build them), and retry, time-out budget, breaker, data-class filter, limiter and diagnostics come with T031 to
// T036 (A-T3). Until T036 each request sends a new request identifier.
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { checkReply, checkSchema, GraphClient } from "./graph-client";
import { toCalendarEvent, type GraphEvent } from "./mapping";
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
import { asFailure, failureOfReply, makeFailure } from "./vendor-errors";

/** The fields every event read asks for (contract `selectEvent`). `sensitivity` is read for the skip only. */
const EVENT_SELECT = "id,subject,start,end,organizer,attendees,location,isOnlineMeeting,seriesMasterId,isCancelled,body,sensitivity";
const GRAPH_ID = /^[A-Za-z0-9=+/_-]{1,512}$/;
const MAX_TOKEN_LENGTH = 8_192;
const MAX_WINDOW_MILLISECONDS = 31 * 24 * 60 * 60 * 1000;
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

  public constructor(private readonly settings: OutlookCalendarSettings) {
    this.client = new GraphClient(settings);
  }

  public async listEvents(context: CallContext, input: ListEventsInput): Promise<ConnectorResult<EventPage>> {
    return this.run("listEvents", async () => {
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
      return { ...sorted, nextCursor: nextLink === undefined ? null : writeCursor({ skipToken: this.skipTokenOf(nextLink), window }) };
    });
  }

  public async readEvent(context: CallContext, input: ReadEventInput): Promise<ConnectorResult<CalendarEvent>> {
    return this.run("readEvent", async () => {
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

  /** A stub until T029: the common refusals, then `unavailable`; nothing is sent (A-T4). */
  public async readChanges(context: CallContext, input: ReadChangesInput): Promise<ConnectorResult<ChangePage>> {
    return this.notYetBuilt("readChanges", context, input.optInState);
  }

  /** A stub until T030: the common refusals, then `unavailable`; nothing is sent (A-T4). */
  public async setUpSubscription(context: CallContext, input: { optInState?: OptInState }): Promise<ConnectorResult<SubscriptionGrant>> {
    return this.notYetBuilt("setUpSubscription", context, input.optInState);
  }

  /** A stub until T030: the common refusals, then `unavailable`; nothing is sent (A-T4). */
  public async renewSubscription(context: CallContext, input: { subscriptionRef: string; optInState?: OptInState }): Promise<ConnectorResult<SubscriptionGrant>> {
    return this.notYetBuilt("renewSubscription", context, input.optInState);
  }

  /** A stub until T030: the identity refusal (this is the opt-out step, so no opt-in), then `unavailable` (A-T4). */
  public async removeSubscription(context: CallContext, _input: { subscriptionRef: string }): Promise<ConnectorResult<RemovalResult>> {
    return this.run("removeSubscription", async () => {
      this.refuseCaller(context);
      throw makeFailure("unavailable");
    });
  }

  /** A stub until T030: refuses `unavailable` (A-T4). */
  public async answerAddressCheck(_validationToken: string): Promise<ConnectorResult<{ echo: string }>> {
    return this.run("answerAddressCheck", async () => { throw makeFailure("unavailable"); });
  }

  /** A stub until T030: refuses `unavailable` (A-T4). */
  public async takeNotification(_input: IncomingNotification): Promise<ConnectorResult<NotificationOutcome>> {
    return this.run("takeNotification", async () => { throw makeFailure("unavailable"); });
  }

  /** A stub until T036: it always reports unavailable, and sends nothing. */
  public async health(): Promise<HealthReport> {
    return { state: "unavailable", breaker: "closed" };
  }

  public capabilities(): readonly CalendarCapability[] {
    return [...CALENDAR_PORT_CAPABILITIES];
  }

  /** Runs one operation and turns what it returns or throws into a ConnectorResult. */
  private async run<T>(operation: string, step: () => Promise<T>): Promise<ConnectorResult<T>> {
    const started = performance.now();
    try {
      const value = await step();
      return createSuccessResult({ operation, value, durationMilliseconds: performance.now() - started, retryCount: 0 });
    } catch (error) {
      const failure = asFailure(error);
      return createFailureResult({
        operation,
        category: failure.category,
        durationMilliseconds: performance.now() - started,
        retryCount: 0,
        retryAfterMilliseconds: failure.retryAfterMilliseconds,
        fieldName: failure.fieldName,
        ruleId: failure.ruleId,
      });
    }
  }

  private notYetBuilt<T>(operation: string, context: CallContext, optInState: OptInState | undefined): Promise<ConnectorResult<T>> {
    return this.run(operation, async () => {
      this.refuseCaller(context);
      this.refuseOptedOut(optInState);
      throw makeFailure("unavailable");
    });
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

  /** Sends one GET and returns its body, or throws the failure the reply stands for. */
  private async get(context: CallContext, path: string, query: Record<string, string>, prefer?: string): Promise<unknown> {
    const reply = await this.client.send({
      method: "GET",
      path,
      query,
      token: context.userToken,
      tokenKind: "delegated",
      requestIdentifier: randomUUID(),
      attemptTimeoutMilliseconds: this.settings.limits.attemptTimeoutMilliseconds,
      prefer,
    });
    const failure = failureOfReply(reply);
    if (failure) throw failure;
    return reply.body;
  }

  /**
   * Checks a page's envelope against the contract and returns its entries unchecked: each entry is checked on its own,
   * so one malformed event does not cost the good ones (FR-013).
   */
  private pageOf(operationId: string, body: unknown): { entries: unknown[]; nextLink?: string } {
    if (typeof body !== "object" || body === null || !Array.isArray((body as { value?: unknown }).value)) throw makeFailure("bad_data");
    const entries = (body as { value: unknown[] }).value;
    const envelope = checkReply(operationId, 200, { ...body, value: [] }) as { "@odata.nextLink"?: string };
    return { entries, nextLink: envelope["@odata.nextLink"] };
  }

  /** Graph's skip token from a next link that points under the configured address; any other link is bad data. */
  private skipTokenOf(nextLink: string): string {
    if (!this.client.isOwnLink(nextLink)) throw makeFailure("bad_data");
    const skipToken = new URL(nextLink).searchParams.get("$skiptoken");
    if (!skipToken) throw makeFailure("bad_data");
    return skipToken;
  }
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

/** Sorts one page's entries into events to return, privacy-marked ones skipped, and malformed ones rejected. */
function sortEntries(entries: readonly unknown[]): Omit<EventPage, "nextCursor"> {
  const wellFormed = entries.map(wellFormedEvent).filter((event): event is GraphEvent => event !== undefined);
  const { kept, skippedCount } = skipPrivacyMarked(wellFormed);
  return { events: kept.map(toCalendarEvent), skippedCount, rejectedCount: entries.length - wellFormed.length };
}

/** A window of at most 31 days with its end after its start, or bad_data naming `window`. */
function checkedWindow(window: EventWindow | undefined): CheckedWindow {
  const start = Date.parse(window?.start ?? "");
  const end = Date.parse(window?.end ?? "");
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start || end - start > MAX_WINDOW_MILLISECONDS) {
    throw makeFailure("bad_data", { fieldName: "window" });
  }
  return { start: new Date(start).toISOString(), end: new Date(end).toISOString() };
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
