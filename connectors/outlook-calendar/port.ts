// CalendarPort 1.1.0: what the hub may ask the Outlook calendar connector, CON-03 (FR-005 to FR-011;
// contracts/outlook-ports.md; data-model §1 and §3). 1.1.0 adds `sharedIdentity` on an event (F-018 CR-F018-03).
// The port reads the signed-in, opted-in user's own events, reports changes since a point the caller holds, and looks
// after change subscriptions. It is stateless: the caller supplies the opt-in state, the change point and, for
// notifications, a lookup of each subscription's client state and opt-in state (ADR-F017-03). There is deliberately
// no create, change, accept, decline or delete of an event, and no parameter names a calendar.
import type { ConnectorResult } from "../shared/result";
import type { RequestContext } from "../shared/request-context";
import type { ConnectorIdentity } from "../shared/types";

/**
 * Who is calling and with which token. The same shape as CON-02's CallContext; it is declared again here because one
 * connector may not import another (`connectors-are-independent`). tests/unit/outlook-ports.test.ts keeps them equal.
 */
export interface CallContext {
  /** Must be `signed-in`; a service identity is refused before any request (Q2). */
  identity: ConnectorIdentity;
  /** The signed-in user's own delegated token, 1 to 8,192 characters. Never logged or kept. */
  userToken: string;
  /** The request identifier, sent to Outlook as `client-request-id` (FR-019). */
  requestContext: RequestContext;
}

/** The user's calendar opt-in, held by the caller (F-018). `opted_out` or missing refuses the call (FR-010). */
export type OptInState = "opted_in" | "opted_out";

/** A time window, ISO 8601: `end` after `start`, at most 31 days. */
export interface EventWindow {
  start: string;
  end: string;
}

export interface EventDateTime {
  dateTime: string;
  timeZone: string;
}

/** A person on an event: name and work email only (BRU-13). */
export interface CalendarPerson {
  name: string;
  workEmail: string;
}

export type AttendeeResponse = "none" | "accepted" | "tentative" | "declined" | "organiser" | "not_responded";

export interface CalendarAttendee extends CalendarPerson {
  response: AttendeeResponse;
}

/** One event the user may see. The privacy marking is read inside the connector to skip, and never returned (FR-008). */
export interface CalendarEvent {
  eventRef: string;
  subject: string;
  start: EventDateTime;
  end: EventDateTime;
  organiser: CalendarPerson;
  attendees: CalendarAttendee[];
  location: string | null;
  isOnlineMeeting: boolean;
  seriesRef: string | null;
  isCancelled: boolean;
  body: { format: "text" | "html"; content: string };
  /** The same for one meeting in every attendee's calendar (Graph `iCalUId`); `null` when Graph sends none. */
  sharedIdentity: string | null;
}

export interface EventPage {
  events: CalendarEvent[];
  /** Privacy-marked events left out; the caller learns only how many (Q5). */
  skippedCount: number;
  /** Malformed events left out (FR-013). */
  rejectedCount: number;
  /** Opaque, bound to the same window; `null` on the last page. */
  nextCursor: string | null;
}

/**
 * One change. A cancelled event is `updated` with `isCancelled: true`. A `removed` change carries only `eventRef` and
 * `changeType` (`event: null`) and bypasses the privacy skip, because it has no event to mark (DEC-F017-21).
 */
export interface EventChange {
  changeType: "created" | "updated" | "removed";
  eventRef: string;
  event: CalendarEvent | null;
}

export interface ChangePage {
  changes: EventChange[];
  skippedCount: number;
  rejectedCount: number;
  /** The point to read from next time; set on the last page only. */
  nextChangePoint: string | null;
  /** More pages of this read; `null` on the last page. */
  nextCursor: string | null;
}

export interface SubscriptionGrant {
  subscriptionRef: string;
  expiresAt: string;
  /** Only on set-up: 43 random base64url characters the caller keeps; the connector does not (DEC-F017-03). */
  clientState?: string;
}

export interface RemovalResult {
  removed: true;
}

/** What the caller's lookup returns for one subscription. */
export interface ExpectedSubscription {
  clientState: string;
  optInState: OptInState;
}

/** The caller's lookup: one call per distinct subscription in a notification body. `null` when it is unknown. */
export type SubscriptionLookup = (subscriptionRef: string) => Promise<ExpectedSubscription | null>;

export interface IncomingNotification {
  /** The notification body as received: at most 65,536 bytes and 1 to 100 entries, checked against the contract. */
  notification: unknown;
  lookup: SubscriptionLookup;
}

export type NotificationRefusalRule = "unknown_subscription" | "client_state_mismatch" | "opted_out";

export interface NotificationOutcome {
  /** The accepted entries: a reference to the changed event, nothing of its content (P-02). */
  items: Array<{ subscriptionRef: string; changeType: "created" | "updated" | "deleted"; eventRef: string }>;
  refusedCount: number;
  refused: Array<{ subscriptionRef: string; ruleId: NotificationRefusalRule }>;
}

/** What `health()` reports: from a TLS connect only, never a calendar read. */
export interface HealthReport {
  state: "available" | "unavailable";
  breaker: "closed" | "open";
}

export interface ListEventsInput {
  window: EventWindow;
  optInState?: OptInState;
  /** 1 to 100, 50 when left out. */
  pageSize?: number;
  cursor?: string;
  /** CR-F017-BRIEF: ask for no body. Only F-030's briefing on a meeting sets it; the returned `body.content` is then empty. */
  withoutBody?: boolean;
}

export interface ReadEventInput {
  eventRef: string;
  optInState?: OptInState;
  /** CR-F017-BRIEF: as in `ListEventsInput`. */
  withoutBody?: boolean;
}

export interface ReadChangesInput {
  /** Needed on the first read (`changePoint: null`); must match the window inside a later change point. */
  window?: EventWindow;
  /** `null` for the first read; otherwise the `nextChangePoint` of the previous read. */
  changePoint: string | null;
  optInState?: OptInState;
  cursor?: string;
}

/** The operation names a caller may use, in the order of the port contract. */
export const CALENDAR_PORT_CAPABILITIES = [
  "listEvents", "readEvent", "readChanges", "setUpSubscription", "renewSubscription", "removeSubscription",
  "answerAddressCheck", "takeNotification", "health", "capabilities",
] as const;
export type CalendarCapability = (typeof CALENDAR_PORT_CAPABILITIES)[number];

export interface CalendarPort {
  listEvents(context: CallContext, input: ListEventsInput): Promise<ConnectorResult<EventPage>>;
  /** A privacy-marked event is `not_found`, the same as a missing one or another user's (Q5, P-01). */
  readEvent(context: CallContext, input: ReadEventInput): Promise<ConnectorResult<CalendarEvent>>;
  readChanges(context: CallContext, input: ReadChangesInput): Promise<ConnectorResult<ChangePage>>;
  setUpSubscription(context: CallContext, input: { optInState?: OptInState }): Promise<ConnectorResult<SubscriptionGrant>>;
  renewSubscription(context: CallContext, input: { subscriptionRef: string; optInState?: OptInState }): Promise<ConnectorResult<SubscriptionGrant>>;
  /** The opt-out step: takes no opt-in state, and never reports `removed` after a failure (P-06). */
  removeSubscription(context: CallContext, input: { subscriptionRef: string }): Promise<ConnectorResult<RemovalResult>>;
  /** Echoes the calendar service's validation token, for the receiving route to send back as text/plain with 200. */
  answerAddressCheck(validationToken: string): Promise<ConnectorResult<{ echo: string }>>;
  /** Checks each entry of a notification body on its own against the caller's lookup (DEC-F017-22). */
  takeNotification(input: IncomingNotification): Promise<ConnectorResult<NotificationOutcome>>;
  health(): Promise<HealthReport>;
  capabilities(): readonly CalendarCapability[];
}
