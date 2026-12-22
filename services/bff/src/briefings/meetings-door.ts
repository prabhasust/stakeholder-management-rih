// F-030 T027 (FR-002, FR-003, FR-006, NFR-PRV-03, SC-009; DEC-F030-06, DEC-F030-11, DEC-F030-18; contracts/briefing-bff.openapi.yaml
// `listBriefingMeetings`): briefing from the caller's own upcoming meetings. The calendar is read only when F-018's switch is on AND the
// caller's own opt-in is on; before that nothing is asked of it. F-018's switch and opt-in are used as they are and never changed here.
// The calendar gives the hub the subject, start and attendee addresses of the caller's own events. Every call here is F-017's body-free read
// (`withoutBody: true`, CR-F017-BRIEF), so the event body is never requested and never reaches the hub.
import type { CalendarEvent } from "../../../../connectors/outlook-calendar/port";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { logRefusal } from "../access/refusal-log";
import { holdsBusinessRole } from "../admin/usage-marks";
import { problemOfStoreFailure } from "../api/register-problems";
import { currentDecision } from "../capture/calendar-matching";
import { instantOf } from "../capture/inbox-items";
import type { UserCalendar } from "../outlook/calendar-gateway";
import type { RegisterReader } from "../register/register-reads";
import { notAllowed, ok, readerOf, unavailable, type BriefingDoor, type BriefingDoorCall, type BriefingDoorOutcome, type BriefingDoorServices } from "./briefing-doors";
import { PERSON_FIELDS, StoreReadFailed } from "./subject-reads";

/** Days ahead the list looks, and the most meetings it names (P-01, A-10). */
const DAYS_AHEAD = 14;
const MOST_MEETINGS = 50;
const PAGE_SIZE = 100;
const MOST_PAGES = 3;
/** The most invitees a pack is made for; the rest are left out and the pack says so (data-model section 3). */
export const MOST_INVITEES = 50;
const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

/** What the calendar may be asked: only for a caller whose own opt-in is on while the switch is on. */
type CalendarGate = { kind: "open"; calendar: UserCalendar } | { kind: "closed"; state: "switched-off" | "not-opted-in" } | { kind: "unavailable"; outcome: BriefingDoorOutcome };

/** Decides before any call: the switch first, then the caller's own opt-in (which also needs the capture right), then the calendar itself. */
export async function calendarGateOf(services: BriefingDoorServices, call: BriefingDoorCall, reader: RegisterReader, now: Date): Promise<CalendarGate> {
  // Both of F-018's switches must be on for any calendar call: the matching switch here, and the caller's own opt-in below.
  if (services.calendarMatchingSwitchedOn !== true) return { kind: "closed", state: "switched-off" };
  const decision = await currentDecision({ reader, switchedOn: true, now });
  if (decision.status === "failure") return { kind: "unavailable", outcome: { kind: "problem", problem: problemOfStoreFailure(decision, "one") } };
  if (decision.value.state !== "on") return { kind: "closed", state: "not-opted-in" };
  const calendar = services.access.calendarFor?.(call.claims, call.requestId);
  return calendar === undefined ? { kind: "unavailable", outcome: unavailable } : { kind: "open", calendar };
}

/** An event the caller may brief on: not cancelled and not yet started. */
const isUpcoming = (event: CalendarEvent, now: Date): boolean => {
  const start = instantOf(event.start);
  return !event.isCancelled && start !== undefined && start > now;
};

const startsAtOf = (event: CalendarEvent): string => (instantOf(event.start) ?? new Date(0)).toISOString();

/** GET /briefings/meetings: the caller's own meetings in the next 14 days, soonest first, at most 50. */
export const listBriefingMeetingsDoor: BriefingDoor = async (services, call): Promise<BriefingDoorOutcome> => {
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  if (!holdsBusinessRole(user.roles as never)) {
    await logRefusal(services.access, { objectId: call.claims.oid, requestId: call.requestId, action: "read", receipt: "role" });
    return notAllowed;
  }
  const now = (services.now ?? (() => new Date()))();
  const gate = await calendarGateOf(services, call, reader, now);
  if (gate.kind === "unavailable") return gate.outcome;
  if (gate.kind === "closed") return ok({ state: gate.state, meetings: [] });

  const window = { start: now.toISOString(), end: new Date(now.getTime() + DAYS_AHEAD * DAY_MILLISECONDS).toISOString() };
  const found: CalendarEvent[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MOST_PAGES; page += 1) {
    const listed = await gate.calendar.listEvents({ window, optInState: "opted_in", pageSize: PAGE_SIZE, cursor, withoutBody: true });
    if (listed.status === "failure") return unavailable;
    found.push(...listed.value.events.filter((event) => isUpcoming(event, now)));
    cursor = listed.value.nextCursor ?? undefined;
    if (cursor === undefined) break;
  }
  const meetings = found
    .sort((first, second) => startsAtOf(first).localeCompare(startsAtOf(second)) || first.eventRef.localeCompare(second.eventRef))
    .slice(0, MOST_MEETINGS)
    .map((event) => ({ eventId: event.eventRef, subject: event.subject.slice(0, 255), startsAt: startsAtOf(event) }));
  return ok({ state: "listed", meetings });
};

/** One of the caller's own events, as far as a pack needs it: the subject and the invitee addresses. */
export interface OwnMeeting { eventId: string; title: string; addresses: string[] }

/**
 * Reads the one event again as the caller. Undefined for anything that is not a meeting the caller may brief on (gone, cancelled, started,
 * private, another user's, the switch off, no opt-in): the door answers each with the same 404 and nothing more. `unavailable` means the
 * calendar or the store could not be read.
 */
export async function readOwnMeeting(
  services: BriefingDoorServices, call: BriefingDoorCall, reader: RegisterReader, now: Date, eventId: string,
): Promise<OwnMeeting | undefined | "unavailable"> {
  const gate = await calendarGateOf(services, call, reader, now);
  if (gate.kind === "closed") return undefined;
  if (gate.kind === "unavailable") return "unavailable";
  const read = await gate.calendar.readEvent({ eventRef: eventId, optInState: "opted_in", withoutBody: true });
  if (read.status === "failure") return ["not_found", "forbidden", "bad_data", "unauthorised"].includes(read.error.category) ? undefined : "unavailable";
  if (!isUpcoming(read.value, now)) return undefined;
  const addresses = [...new Set(read.value.attendees.map((attendee) => attendee.workEmail.toLowerCase()))];
  return { eventId: read.value.eventRef, title: read.value.subject, addresses };
}

const verified = (person: StoredRecord): boolean => person.verified !== false;

/**
 * The people the addresses stand for: an address matches when exactly one verified person the caller may open holds it (FR-003). An
 * address held by none, by two, or by an unverified person is left out and says nothing more. `invited` counts every address, so the
 * pack can say that some invitees are not covered.
 */
export async function matchInvitees(reader: RegisterReader, addresses: readonly string[]): Promise<{ invitees: StoredRecord[]; invited: number }> {
  if (addresses.length === 0) return { invitees: [], invited: 0 };
  const read = await reader.listIn("person", "workEmail", [...addresses], { fields: PERSON_FIELDS });
  if (!read.ok) throw new StoreReadFailed(read.failure);
  const invitees = addresses.flatMap((address) => {
    const holders = read.value.filter((row) => String(row.workEmail ?? "").toLowerCase() === address);
    return holders.length === 1 && verified(holders[0]) ? [holders[0]] : [];
  });
  return { invitees: invitees.slice(0, MOST_INVITEES), invited: addresses.length };
}

/** The invitees a seal names, read again as the caller; one the caller can no longer open simply is not there. */
export async function inviteesOfSeal(reader: RegisterReader, personIds: readonly string[]): Promise<StoredRecord[]> {
  if (personIds.length === 0) return [];
  const read = await reader.listIn("person", "id", [...personIds], { fields: PERSON_FIELDS });
  if (!read.ok) throw new StoreReadFailed(read.failure);
  const byId = new Map(read.value.map((row) => [row.id, row]));
  return personIds.flatMap((id) => byId.get(id) ?? []);
}
