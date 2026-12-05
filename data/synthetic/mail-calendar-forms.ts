// F-017 (CR-F017-01, ADR-F017-04): the mail (SYS-002) and calendar (SYS-021) parts of the pack and their seeds.
// It does four things, in the order the generator calls them:
//   1. caps the class of every mail and calendar item (DEC-F017-15, FR-039);
//   2. adds the mail and calendar items the minimum counts need (data-model §8, FR-034);
//   3. turns each routed item into one seed record per owner, in Graph v1.0 form (FR-031, FR-032);
//   4. checks that a seed is exactly that derivation (used by reconcileSeedWithPack).
// Owners come from the fixed `castToHubUser` map in data/synthetic/config/pack.json: an Evoenergy cast person in a
// message or meeting stands for one seeded hub user, whose mailbox or calendar holds a copy (FR-032 assumption).
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { addSimulatedMarking } from "./simulated-markings";
import type { PackItem, SyntheticPerson } from "./types";

export const MAIL_TARGET = "SYS-002";
export const CALENDAR_TARGET = "SYS-021";
export const MAIL_FOOTER = "SIMULATED DATA – NOT A REAL COMMUNICATION";
export const CALENDAR_MARKING = "SIMULATED DATA";

/** The two addresses a simulated person may have (SYN-SAF-02): Evoenergy people and government people. */
const EVO_DOMAIN = "evo-sim.example";
const GOV_DOMAIN = "gov-sim.example";

/** Microsoft Graph's own id style is opaque; the mock's ids only need to be stable and allowed by GraphId. */
const GRAPH_ID_PREFIX = "AAMkAD-";

export type MailContentType = 1 | 2 | 22 | 23;
export type AttachmentKind = "file" | "attached_item" | "link";
export type AttendeeResponse = "none" | "accepted" | "tentative" | "declined" | "organiser" | "not_responded";
export type PrivacyMarking = "none" | "personal" | "private" | "confidential";

/** One attachment as the pack holds it. A file carries its text; an attached item or a link carries none (Q6). */
export interface OutlookAttachmentDetail {
  name: string;
  kind: AttachmentKind;
  mediaType: string | null;
  isInline: boolean;
  /** The pack document whose content a file carries (a type-7 letter), or null. */
  contentItemId: string | null;
  /** The text of a file attachment; absent for an attached item or a link. */
  content?: string;
}

/** What a mail item adds to its pack form under `outlook`. An item without it gets the defaults of `mailDetailOf`. */
export interface MailDetail {
  contentType: MailContentType;
  cc: string[];
  conversationKey: string;
  receivedOffsetMinutes: number;
  attachments: OutlookAttachmentDetail[];
}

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
}

/** A plant a seed record carries (mail and calendar seed schemas, `plant`). */
export interface OutlookPlant {
  kind: "access-plant" | "canary" | "injection-trap";
  id: string;
  hiddenFromUserId?: string;
}

/** Everything the derivation needs that is not on the pack item itself. */
export interface OutlookSeedContext {
  calendarAnchorT: string;
  persons: readonly Pick<SyntheticPerson, "personId" | "inventedName" | "personKind">[];
  /** Evoenergy cast person id → seeded hub user id (config pack.json `outlook.castToHubUser`). */
  castToHubUser: Readonly<Record<string, string>>;
  /** Canary and trap ids by the pack item they sit in. */
  canaryIds: ReadonlyMap<string, string>;
  trapIds: ReadonlyMap<string, string>;
}

/** A seed record of sys-002 or sys-021 (the record shape of both seed schemas). */
export interface OutlookSeedRecord {
  itemId: string;
  ownerUserId: string;
  scope: string;
  sensitivity: string;
  dataClass: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  dateOffset: number;
  rebasingRuleId: string;
  simulatedMarking: true;
  sentiment: null;
  plant?: OutlookPlant;
  mockSeedForm: Record<string, unknown>;
  realInterfaceForm: Record<string, unknown>;
}

// --- 1. class caps (DEC-F017-15) -----------------------------------------------------------------------------------

const MAIL_SENSITIVITY_CAP: Record<string, PackItem["sensitivity"]> = { general: "general", sensitive: "sensitive", restricted: "sensitive" };
const MAIL_CLASSES = new Set(["general", "general-personal", "sensitive"]);

/** A mail item keeps a class mail may hold; anything higher becomes `sensitive`. */
function cappedMailClass(dataClass: PackItem["dataClass"]): PackItem["dataClass"] {
  if (MAIL_CLASSES.has(dataClass ?? "general")) return dataClass;
  return "sensitive";
}

/** A calendar item keeps `general`; anything else becomes `general-personal`. */
function cappedCalendarClass(dataClass: PackItem["dataClass"]): PackItem["dataClass"] {
  if (dataClass === "general") return "general";
  return "general-personal";
}

/**
 * Caps every mail item at `sensitive` and every calendar item at `general` sensitivity and `general-personal` class
 * (DEC-F017-15). A canary must stay in a ring-fenced item (PL-CANARIES-RESTRICTED-OR-RETAIL), so a canary item whose
 * restriction the cap removes moves to Retail-facing (A-08). Runs after the plants are placed, so no plant moves.
 * An item that goes to mail or calendar and also to another target stops the generator: capping it would lower its
 * sensitivity in the other target's seed too (mid-build decision 3).
 */
export function applyOutlookClassCaps(items: readonly PackItem[], canaryItemIds: ReadonlySet<string>): PackItem[] {
  return items.map((item) => {
    const isMail = item.seedTargets.includes(MAIL_TARGET);
    const isCalendar = item.seedTargets.includes(CALENDAR_TARGET);
    if (!isMail && !isCalendar) return item;
    const otherTargets = item.seedTargets.filter((target) => target !== MAIL_TARGET && target !== CALENDAR_TARGET);
    if (otherTargets.length > 0) {
      throw new Error(`Item ${item.itemId} goes to mail or calendar and also to ${otherTargets.join(", ")}; the class caps would change that target's seed.`);
    }
    const sensitivity = isMail ? MAIL_SENSITIVITY_CAP[item.sensitivity] : "general";
    const dataClass = isMail ? cappedMailClass(item.dataClass) : cappedCalendarClass(item.dataClass);
    const lostRestriction = item.sensitivity === "restricted" && sensitivity !== "restricted";
    const scope = lostRestriction && canaryItemIds.has(item.itemId) ? "retail-facing" : item.scope;
    return { ...item, sensitivity, dataClass, scope };
  });
}

// --- 2. the added items (data-model §8) ----------------------------------------------------------------------------

/** What every added item shares: the R2/R3 routing, the pack's usual viewers and the T timeline. */
function addedItem(itemId: string, kind: "email" | "meeting" | "document", seedTarget: string, dateOffsetDays: number, form: Record<string, unknown>, scope = "network"): PackItem {
  const marked = addSimulatedMarking(kind, form);
  return {
    itemId,
    kind,
    scope,
    sensitivity: "general",
    dataClass: "general",
    realInterfaceForm: marked,
    mockSeedForm: marked,
    simulatedMarking: true,
    sentiment: null,
    rebasingRuleId: "rebasing-t",
    dateOffsetDays,
    seedTargets: [seedTarget],
    permittedViewers: ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"],
  };
}

function mailForm(subject: string, from: string, to: string[], body: string, detail: MailDetail): Record<string, unknown> {
  return { subject, from, to, body, outlook: detail };
}

function mailDetail(contentType: MailContentType, conversationKey: string, receivedOffsetMinutes: number, cc: string[] = [], attachments: OutlookAttachmentDetail[] = []): MailDetail {
  return { contentType, cc, conversationKey, receivedOffsetMinutes, attachments };
}

function calendarForm(subject: string, organiser: string, attendees: string[], body: string, detail: Partial<CalendarDetail>): Record<string, unknown> {
  const full: CalendarDetail = {
    startOffsetMinutes: 600, durationMinutes: 60, location: "Meeting room 2 (simulated)", isOnlineMeeting: false, seriesKey: null,
    isCancelled: false, privacyMarking: "none", rescheduledFromOffsetMinutes: null, responses: {}, ...detail,
  };
  return { subject, organiser, attendees, body, outlook: full };
}

/** A small picture with the marking written in it, so even the inline image carries "SIMULATED DATA" (SIM-PRN-08). */
const INLINE_IMAGE = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"160\" height=\"20\"><text x=\"2\" y=\"14\">SIMULATED DATA</text></svg>";

/**
 * The mail and calendar items the minimum counts need and the routed SRC items do not give (data-model §8). They go
 * last in the pack, so no earlier answer-key position, question or writing run changes. All people are cast people.
 */
export function createOutlookPackItems(): PackItem[] {
  const letterBody = "Formal letter on the network capacity staging plan. This letter confirms the meeting arrangements agreed by both offices.";
  const letter = addedItem("MAIL-LETTER-DOC-001", "document", MAIL_TARGET, -4, { title: "Letter on network capacity staging", body: letterBody, contentType: 7 });
  const letterText = `${letterBody}\n\nSIMULATED DATA`;
  const mail = [
    addedItem("MAIL-THREAD-001", "email", MAIL_TARGET, -3, mailForm("Connection timing for the depot", "GOV-005", ["EVO-001"], "Could you confirm the connection timing for the depot charging load?", mailDetail(2, "MAIL-THREAD", -600))),
    addedItem("MAIL-THREAD-002", "email", MAIL_TARGET, -2, mailForm("RE: Connection timing for the depot", "EVO-001", ["GOV-005"], "Thanks for the question. The connection timing is set out in the staging plan.", mailDetail(2, "MAIL-THREAD", -540))),
    addedItem("MAIL-OOO-001", "email", MAIL_TARGET, -2, mailForm("Automatic reply: Quarterly coordination touchpoint", "GOV-006", ["EVO-002"], "I am out of the office this week and will reply on my return.", mailDetail(22, "MAIL-OOO", -480))),
    addedItem("MAIL-INTERNAL-001", "email", MAIL_TARGET, -1, mailForm("Room booking for the team planning day", "EVO-009", ["EVO-001"], "The room for the team planning day is booked. No stakeholder is involved.", mailDetail(23, "MAIL-INTERNAL", -420, ["EVO-003"]))),
    addedItem("MAIL-LETTER-001", "email", MAIL_TARGET, -4, mailForm("Letter on network capacity staging", "GOV-007", ["EVO-001"], "Please find the formal letter attached, with a diagram and links for reference.", mailDetail(1, "MAIL-LETTER", -360, [], [
      { name: "letter-network-capacity-staging.txt", kind: "file", mediaType: "text/plain", isInline: false, contentItemId: letter.itemId, content: letterText },
      { name: "diagram.svg", kind: "file", mediaType: "image/svg+xml", isInline: true, contentItemId: null, content: INLINE_IMAGE },
      { name: "Earlier message on staging", kind: "attached_item", mediaType: null, isInline: false, contentItemId: null },
      { name: "Staging plan (shared link)", kind: "link", mediaType: null, isInline: false, contentItemId: null },
    ])), "retail-facing"),
  ];
  const calendar = [
    // Every pack item is dated on or before T (F-048's pack contract), so the added events are in the past weeks.
    addedItem("CAL-PRIVATE-001", "meeting", CALENDAR_TARGET, -1, calendarForm("Private appointment", "EVO-001", ["GOV-008"], "A private appointment.", { privacyMarking: "private" })),
    addedItem("CAL-CONFIDENTIAL-001", "meeting", CALENDAR_TARGET, -2, calendarForm("Confidential discussion", "EVO-001", ["GOV-009"], "A confidential discussion.", { privacyMarking: "confidential" })),
    addedItem("CAL-PERSONAL-001", "meeting", CALENDAR_TARGET, -3, calendarForm("Personal appointment", "EVO-001", [], "A personal appointment.", { privacyMarking: "personal" })),
    addedItem("CAL-SERIES-001", "meeting", CALENDAR_TARGET, -21, calendarForm("Fortnightly working group", "EVO-001", ["GOV-010"], "Fortnightly working group, first occurrence.", { seriesKey: "CAL-SERIES" })),
    addedItem("CAL-SERIES-002", "meeting", CALENDAR_TARGET, -7, calendarForm("Fortnightly working group", "EVO-001", ["GOV-010"], "Fortnightly working group, moved occurrence.", { seriesKey: "CAL-SERIES", startOffsetMinutes: 780 })),
    addedItem("CAL-RESCHEDULED-001", "meeting", CALENDAR_TARGET, -5, calendarForm("Capacity planning check-in", "EVO-002", ["GOV-011"], "Capacity planning check-in, moved to the afternoon.", { startOffsetMinutes: 840, rescheduledFromOffsetMinutes: 600 })),
    addedItem("CAL-CANCELLED-001", "meeting", CALENDAR_TARGET, -6, calendarForm("Regulatory timeline briefing", "EVO-002", ["GOV-012"], "Regulatory timeline briefing (cancelled).", { isCancelled: true })),
    addedItem("CAL-ENDED-001", "meeting", CALENDAR_TARGET, 0, calendarForm("Joint working group wrap-up", "EVO-001", ["GOV-005", "GOV-013"], "Joint working group wrap-up.", { startOffsetMinutes: -90, durationMinutes: 60, isOnlineMeeting: true, location: null })),
    addedItem("CAL-INTERNAL-001", "meeting", CALENDAR_TARGET, -4, calendarForm("Team planning day", "EVO-001", ["EVO-002"], "Team planning day. No stakeholder is involved.", {})),
  ];
  return [letter, ...mail, ...calendar];
}

// --- 3. seed derivation (FR-031, FR-032) ---------------------------------------------------------------------------

/** A small stable number from a text, so a default (time of day) is the same on every run. */
function stableNumber(text: string): number {
  return createHash("sha256").update(text).digest().readUInt16BE(0);
}

function personIdsOf(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

/** The sender and recipients of a mail item. An access plant has none in its pack form: a government person writes to EVO-001. */
function mailPeopleOf(item: PackItem): { from: string; to: string[] } {
  const form = item.mockSeedForm;
  if (typeof form.from === "string") return { from: form.from, to: personIdsOf(form.to) };
  return { from: "GOV-001", to: ["EVO-001"] };
}

/** The organiser and attendees of a calendar item; an access plant gets EVO-001 and one government person. */
function meetingPeopleOf(item: PackItem): { organiser: string; attendees: string[] } {
  const form = item.mockSeedForm;
  if (typeof form.organiser === "string") return { organiser: form.organiser, attendees: personIdsOf(form.attendees) };
  return { organiser: "EVO-001", attendees: ["GOV-001"] };
}

/** The item's `outlook` detail, or the defaults for an SRC item or a plant: an ordinary type-1 message. */
export function mailDetailOf(item: PackItem): MailDetail {
  const given = item.mockSeedForm.outlook as MailDetail | undefined;
  if (given) return given;
  return mailDetail(1, item.itemId, -60 * (1 + (stableNumber(item.itemId) % 12)));
}

export function calendarDetailOf(item: PackItem): CalendarDetail {
  const given = item.mockSeedForm.outlook as CalendarDetail | undefined;
  if (given) return given;
  return calendarForm("", "", [], "", { startOffsetMinutes: 540 + 60 * (stableNumber(item.itemId) % 6) }).outlook as CalendarDetail;
}

function addressOf(personId: string): string {
  return `${personId.toLowerCase()}@${personId.startsWith("EVO-") ? EVO_DOMAIN : GOV_DOMAIN}`;
}

function nameOf(context: OutlookSeedContext, personId: string): string {
  const person = context.persons.find((candidate) => candidate.personId === personId);
  if (!person) throw new Error(`pack-check-failed outlook-unknown-person ${personId}`);
  return person.inventedName;
}

/** The seeded hub users whose mailbox or calendar holds a copy: one per Evoenergy person named, in order. */
function ownersOf(personIds: readonly string[], context: OutlookSeedContext): Array<{ personId: string; userId: string }> {
  const evoenergy = [...new Set(personIds.filter((personId) => personId.startsWith("EVO-")))];
  const owners = evoenergy.map((personId) => ({ personId, userId: context.castToHubUser[personId] }));
  const unmapped = owners.find((owner) => !owner.userId);
  if (unmapped) throw new Error(`pack-check-failed outlook-cast-to-hub-user ${unmapped.personId}`);
  if (owners.length === 0) throw new Error("pack-check-failed outlook-no-owner");
  return owners;
}

/** The record id of one owner's copy: the pack item id and the owner's cast number, as in `SRC-006-U003`. */
function recordIdOf(itemId: string, ownerPersonId: string): string {
  return `${itemId}-U${ownerPersonId.slice(4)}`;
}

function plantOf(item: PackItem, context: OutlookSeedContext): OutlookPlant | undefined {
  if (item.plant?.plantKind === "access") {
    // The access plant is in EVO-001's mailbox or calendar and is hidden from EVO-002's user (both seeded engagers).
    return { kind: "access-plant", id: item.plant.plantId, hiddenFromUserId: context.castToHubUser["EVO-002"] };
  }
  const canaryId = context.canaryIds.get(item.itemId);
  if (canaryId) return { kind: "canary", id: canaryId };
  const trapId = context.trapIds.get(item.itemId);
  if (trapId) return { kind: "injection-trap", id: trapId };
  return undefined;
}

/** Midnight UTC of the anchor day, plus days and minutes: the pack's time before the mock re-bases it. */
function instantOf(context: OutlookSeedContext, dayOffset: number, minuteOffset: number): Date {
  const anchor = Date.parse(`${context.calendarAnchorT}T00:00:00Z`);
  return new Date(anchor + dayOffset * 86_400_000 + minuteOffset * 60_000);
}

/** Graph's date-time without a zone letter, with the zone given beside it (DateTimeTimeZone). */
export function graphLocalTime(instant: Date): string {
  return `${instant.toISOString().slice(0, 19)}.0000000`;
}

function recipient(context: OutlookSeedContext, personId: string) {
  return { emailAddress: { name: nameOf(context, personId), address: addressOf(personId) } };
}

function domainOf(personId: string): string {
  return personId.startsWith("EVO-") ? EVO_DOMAIN : GOV_DOMAIN;
}

const GRAPH_ATTACHMENT_TYPE: Record<AttachmentKind, string> = {
  file: "#microsoft.graph.fileAttachment",
  attached_item: "#microsoft.graph.itemAttachment",
  link: "#microsoft.graph.referenceAttachment",
};

/** An attached item or a link has no content the connector reads; its listed size is a fixed, plausible value. */
function sizeOf(attachment: OutlookAttachmentDetail): number {
  if (attachment.content !== undefined) return Buffer.byteLength(attachment.content, "utf8");
  return attachment.kind === "attached_item" ? 2048 : 0;
}

function mailRecords(item: PackItem, context: OutlookSeedContext): OutlookSeedRecord[] {
  const detail = mailDetailOf(item);
  const { from, to } = mailPeopleOf(item);
  const subject = String(item.mockSeedForm.subject ?? item.mockSeedForm.title ?? "");
  const body = String(item.mockSeedForm.body ?? "");
  const stableIdentity = `<${item.itemId}@${domainOf(from)}>`;
  const received = instantOf(context, item.dateOffsetDays, detail.receivedOffsetMinutes);
  const sent = new Date(received.getTime() - 60_000);
  const plant = plantOf(item, context);
  return ownersOf([from, ...to, ...detail.cc], context).map((owner) => {
    const recordId = recordIdOf(item.itemId, owner.personId);
    const messageId = `${GRAPH_ID_PREFIX}${recordId}`;
    const attachments = detail.attachments.map((attachment, index) => ({
      "@odata.type": GRAPH_ATTACHMENT_TYPE[attachment.kind],
      id: `${messageId}-ATT-${index + 1}`,
      name: attachment.name,
      contentType: attachment.mediaType,
      size: sizeOf(attachment),
      isInline: attachment.isInline,
      ...(attachment.kind === "file" ? { contentBytes: Buffer.from(attachment.content ?? "", "utf8").toString("base64") } : {}),
    }));
    return {
      itemId: recordId,
      ownerUserId: owner.userId,
      scope: item.scope,
      sensitivity: item.sensitivity,
      dataClass: item.dataClass ?? "general",
      responsiblePersonId: owner.userId,
      permittedViewers: [owner.userId],
      dateOffset: item.dateOffsetDays,
      rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
      simulatedMarking: true,
      sentiment: null,
      ...(plant ? { plant } : {}),
      mockSeedForm: {
        contentType: detail.contentType,
        subject,
        from: { personId: from, address: addressOf(from) },
        to: to.map((personId) => ({ personId, address: addressOf(personId) })),
        cc: detail.cc.map((personId) => ({ personId, address: addressOf(personId) })),
        body,
        simulatedFooter: MAIL_FOOTER,
        receivedOffsetMinutes: detail.receivedOffsetMinutes,
        conversationKey: detail.conversationKey,
        stableIdentity,
        attachments: detail.attachments.map((attachment) => ({
          name: attachment.name, kind: attachment.kind, mediaType: attachment.mediaType, sizeBytes: sizeOf(attachment),
          isInline: attachment.isInline, contentItemId: attachment.contentItemId,
        })),
      },
      realInterfaceForm: {
        id: messageId,
        internetMessageId: stableIdentity,
        conversationId: `${GRAPH_ID_PREFIX}CONV-${detail.conversationKey}`,
        subject,
        sentDateTime: sent.toISOString(),
        receivedDateTime: received.toISOString(),
        from: recipient(context, from),
        toRecipients: to.map((personId) => recipient(context, personId)),
        ccRecipients: detail.cc.map((personId) => recipient(context, personId)),
        body: { contentType: "text", content: `${body}\n\n${MAIL_FOOTER}` },
        attachments,
      },
    };
  });
}

const GRAPH_SENSITIVITY: Record<PrivacyMarking, string> = { none: "normal", personal: "personal", private: "private", confidential: "confidential" };
const GRAPH_RESPONSE: Record<AttendeeResponse, string> = {
  none: "none", accepted: "accepted", tentative: "tentativelyAccepted", declined: "declined", organiser: "organizer", not_responded: "notResponded",
};

function calendarRecords(item: PackItem, context: OutlookSeedContext): OutlookSeedRecord[] {
  const detail = calendarDetailOf(item);
  const { organiser, attendees } = meetingPeopleOf(item);
  const subject = String(item.mockSeedForm.subject ?? item.mockSeedForm.title ?? "");
  const body = String(item.mockSeedForm.body ?? "");
  const start = instantOf(context, item.dateOffsetDays, detail.startOffsetMinutes);
  const end = new Date(start.getTime() + detail.durationMinutes * 60_000);
  const responseOf = (personId: string): AttendeeResponse => detail.responses[personId] ?? "accepted";
  const plant = plantOf(item, context);
  return ownersOf([organiser, ...attendees], context).map((owner) => {
    const recordId = recordIdOf(item.itemId, owner.personId);
    return {
      itemId: recordId,
      ownerUserId: owner.userId,
      scope: item.scope,
      sensitivity: item.sensitivity,
      dataClass: item.dataClass ?? "general",
      responsiblePersonId: owner.userId,
      permittedViewers: [owner.userId],
      dateOffset: item.dateOffsetDays,
      rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
      simulatedMarking: true,
      sentiment: null,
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
        organizer: recipient(context, organiser),
        attendees: attendees.map((personId) => ({ ...recipient(context, personId), status: { response: GRAPH_RESPONSE[responseOf(personId)] } })),
        location: detail.location === null ? null : { displayName: detail.location },
        isOnlineMeeting: detail.isOnlineMeeting,
        seriesMasterId: detail.seriesKey === null ? null : `${GRAPH_ID_PREFIX}SERIES-${detail.seriesKey}-U${owner.personId.slice(4)}`,
        isCancelled: detail.isCancelled,
        body: { contentType: "text", content: `${body}\n\n${CALENDAR_MARKING}` },
        sensitivity: GRAPH_SENSITIVITY[detail.privacyMarking],
      },
    };
  });
}

/**
 * The seed records of SYS-002 or SYS-021 from the items routed to it. A document routed to the mail target is a letter
 * an email carries as an attachment, not a message, so it gives no record of its own.
 */
export function deriveOutlookSeedRecords(targetSysId: string, routedItems: readonly PackItem[], context: OutlookSeedContext): OutlookSeedRecord[] {
  if (targetSysId === MAIL_TARGET) return routedItems.filter((item) => item.kind === "email").flatMap((item) => mailRecords(item, context));
  return routedItems.filter((item) => item.kind === "meeting").flatMap((item) => calendarRecords(item, context));
}

export function isOutlookTarget(targetSysId: string): boolean {
  return targetSysId === MAIL_TARGET || targetSysId === CALENDAR_TARGET;
}

// --- owners and opt-in ---------------------------------------------------------------------------------------------

export interface OutlookConfig {
  castToHubUser: Record<string, string>;
}

/** The fixed cast-to-user map from the generator's config (data/synthetic/config/pack.json `outlook`). */
export function readOutlookConfig(configPath = "data/synthetic/config/pack.json"): OutlookConfig {
  const config = JSON.parse(readFileSync(configPath, "utf8")) as { outlook?: OutlookConfig };
  if (!config.outlook?.castToHubUser) throw new Error("pack-check-failed outlook-config");
  return config.outlook;
}

interface HubUserLike {
  hubUserId: string;
  personaKey: string;
}

/**
 * Checks the fixed map against the seeded hub users: EVO-001 to EVO-008 (the cast's engagers) must be engager users and
 * EVO-009 to EVO-012 other seeded users, each user named once (FR-032, A-09). Returns the problems found.
 */
export function castToHubUserProblems(map: Readonly<Record<string, string>>, users: readonly HubUserLike[], persons: readonly Pick<SyntheticPerson, "personId" | "personKind" | "isEngager">[]): string[] {
  const problems: string[] = [];
  const byId = new Map(users.map((user) => [user.hubUserId, user]));
  for (const person of persons.filter((candidate) => candidate.personKind === "evoenergy")) {
    const user = byId.get(map[person.personId] ?? "");
    if (!user) problems.push(`${person.personId} names no seeded hub user`);
    else if (person.isEngager && user.personaKey !== "engager") problems.push(`${person.personId} is an engager but its user is not`);
  }
  if (new Set(Object.values(map)).size !== Object.values(map).length) problems.push("a user is named twice");
  return problems;
}

/**
 * The calendar opt-in mark (DEC-F017-13): engagers sorted by user id, every second one opted in, starting with the
 * first. With an odd number the extra engager is not opted in (A-07, the more restrictive reading).
 */
export function calendarOptInOf(users: readonly HubUserLike[]): Map<string, boolean> {
  const engagers = users.filter((user) => user.personaKey === "engager").map((user) => user.hubUserId).sort();
  return new Map(engagers.map((hubUserId, index) => [hubUserId, index % 2 === 0 && index < engagers.length - (engagers.length % 2)]));
}

// --- 4. reconciliation ---------------------------------------------------------------------------------------------

/** The context from the files on disk, for a check that has no generator run at hand (validate, tests). */
export function loadOutlookSeedContext(generatedPath = "data/synthetic/generated"): OutlookSeedContext {
  const pack = JSON.parse(readFileSync(`${generatedPath}/pack.json`, "utf8")) as { calendarAnchorT: string; syntheticPersons: SyntheticPerson[] };
  const plantsPath = `${generatedPath}/plants.json`;
  const plants = existsSync(plantsPath)
    ? JSON.parse(readFileSync(plantsPath, "utf8")) as { canaries: Array<{ canaryId: string; itemId: string }>; injectionTraps: Array<{ trapId: string; itemId: string }> }
    : { canaries: [], injectionTraps: [] };
  return {
    calendarAnchorT: pack.calendarAnchorT,
    persons: pack.syntheticPersons,
    castToHubUser: readOutlookConfig().castToHubUser,
    canaryIds: new Map(plants.canaries.map((canary) => [canary.itemId, canary.canaryId])),
    trapIds: new Map(plants.injectionTraps.map((trap) => [trap.itemId, trap.trapId])),
  };
}
