// The one mapping between Graph calendar names and hub names, CON-03 (FR-007, FR-015; data-model §7).
// Every function builds a new hub value from the fields the table lists, so any other Graph field is dropped here
// and no Outlook data type leaves the connector (CF-03, T-MAP-02). The Graph `sensitivity` is read only by
// `privacyMarkingOf`, for the privacy skip, and is never put into a returned value (FR-008, DEC-F017-08).
import type { AttendeeResponse, CalendarAttendee, CalendarEvent, CalendarPerson, EventChange, SubscriptionGrant } from "./port";

interface GraphEmailAddressHolder {
  emailAddress: { name?: string; address: string };
}

export interface GraphEvent {
  id: string;
  subject: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  organizer: GraphEmailAddressHolder;
  attendees: Array<GraphEmailAddressHolder & { status: { response: string } }>;
  location?: { displayName?: string } | null;
  isOnlineMeeting: boolean;
  seriesMasterId?: string | null;
  isCancelled: boolean;
  /** Missing on a body-free read (CR-F017-BRIEF). */
  body?: { contentType: string; content: string };
  sensitivity?: string;
  iCalUId?: string | null;
}

/** A delta entry for an event that is gone: Graph sends only its id and `@removed`. */
export interface GraphRemovedEvent {
  id: string;
  "@removed": { reason: string };
}

export interface GraphSubscription {
  id: string;
  expirationDateTime: string;
}

/** The hub's privacy marking. `unknown` is a missing or unrecognised Graph value; the skip treats it as marked (P7). */
export type PrivacyMarking = "none" | "personal" | "private" | "confidential" | "unknown";

const MARKING_OF_SENSITIVITY: Record<string, PrivacyMarking> = {
  normal: "none",
  personal: "personal",
  private: "private",
  confidential: "confidential",
};

const RESPONSE_OF_GRAPH_RESPONSE: Record<string, AttendeeResponse> = {
  none: "none",
  organizer: "organiser",
  tentativelyAccepted: "tentative",
  accepted: "accepted",
  declined: "declined",
  notResponded: "not_responded",
};

/** Reads the privacy marking of an event, inside the connector only. */
export function privacyMarkingOf(event: { sensitivity?: unknown }): PrivacyMarking {
  return typeof event.sensitivity === "string" ? MARKING_OF_SENSITIVITY[event.sensitivity] ?? "unknown" : "unknown";
}

/** True for a delta entry that reports a removed event. */
export function isRemovedEntry(entry: GraphEvent | GraphRemovedEvent): entry is GraphRemovedEvent {
  return "@removed" in entry;
}

function toPerson(holder: GraphEmailAddressHolder): CalendarPerson {
  return { name: holder.emailAddress.name ?? "", workEmail: holder.emailAddress.address };
}

function toAttendee(attendee: GraphEvent["attendees"][number]): CalendarAttendee {
  // An unknown response is reported as "none" rather than failing the whole event.
  return { ...toPerson(attendee), response: RESPONSE_OF_GRAPH_RESPONSE[attendee.status.response] ?? "none" };
}

/**
 * `withoutBody` is the body-free read (CR-F017-BRIEF): the event's body is never copied, even if a server sent one, and the returned
 * `body.content` is empty. Every other caller passes nothing and gets the body as before.
 */
export function toCalendarEvent(event: GraphEvent, withoutBody = false): CalendarEvent {
  return {
    eventRef: event.id,
    subject: event.subject,
    start: { dateTime: event.start.dateTime, timeZone: event.start.timeZone },
    end: { dateTime: event.end.dateTime, timeZone: event.end.timeZone },
    organiser: toPerson(event.organizer),
    attendees: event.attendees.map(toAttendee),
    location: event.location?.displayName ?? null,
    isOnlineMeeting: event.isOnlineMeeting,
    seriesRef: event.seriesMasterId ?? null,
    isCancelled: event.isCancelled,
    body: withoutBody || event.body === undefined
      ? { format: "text", content: "" }
      : { format: event.body.contentType === "html" ? "html" : "text", content: event.body.content },
    // An empty value identifies nothing, so it is `null` like a missing one.
    sharedIdentity: event.iCalUId || null,
  };
}

/**
 * One delta entry as a change. Graph's delta does not say whether a present event is new or changed, so the caller
 * says which (`created` on a first read, `updated` after it). A removed entry carries its reference only (DEC-F017-21).
 */
export function toEventChange(entry: GraphEvent | GraphRemovedEvent, changeTypeOfPresentEvent: "created" | "updated"): EventChange {
  if (isRemovedEntry(entry)) return { changeType: "removed", eventRef: entry.id, event: null };
  return { changeType: changeTypeOfPresentEvent, eventRef: entry.id, event: toCalendarEvent(entry) };
}

/** A subscription as the caller sees it. The client state is added only on set-up, where the connector made it. */
export function toSubscriptionGrant(subscription: GraphSubscription, clientState?: string): SubscriptionGrant {
  const grant: SubscriptionGrant = { subscriptionRef: subscription.id, expiresAt: subscription.expirationDateTime };
  if (clientState !== undefined) grant.clientState = clientState;
  return grant;
}
