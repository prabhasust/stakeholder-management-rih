// F-017 (CR-F017-01, ADR-F017-04): the calendar half of the Outlook seed derivation. It holds what a calendar item adds
// to its pack form (`outlook`), and turns a routed meeting into one SYS-021 seed record per owner, in Graph v1.0 event
// form (FR-031, FR-032). The mail half is mail-forms.ts; what both share is outlook-seed-common.ts.
import {
  commonRecordFields, GRAPH_ID_PREFIX, instantOf, ownersOf, personIdsOf, plantOf, recipient, recordIdOf, stableNumber,
  type OutlookSeedContext, type OutlookSeedRecord,
} from "./outlook-seed-common";
import type { PackItem } from "./types";

export const CALENDAR_MARKING = "SIMULATED DATA";

export type AttendeeResponse = "none" | "accepted" | "tentative" | "declined" | "organiser" | "not_responded";
export type PrivacyMarking = "none" | "personal" | "private" | "confidential";

/** What a calendar item adds to its pack form under `outlook`. */
export interface CalendarDetail {
  startOffsetMinutes: number;
  durationMinutes: number;
  location: string | null;
  isOnlineMeeting: boolean;
  seriesKey: string | null;
  isCancelled: boolean;
  privacyMarking: PrivacyMarking;
  rescheduledFromOffsetMinutes: number | null;
  /** Each attendee's response; an attendee not named here has accepted. */
  responses: Record<string, AttendeeResponse>;
  /** F-018: the address of a person, where it is not the plain cast address. */
  addresses?: Record<string, string>;
}

/** The detail an item gets for each field it does not set. */
function fullCalendarDetail(detail: Partial<CalendarDetail>): CalendarDetail {
  return {
    startOffsetMinutes: 600, durationMinutes: 60, location: "Meeting room 2 (simulated)", isOnlineMeeting: false, seriesKey: null,
    isCancelled: false, privacyMarking: "none", rescheduledFromOffsetMinutes: null, responses: {}, ...detail,
  };
}

/** The pack form of an added meeting. */
export function calendarForm(subject: string, organiser: string, attendees: string[], body: string, detail: Partial<CalendarDetail>): Record<string, unknown> {
  return { subject, organiser, attendees, body, outlook: fullCalendarDetail(detail) };
}

/** The item's `outlook` detail, or the defaults for an SRC item or a plant, at a stable time of day. */
export function calendarDetailOf(item: PackItem): CalendarDetail {
  const given = item.mockSeedForm.outlook as CalendarDetail | undefined;
  if (given) return given;
  return fullCalendarDetail({ startOffsetMinutes: 540 + 60 * (stableNumber(item.itemId) % 6) });
}

/** The organiser and attendees of a calendar item; an access plant gets EVO-001 and one government person. */
function meetingPeopleOf(item: PackItem): { organiser: string; attendees: string[] } {
  const form = item.mockSeedForm;
  if (typeof form.organiser === "string") return { organiser: form.organiser, attendees: personIdsOf(form.attendees) };
  return { organiser: "EVO-001", attendees: ["GOV-001"] };
}

/** Graph's `iCalUId` in the simulation: the same in every copy of one meeting, different for each occurrence. */
export const iCalUIdOf = (itemId: string): string => `SIM-ICAL-${itemId}`;

/** Graph's date-time without a zone letter, with the zone given beside it (DateTimeTimeZone). */
export function graphLocalTime(instant: Date): string {
  return `${instant.toISOString().slice(0, 19)}.0000000`;
}

const GRAPH_SENSITIVITY: Record<PrivacyMarking, string> = { none: "normal", personal: "personal", private: "private", confidential: "confidential" };
const GRAPH_RESPONSE: Record<AttendeeResponse, string> = {
  none: "none", accepted: "accepted", tentative: "tentativelyAccepted", declined: "declined", organiser: "organizer", not_responded: "notResponded",
};

/**
 * The SYS-021 seed records of one meeting: one copy per Evoenergy person on it who has a seeded hub user. An injection
 * trap is not carried as a calendar record's plant, as before the split.
 */
export function calendarSeedRecords(item: PackItem, context: OutlookSeedContext): OutlookSeedRecord[] {
  const detail = calendarDetailOf(item);
  const { organiser, attendees } = meetingPeopleOf(item);
  const subject = String(item.mockSeedForm.subject ?? item.mockSeedForm.title ?? "");
  const body = String(item.mockSeedForm.body ?? "");
  const start = instantOf(context, item.dateOffsetDays, detail.startOffsetMinutes);
  const end = new Date(start.getTime() + detail.durationMinutes * 60_000);
  const responseOf = (personId: string): AttendeeResponse => detail.responses[personId] ?? "accepted";
  const plant = plantOf(item, context);
  const graphRecipient = (personId: string) => recipient(context, personId, detail.addresses?.[personId]);
  return ownersOf([organiser, ...attendees], context).map((owner) => {
    const recordId = recordIdOf(item.itemId, owner.personId);
    return {
      ...commonRecordFields(item, recordId, owner.userId),
      ...(plant && plant.kind !== "injection-trap" ? { plant } : {}),
      mockSeedForm: {
        subject,
        organiser,
        attendees: attendees.map((personId) => ({ personId, response: responseOf(personId) })),
        body,
        simulatedMarking: CALENDAR_MARKING,
        startOffsetMinutes: detail.startOffsetMinutes,
        durationMinutes: detail.durationMinutes,
        location: detail.location,
        isOnlineMeeting: detail.isOnlineMeeting,
        seriesKey: detail.seriesKey,
        isCancelled: detail.isCancelled,
        privacyMarking: detail.privacyMarking,
        rescheduledFromOffsetMinutes: detail.rescheduledFromOffsetMinutes,
      },
      realInterfaceForm: {
        id: `${GRAPH_ID_PREFIX}${recordId}`,
        subject,
        start: { dateTime: graphLocalTime(start), timeZone: "UTC" },
        end: { dateTime: graphLocalTime(end), timeZone: "UTC" },
        organizer: graphRecipient(organiser),
        attendees: attendees.map((personId) => ({ ...graphRecipient(personId), status: { response: GRAPH_RESPONSE[responseOf(personId)] } })),
        location: detail.location === null ? null : { displayName: detail.location },
        isOnlineMeeting: detail.isOnlineMeeting,
        seriesMasterId: detail.seriesKey === null ? null : `${GRAPH_ID_PREFIX}SERIES-${detail.seriesKey}-U${owner.personId.slice(4)}`,
        isCancelled: detail.isCancelled,
        body: { contentType: "text", content: `${body}\n\n${CALENDAR_MARKING}` },
        sensitivity: GRAPH_SENSITIVITY[detail.privacyMarking],
        // F-018 (CR-F018-03): one value per meeting or occurrence, the same in every attendee's copy.
        iCalUId: iCalUIdOf(item.itemId),
      },
    };
  });
}
