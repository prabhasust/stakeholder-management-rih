// F-018 T020 (FR-035, FR-037; data-model sections 2 to 5): every capture case as pack items, built by script from
// config/capture-plan.json. This file makes the record-store rows (capture items, opt-in rows, read points, rate
// records and the interactions some items point to); capture-outlook-items.ts makes the messages and meetings.
import { createHash } from "node:crypto";
import { iCalUIdOf } from "./calendar-forms";
import { addressesFor, createCaptureOutlookItems } from "./capture-outlook-items";
import {
  CAPTURE_FIRST_NUMBER, captureAccessFor, captureItemRowId, graphIdOf, internetMessageIdOf, loadCapturePlan,
  registerPersonRowId, userIdOf, type CaptureAccess, type CapturePlan, type PlannedItem, type PlannedMeeting,
} from "./capture-plan";
import {
  hubDaysBeforeT, hubRowId, makeHubRecordItem, PLACEHOLDER_CLIENT_ROLE_ID, POLICY_SETTER_ROLE_ID,
  type HubKind, type RecordPerson,
} from "./hub-records";
import { calendarOptInOf } from "./mail-calendar-forms";
import { loadRegisterInputs, type CastPerson } from "./register-items";
import { seededUsers } from "./seeded-users";
import type { PackItem } from "./types";

type Row = Record<string, unknown>;
/** A seeded user as capture needs one: the persona decides the calendar opt-in mark (F-017, DEC-F017-13). */
export type CapturePerson = RecordPerson & { personaKey: string };

const OPT_IN_DAY = -30;
const MINUTE = 60_000;
/** A meeting starts here unless the plan says otherwise (calendar-forms.ts uses the same default). */
const DEFAULT_START_MINUTE = 600;
const DEFAULT_DURATION = 60;

// F-020 (T015) reads three of this file's helpers to make capture items for the pack's own sources; they are exported, not changed.
export const sharedIdentityOf = (kind: "email" | "calendar-event", identity: string) => createHash("sha256").update(`${kind}:${identity}`).digest("hex");
const dateAt = (day: number) => hubDaysBeforeT(-day).slice(0, 10);

/** An empty column is left out of the row: the record store has no value for it, and not every column takes a null. */
const withoutEmpty = (row: Row): Row => Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null));

/**
 * A capture record: the owner is its responsible person and the only seeded user who may see it (RS-21). The pack's
 * viewer list stays the records seed's usual one, which decides nothing for a seeded user (F-006).
 */
export function ownedRecord(kind: HubKind, number: number, owner: string, access: CaptureAccess | { scope: "hub-wide"; sensitivity: "general" }, day: number, row: Row): PackItem {
  const placement = { ...access, responsiblePersonId: owner, dateOffset: day };
  return makeHubRecordItem(kind, number, { _srih_user_value: owner, ...withoutEmpty(row) }, placement, "general-personal");
}

export function accessOfOwner(owner: string, people: readonly RecordPerson[]): CaptureAccess {
  const access = captureAccessFor(owner, people);
  if (!access) throw new Error(`pack-check-failed capture-owner-without-access ${owner}`);
  return access;
}

// --- capture items ---------------------------------------------------------------------------------

function meetingOf(plan: CapturePlan, meetingId: string | undefined): PlannedMeeting | undefined {
  return plan.meetings.find((meeting) => meeting.id === meetingId);
}

function timesOf(plan: CapturePlan, item: PlannedItem): { occurredAt: string; endsAt: string | null } {
  const midnight = Date.parse(hubDaysBeforeT(-item.day));
  if (!item.meeting) return { occurredAt: new Date(midnight).toISOString(), endsAt: null };
  const detail = meetingOf(plan, item.meeting)?.detail;
  const start = midnight + (detail?.startOffsetMinutes ?? DEFAULT_START_MINUTE) * MINUTE;
  const end = start + (detail?.durationMinutes ?? DEFAULT_DURATION) * MINUTE;
  return { occurredAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString() };
}

function sourceOf(plan: CapturePlan, item: PlannedItem): { type: string; reference: string | null; identity: string | null } {
  if (item.mail) {
    const mail = plan.mail.find((candidate) => candidate.id === item.mail);
    // A message that is not planned has left the mailbox: the item keeps a reference that finds nothing.
    return { type: "email", reference: graphIdOf(plan, item.mail, item.owner), identity: mail ? sharedIdentityOf("email", internetMessageIdOf(mail)) : null };
  }
  if (item.meeting) {
    return { type: "calendar-event", reference: graphIdOf(plan, item.meeting, item.owner), identity: sharedIdentityOf("calendar-event", iCalUIdOf(item.meeting)) };
  }
  return { type: "note", reference: null, identity: null };
}

/** The source's people as the source gives them, the user first (data-model section 2.1). */
function sourcePeopleOf(plan: CapturePlan, item: PlannedItem, cast: readonly CastPerson[]) {
  const mail = plan.mail.find((candidate) => candidate.id === item.mail);
  const meeting = meetingOf(plan, item.meeting);
  const first = mail?.from ?? meeting?.organiser;
  if (first === undefined) return { people: [], notListed: 0 };
  const everyone = [first, ...(mail ? [...mail.to, ...(mail.cc ?? [])] : meeting!.attendees)];
  const addresses = addressesFor(plan, everyone, cast, (mail ?? meeting)!.addresses);
  const owner = plan.users[item.owner] ?? item.owner;
  const ordered = [...everyone].sort((left, right) => Number(right === owner) - Number(left === owner));
  const part = (personId: string) => {
    if (personId === first) return mail ? "sender" : "organiser";
    return mail ? "recipient" : "attendee";
  };
  return {
    people: ordered.map((personId) => ({
      name: cast.find((person) => person.personId === personId)?.inventedName ?? personId,
      workEmail: addresses[personId],
      part: part(personId),
      declined: false,
    })),
    notListed: 0,
  };
}

/** The values a waiting item holds; a confirmed or dismissed item holds none of them (FR-017, FR-020). */
function waitingValues(plan: CapturePlan, item: PlannedItem, cast: readonly CastPerson[]): Row {
  if (item.status !== "new") {
    return { srih_proposedmatches: null, srih_proposedsummaryandfields: null, srih_sharedidentity: null, srih_notetext: null };
  }
  const subject = plan.mail.find((mail) => mail.id === item.mail)?.subject ?? meetingOf(plan, item.meeting)?.subject;
  const types: Record<string, string | null> = { email: "email", "calendar-event": "meeting", note: null };
  const source = sourceOf(plan, item);
  const fields = {
    origin: item.origin, title: item.title ?? subject, interactionType: types[source.type], ...timesOf(plan, item),
    attachments: [], filesNotListed: 0, storedMarks: [],
  };
  return {
    srih_proposedmatches: JSON.stringify(sourcePeopleOf(plan, item, cast)),
    srih_proposedsummaryandfields: JSON.stringify(fields),
    srih_sharedidentity: source.identity,
    srih_notetext: plan.notes.find((note) => note.noteId === item.note)?.text ?? null,
  };
}

function captureItem(plan: CapturePlan, item: PlannedItem, index: number, people: readonly RecordPerson[], cast: readonly CastPerson[]): PackItem {
  const owner = userIdOf(plan, item.owner);
  const own = accessOfOwner(owner, people);
  const access = item.scope ? { ...own, scope: item.scope } : own;
  const source = sourceOf(plan, item);
  return ownedRecord("capture-item", CAPTURE_FIRST_NUMBER + index, owner, access, item.day, {
    srih_sourcetype: source.type,
    srih_sourcereference: source.reference,
    srih_status: item.status,
    _srih_interaction_value: item.interaction ? hubRowId("interaction", item.interaction) : null,
    ...waitingValues(plan, item, cast),
  });
}

function rateRecords(plan: CapturePlan, people: readonly RecordPerson[]): PackItem[] {
  return plan.items.filter((item) => item.rate).map((item, index) => {
    const owner = userIdOf(plan, item.owner);
    return ownedRecord("capture-rate", CAPTURE_FIRST_NUMBER + index, owner, accessOfOwner(owner, people), item.day, {
      srih_captureitem: captureItemRowId(plan, item.ref),
      srih_countedon: dateAt(item.day),
      srih_confirmed: item.status === "confirmed",
    });
  });
}

// --- opt-in rows and read points -------------------------------------------------------------------

interface Decision { userId: string; decision: "on" | "off"; day: number; current: boolean }

/** One "on" at T - 30 days for each user marked opted in; the plan's history user opted out and in again. */
function decisionsOf(plan: CapturePlan, people: readonly CapturePerson[]): Decision[] {
  const marks = calendarOptInOf(people);
  const historyUser = userIdOf(plan, plan.optInHistory.user);
  return [...marks].filter(([, optedIn]) => optedIn).flatMap(([userId]) => {
    if (userId !== historyUser) return [{ userId, decision: "on" as const, day: OPT_IN_DAY, current: true }];
    const { decisions } = plan.optInHistory;
    return decisions.map((entry, index) => ({ userId, ...entry, current: index === decisions.length - 1 }));
  });
}

/** The team scopes held, in name order, each with the clearance in it (data-model section 3). */
function accessTextOf(userId: string, people: readonly RecordPerson[]): string {
  const person = people.find((candidate) => candidate.hubUserId === userId)!;
  return [...person.scopes].sort().map((scope) => `${scope}:${person.clearance[scope]}`).join(",");
}

function optInRecords(plan: CapturePlan, people: readonly CapturePerson[]): PackItem[] {
  return decisionsOf(plan, people).flatMap(({ userId, decision, day, current }, index) => {
    const number = CAPTURE_FIRST_NUMBER + index;
    const row = ownedRecord("calendar-opt-in", number, userId, { scope: "hub-wide", sensitivity: "general" }, day, {
      srih_decision: decision,
      srih_decidedat: hubDaysBeforeT(-day),
      srih_recordedby: "user",
      srih_decidedunderaccess: accessTextOf(userId, people),
      statecode: current ? 0 : 1,
    });
    if (!current || decision !== "on") return [row];
    const readPoint = ownedRecord("calendar-read-point", number, userId, accessOfOwner(userId, people), day, {
      srih_optin: hubRowId("calendar-opt-in", number),
      // No `readUpTo` yet: matching has not run since the user opted in.
      srih_failedruns: 0,
    });
    return [row, readPoint];
  });
}

// --- the interactions some items point to ----------------------------------------------------------

const INTERNAL_RETAIL_PERSON = 8;

// The plan types none of these "meeting": F-019's six-week answer lists every recent government meeting, and its
// source limit must not move because capture seeded the records its confirmed items point to.

function interactionRecords(plan: CapturePlan): PackItem[] {
  return plan.interactions.flatMap((planned, index) => {
    const responsiblePersonId = userIdOf(plan, planned.responsible);
    const placement = { scope: "retail-facing", sensitivity: "general" as const, responsiblePersonId, dateOffset: planned.day };
    const source = planned.meeting
      ? {
        srih_sourcetype: "calendar-event",
        srih_sourcelink: graphIdOf(plan, planned.meeting, planned.responsible),
        srih_sharedidentity: sharedIdentityOf("calendar-event", iCalUIdOf(planned.meeting)),
      }
      : { srih_sourcetype: "synthetic" };
    const interaction = makeHubRecordItem("interaction", planned.number, {
      srih_subject: planned.subject, srih_interactiontype: planned.type, srih_occurredat: hubDaysBeforeT(-planned.day),
      srih_status: "confirmed", srih_summary: planned.summary, _srih_responsibleperson_value: responsiblePersonId, ...source,
    }, placement, "sensitive");
    // F-016's rule for a confirmed interaction: at least one internal and one external person.
    const links = [
      { person: registerPersonRowId(planned.external), role: POLICY_SETTER_ROLE_ID },
      { person: hubRowId("person", INTERNAL_RETAIL_PERSON), role: PLACEHOLDER_CLIENT_ROLE_ID },
    ].map((link, side) => makeHubRecordItem("link", CAPTURE_FIRST_NUMBER + index * 2 + side, {
      _srih_person_value: link.person, _srih_artefact_value: hubRowId("interaction", planned.number),
      srih_linktype: "attendee", _srih_role_value: link.role, srih_rolesource: "user", srih_linkdate: dateAt(planned.day),
    }, placement, "general"));
    return [interaction, ...links];
  });
}

/**
 * Every capture pack item, in a fixed order, so two builds are identical. The generator passes the seeded users and
 * the cast it has just derived; a test may pass the users alone.
 */
export function createCaptureItems(
  people: readonly CapturePerson[] = seededUsers(),
  cast: readonly CastPerson[] = loadRegisterInputs().cast,
  plan: CapturePlan = loadCapturePlan(),
): PackItem[] {
  return [
    ...createCaptureOutlookItems(plan, cast),
    ...interactionRecords(plan),
    ...plan.items.map((item, index) => captureItem(plan, item, index, people, cast)),
    ...optInRecords(plan, people),
    ...rateRecords(plan, people),
  ];
}
