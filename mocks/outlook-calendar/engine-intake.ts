// The calendar mock's scenario engine intake (calendar-mock.md "Scenario engine intake"; F-043 Q2 option A).
//   calendar.invite / invite      puts a new meeting in the calendar of each seeded engager among the people;
//   calendar.invite / accept      sets the responder's answer to accepted in every copy of the meeting;
//   calendar.invite / decline     the same, declined;
//   calendar.invite / reschedule  moves every copy to `details.new_at`, keeping its length;
//   calendar.end / meeting        ends every copy at the played time.
// Each change is logged for delta reads; the server then notifies the owners' subscriptions. A refusal names its reason:
//   class-above-target  an item above `general-personal` (OM-07, DEC-F017-15), checked first;
//   bad-payload         an unknown action, an invite with no subject, or a reschedule with no valid `new_at`;
//   unknown-meeting     a meeting reference the mock does not hold;
//   unknown-recipient   an invite that names no seeded engager.
import type { EngineEvent, EngineEventItem } from "../shared/engine-event";
import type { IntakeReply } from "../shared/engine-intake-registry";
import { CALENDAR_MARKING, graphLocalTime } from "../../data/synthetic/calendar-forms";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { isAboveCalendarCeiling, seededUserOfPerson } from "./access-rules";
import { instantOf, type CalendarChange, type CalendarStore, type GraphEvent } from "./calendar-store";

const DEFAULT_MEETING_MINUTES = 60;
const ATTENDING_ROLES = new Set(["organiser", "attendee"]);
const safeIdPart = (value: string): string => value.replace(/[^A-Za-z0-9-]/g, "-");

export interface CalendarIntakeResult {
  reply: IntakeReply;
  /** The changes made, for the server to notify. Empty on a refusal. */
  changes: CalendarChange[];
}

const refused = (reason: string): CalendarIntakeResult => ({ reply: { outcome: "refused", reason }, changes: [] });

function isEngager(userId: string): boolean {
  return seededUsers().some((user) => user.hubUserId === userId && user.personaKey === "engager");
}

/** The meeting one engager receives for one played invite, starting at the played time. */
function eventFor(event: EngineEvent, item: EngineEventItem, ownerUserId: string, meetingKey: string): GraphEvent {
  const organiser = event.people.find((person) => person.role === "organiser");
  const attendees = event.people.filter((person) => person.role === "attendee");
  const start = Date.parse(event.simulatedTime);
  return {
    id: `AAMkAD-ENGINE-${safeIdPart(item.itemId)}-${safeIdPart(ownerUserId).slice(-12)}`,
    subject: String(item.content.subject),
    start: { dateTime: graphLocalTime(new Date(start)), timeZone: "UTC" },
    end: { dateTime: graphLocalTime(new Date(start + DEFAULT_MEETING_MINUTES * 60_000)), timeZone: "UTC" },
    organizer: { emailAddress: { name: "SIMULATED DATA", address: organiser?.address ?? "organiser@gov-sim.example" } },
    attendees: attendees.map((person) => ({ emailAddress: { name: "SIMULATED DATA", address: person.address }, status: { response: "notResponded" } })),
    location: null,
    isOnlineMeeting: false,
    seriesMasterId: null,
    isCancelled: false,
    body: { contentType: "text", content: `${String(item.content.body ?? "")}\n\n${CALENDAR_MARKING}` },
    sensitivity: "normal",
    // Built from the meeting, not the owner, so every attendee's copy carries the same value.
    iCalUId: `SIMULATED-ICALUID-${safeIdPart(meetingKey)}`,
  };
}

function invite(event: EngineEvent, store: CalendarStore): CalendarIntakeResult {
  if (event.items.length === 0 || event.items.some((item) => typeof item.content.subject !== "string")) return refused("bad-payload");
  const owners = [...new Set(event.people
    .filter((person) => ATTENDING_ROLES.has(person.role))
    .map(seededUserOfPerson)
    .filter((userId): userId is string => userId !== undefined && isEngager(userId)))];
  if (owners.length === 0) return refused("unknown-recipient");
  const changes = event.items.flatMap((item) => {
    const meetingKey = event.references?.meeting ?? item.itemId;
    return owners.map((owner) => store.addEvent(owner, eventFor(event, item, owner, meetingKey), meetingKey));
  });
  return { reply: { outcome: "accepted" }, changes };
}

/** Applies one change to every copy of the referenced meeting. */
function changeMeeting(event: EngineEvent, store: CalendarStore, change: (held: GraphEvent) => void): CalendarIntakeResult {
  const meetingKey = event.references?.meeting;
  const copies = meetingKey ? store.copiesOf(meetingKey) : [];
  const changes = copies
    .map((copy) => store.changeEvent(copy.ownerUserId, copy.eventId, change))
    .filter((made): made is CalendarChange => made !== undefined);
  return changes.length > 0 ? { reply: { outcome: "accepted" }, changes } : refused("unknown-meeting");
}

function answer(response: "accepted" | "declined") {
  return (event: EngineEvent, store: CalendarStore): CalendarIntakeResult => {
    const addresses = new Set(event.people.filter((person) => person.role === "responder" || person.role === "attendee").map((person) => person.address.toLowerCase()));
    return changeMeeting(event, store, (held) => {
      for (const attendee of held.attendees) if (addresses.has(attendee.emailAddress.address.toLowerCase())) attendee.status = { response };
    });
  };
}

function reschedule(event: EngineEvent, store: CalendarStore): CalendarIntakeResult {
  const newAt = Date.parse(String(event.details?.new_at ?? ""));
  if (Number.isNaN(newAt)) return refused("bad-payload");
  return changeMeeting(event, store, (held) => {
    const length = instantOf(held.end.dateTime) - instantOf(held.start.dateTime);
    held.start = { dateTime: graphLocalTime(new Date(newAt)), timeZone: held.start.timeZone };
    held.end = { dateTime: graphLocalTime(new Date(newAt + length)), timeZone: held.end.timeZone };
  });
}

function endMeeting(event: EngineEvent, store: CalendarStore): CalendarIntakeResult {
  const endedAt = Date.parse(event.simulatedTime);
  return changeMeeting(event, store, (held) => {
    // A meeting ends no earlier than it starts.
    const end = Math.max(endedAt, instantOf(held.start.dateTime));
    held.end = { dateTime: graphLocalTime(new Date(end)), timeZone: held.end.timeZone };
  });
}

const INVITE_ACTIONS: Record<string, (event: EngineEvent, store: CalendarStore) => CalendarIntakeResult> = {
  invite,
  accept: answer("accepted"),
  decline: answer("declined"),
  reschedule,
};

/** Takes one `calendar.invite` or `calendar.end` event into the run's calendars, or refuses it with a reason. */
export function takeInCalendar(event: EngineEvent, store: CalendarStore): CalendarIntakeResult {
  if (event.items.some(isAboveCalendarCeiling)) return refused("class-above-target");
  if (event.eventType === "calendar.end") return event.action === "meeting" ? endMeeting(event, store) : refused("bad-payload");
  const handler = event.action ? INVITE_ACTIONS[event.action] : undefined;
  return handler ? handler(event, store) : refused("bad-payload");
}
