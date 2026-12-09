// One run's calendars, built from the sys-021 seed (calendar-mock.md "State per run"). Each seeded hub user has a
// calendar of the event copies they own; an event is found only in its owner's calendar (OM-01). Every change is
// appended to a change log, from which delta reads are answered. Times are moved by the run's start time minus the
// pack's anchor T (SYN-TIM-01).
import type { MockSeed } from "../shared/seed-loader";
import { graphLocalTime } from "../../data/synthetic/calendar-forms";
import { packAnchor } from "../outlook-mail/mailbox-store";

export interface GraphEventAttendee {
  emailAddress: { name?: string; address: string };
  status: { response: string };
}

/** A Graph event as the mock holds it: the seed's real-interface form, with times moved. */
export interface GraphEvent {
  id: string;
  subject: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  organizer: { emailAddress: { name?: string; address: string } };
  attendees: GraphEventAttendee[];
  location: { displayName?: string } | null;
  isOnlineMeeting: boolean;
  seriesMasterId: string | null;
  isCancelled: boolean;
  body: { contentType: string; content: string };
  sensitivity: string;
  /** The same in every attendee's copy of one meeting (F-018 CR-F018-03). The seed holds it from pack 2.15.0. */
  iCalUId?: string;
}

export type ChangeType = "created" | "updated" | "deleted";

export interface CalendarChange {
  sequence: number;
  ownerUserId: string;
  eventId: string;
  changeType: ChangeType;
}

interface SeedEventRecord {
  itemId: string;
  ownerUserId: string;
  mockSeedForm: Record<string, unknown>;
  realInterfaceForm: Record<string, unknown>;
}

/** The instant of a Graph date-time written in UTC without a zone letter. */
export function instantOf(dateTime: string): number {
  return Date.parse(`${dateTime.slice(0, 19)}Z`);
}

function shifted(value: { dateTime: string; timeZone: string }, shiftMilliseconds: number): { dateTime: string; timeZone: string } {
  return { dateTime: graphLocalTime(new Date(instantOf(value.dateTime) + shiftMilliseconds)), timeZone: value.timeZone };
}

const isFaultFixture = (record: SeedEventRecord): boolean => typeof record.mockSeedForm.faultFixtureId === "string";
const packItemIdOf = (recordId: string): string => recordId.replace(/-U\d{3}$/, "");

export class CalendarStore {
  public readonly seedPackVersion: string;
  public readonly changes: CalendarChange[] = [];
  private readonly calendars = new Map<string, Map<string, GraphEvent>>();
  /** A meeting key (the pack item id, or the engine's meeting reference) → the copies of that meeting. */
  private readonly meetings = new Map<string, Array<{ ownerUserId: string; eventId: string }>>();

  public constructor(seed: MockSeed, simulationNow: Date) {
    this.seedPackVersion = seed.packVersion ?? "";
    const shift = simulationNow.getTime() - packAnchor();
    for (const record of ((seed.records ?? []) as SeedEventRecord[]).filter((candidate) => !isFaultFixture(candidate))) {
      const event = structuredClone(record.realInterfaceForm) as unknown as GraphEvent;
      event.start = shifted(event.start, shift);
      event.end = shifted(event.end, shift);
      this.put(record.ownerUserId, event, packItemIdOf(record.itemId));
    }
  }

  /** Holds an event; the seed's events are not logged as changes, so a first delta read starts from them. */
  private put(ownerUserId: string, event: GraphEvent, meetingKey: string): void {
    const calendar = this.calendars.get(ownerUserId) ?? new Map<string, GraphEvent>();
    calendar.set(event.id, event);
    this.calendars.set(ownerUserId, calendar);
    const copies = this.meetings.get(meetingKey) ?? [];
    copies.push({ ownerUserId, eventId: event.id });
    this.meetings.set(meetingKey, copies);
  }

  private log(ownerUserId: string, eventId: string, changeType: ChangeType): CalendarChange {
    const change = { sequence: this.changes.length + 1, ownerUserId, eventId, changeType };
    this.changes.push(change);
    return change;
  }

  /** Adds an event the scenario engine played, and logs it. */
  public addEvent(ownerUserId: string, event: GraphEvent, meetingKey: string): CalendarChange {
    this.put(ownerUserId, event, meetingKey);
    return this.log(ownerUserId, event.id, "created");
  }

  /** Changes one held event in place, and logs it. Undefined when the owner holds no such event. */
  public changeEvent(ownerUserId: string, eventId: string, change: (event: GraphEvent) => void): CalendarChange | undefined {
    const event = this.calendars.get(ownerUserId)?.get(eventId);
    if (!event) return undefined;
    change(event);
    return this.log(ownerUserId, eventId, "updated");
  }

  /** Deletes the owner's copy (a person deleting it in Outlook, DEC-F017-21), and logs it. */
  public removeEvent(ownerUserId: string, eventId: string): CalendarChange | undefined {
    const calendar = this.calendars.get(ownerUserId);
    if (!calendar?.delete(eventId)) return undefined;
    return this.log(ownerUserId, eventId, "deleted");
  }

  /** The copies of a meeting, by its key. */
  public copiesOf(meetingKey: string): Array<{ ownerUserId: string; eventId: string }> {
    return [...(this.meetings.get(meetingKey) ?? [])];
  }

  /** The event with this id in this user's calendar only; another user's event is not found (OM-01). */
  public find(ownerUserId: string, eventId: string): GraphEvent | undefined {
    return this.calendars.get(ownerUserId)?.get(eventId);
  }

  /** The owner's events that overlap a window, earliest first. */
  public inWindow(ownerUserId: string, startMilliseconds: number, endMilliseconds: number): GraphEvent[] {
    return [...(this.calendars.get(ownerUserId)?.values() ?? [])]
      .filter((event) => instantOf(event.start.dateTime) < endMilliseconds && instantOf(event.end.dateTime) > startMilliseconds)
      .sort((left, right) => instantOf(left.start.dateTime) - instantOf(right.start.dateTime) || left.id.localeCompare(right.id));
  }

  /** Copies of one user's events, for tests. */
  public eventsOf(ownerUserId: string): GraphEvent[] {
    return [...(this.calendars.get(ownerUserId)?.values() ?? [])].map((event) => structuredClone(event));
  }

  public counts(): { calendarCount: number; eventCount: number } {
    let eventCount = 0;
    for (const calendar of this.calendars.values()) eventCount += calendar.size;
    return { calendarCount: this.calendars.size, eventCount };
  }
}
