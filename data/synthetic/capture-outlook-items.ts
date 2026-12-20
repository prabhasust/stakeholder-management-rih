// F-018 T020 (FR-035, FR-037): the planned capture messages and meetings as pack items. The Outlook derivation
// (mail-forms.ts, calendar-forms.ts) then gives each Evoenergy person on one their own copy in sys-002 or sys-021.
import { calendarForm } from "./calendar-forms";
import { internetMessageIdOf, type CapturePlan, type PlannedAttachment, type PlannedMail, type PlannedMeeting } from "./capture-plan";
import { mailDetail, mailForm, type OutlookAttachmentDetail } from "./mail-forms";
import { CALENDAR_TARGET, MAIL_TARGET, addressOf } from "./outlook-seed-common";
import { workEmailOf, type CastPerson } from "./register-items";
import { addSimulatedMarking } from "./simulated-markings";
import type { PackItem } from "./types";

function packItem(itemId: string, kind: "email" | "meeting" | "document", target: string, day: number, scope: string, form: Record<string, unknown>): PackItem {
  const marked = addSimulatedMarking(kind, form);
  return {
    itemId, kind, scope, sensitivity: "general", dataClass: "general",
    realInterfaceForm: marked, mockSeedForm: marked,
    simulatedMarking: true, sentiment: null, rebasingRuleId: "rebasing-t", dateOffsetDays: day,
    seedTargets: [target], permittedViewers: ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"],
  };
}

/**
 * The address each person on a planned source writes from: the message's own override first, then an Evoenergy user's
 * directory address, then a government person's work email in the register. The few people the plan names as unknown
 * keep the plain cast address, which no register record holds.
 */
export function addressesFor(plan: CapturePlan, people: readonly string[], cast: readonly CastPerson[], override: Record<string, string> = {}): Record<string, string> {
  const addressFor = (personId: string): string => {
    if (override[personId]) return override[personId];
    if (personId.startsWith("EVO-")) return plan.directoryMail[personId];
    if (plan.peopleWritingFromAnUnknownAddress.includes(personId)) return addressOf(personId);
    const person = cast.find((candidate) => candidate.personId === personId);
    if (!person) throw new Error(`pack-check-failed capture-unknown-person ${personId}`);
    return workEmailOf(person.inventedName);
  };
  return Object.fromEntries(people.map((personId) => [personId, addressFor(personId)]));
}

/** The text of a type-7 letter, which is both a pack document and the file the email carries. */
const letterText = (mail: PlannedMail) => `${mail.subject}. This letter confirms the arrangements discussed by both offices.\n\nSIMULATED DATA`;

function attachmentDetail(mail: PlannedMail, attachment: PlannedAttachment): OutlookAttachmentDetail {
  const isFile = attachment.kind === "file";
  const readable = isFile && attachment.declaredSizeBytes === undefined;
  return {
    name: attachment.name,
    kind: attachment.kind,
    mediaType: isFile ? attachment.mediaType ?? "text/plain" : null,
    isInline: attachment.isInline ?? false,
    contentItemId: attachment.letter ?? null,
    ...(readable ? { content: attachment.letter ? letterText(mail) : attachment.content ?? "" } : {}),
    ...(attachment.declaredSizeBytes === undefined ? {} : { declaredSizeBytes: attachment.declaredSizeBytes }),
  };
}

function mailItem(plan: CapturePlan, mail: PlannedMail, cast: readonly CastPerson[]): PackItem {
  const cc = mail.cc ?? [];
  const attachments = (mail.attachments ?? []).map((attachment) => attachmentDetail(mail, attachment));
  const detail = {
    ...mailDetail(mail.type, mail.sameMessageAs ?? mail.id, mail.minute, cc, attachments),
    addresses: addressesFor(plan, [mail.from, ...mail.to, ...cc], cast, mail.addresses),
    internetMessageId: internetMessageIdOf(mail),
  };
  return packItem(mail.id, "email", MAIL_TARGET, mail.day, mail.scope, mailForm(mail.subject, mail.from, mail.to, mail.body, detail));
}

function meetingItem(plan: CapturePlan, meeting: PlannedMeeting, cast: readonly CastPerson[]): PackItem {
  const addresses = addressesFor(plan, [meeting.organiser, ...meeting.attendees], cast, meeting.addresses);
  const form = calendarForm(meeting.subject, meeting.organiser, meeting.attendees, meeting.body, { ...meeting.detail, addresses });
  return packItem(meeting.id, "meeting", CALENDAR_TARGET, meeting.day, meeting.scope ?? "network", form);
}

/** The letters first (a document gives no mail record of its own), then the messages, then the meetings. */
export function createCaptureOutlookItems(plan: CapturePlan, cast: readonly CastPerson[]): PackItem[] {
  const letters = plan.mail.flatMap((mail) => (mail.attachments ?? []).filter((attachment) => attachment.letter).map((attachment) =>
    packItem(attachment.letter!, "document", MAIL_TARGET, mail.day, mail.scope, { title: mail.subject, body: letterText(mail), contentType: 7 })));
  return [
    ...letters,
    ...plan.mail.map((mail) => mailItem(plan, mail, cast)),
    ...plan.meetings.map((meeting) => meetingItem(plan, meeting, cast)),
  ];
}
