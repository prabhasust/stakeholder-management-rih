// Saves the one email or meeting the user chose as one capture item (FR-001 to FR-003, FR-010, FR-038, FR-043;
// data-model §2 and §9.1). The source is read once, as the user, from their own mailbox or calendar; only its people,
// title, times and attachment list are kept. "Is there an item already? If not, make one" runs under the source lock,
// so two saves at once give one item.
import { createHash, randomUUID } from "node:crypto";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { EventDateTime } from "../../../../connectors/outlook-calendar/port";
import { createSuccessResult, type ConnectorFailureResult, type ConnectorResult } from "../../../../connectors/shared/result";
import type { SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import type { UserCalendar } from "../outlook/calendar-gateway";
import type { UserMail } from "../outlook/mail-gateway";
import type { RegisterReader } from "../register/register-reads";
import { currentDecision } from "./calendar-matching";
import { captureAccessOf } from "./capture-access";
import { withSourceLock } from "./capture-locks";
import { asOneCaptureRead, withCaptureChangeRecorded } from "./capture-logging";
import { ownItems } from "./capture-records";
import { fitProposedFields, fitSourcePeople, type ProposedFieldsInput } from "./fit-to-column";
import { sourcePeopleOfEvent, sourcePeopleOfMessage, type SourcePerson } from "./source-people";

/** The most attachments the mail contract gives; a longer list could hide a file, so nothing is saved. */
const MOST_ATTACHMENTS = 250;

export interface SaveContext {
  /** One request's reader, as the signed-in user, who may use capture. */
  reader: RegisterReader;
  securityEvents?: SecurityEventOutbox;
  now: Date;
  /** The user's sign-in address: it puts them first among the source's people. */
  userAddress: string;
  /** The user's own mailbox and calendar. Without one, that kind of save answers `source_unavailable`. */
  mail?: UserMail;
  calendar?: UserCalendar;
  matchingSwitchedOn: boolean;
}

/** The contract's SaveResult. */
export interface SaveResult {
  outcome: "created" | "already_saved" | "already_confirmed";
  itemId?: string;
  interactionId?: string;
}

/** The contract's reason codes a save can be refused with. */
export type SaveRefusal =
  | "source_not_found" | "meeting_not_saved" | "source_unavailable" | "source_throttled" | "meeting_not_ended"
  | "meeting_cancelled" | "calendar_matching_off" | "meeting_save_not_available";

export type SaveOutcome =
  | { kind: "saved"; result: SaveResult }
  /** `cause` is the mail or calendar failure, when there was one: it says how long to wait. */
  | { kind: "refused"; reason: SaveRefusal; cause?: ConnectorFailureResult }
  /** The record store or the access log failed. */
  | { kind: "failed"; failure: ConnectorFailureResult };

/** What is read from the source and kept on a new item. */
interface Source {
  sourceType: "email" | "calendar-event";
  reference: string;
  /** The same for every copy of one message or meeting (data-model §7); null when the source gives none. */
  sharedIdentity: string | null;
  people: SourcePerson[];
  fields: ProposedFieldsInput;
}

const refused = (reason: SaveRefusal): SaveOutcome => ({ kind: "refused", reason });
const failed = (failure: ConnectorFailureResult): SaveOutcome => ({ kind: "failed", failure });
const saved = (result: SaveResult): SaveOutcome => ({ kind: "saved", result });

/** Hashed, so no part of a sender's address is held in the identity. */
const sharedIdentityOf = (kind: Source["sourceType"], identity: string): string =>
  createHash("sha256").update(`${kind}:${identity}`).digest("hex");

/**
 * What a failed read of the source means. `notThere` is the one answer for an item that is missing, another user's or
 * (for a meeting) marked private, so nothing tells which it was (FR-002).
 */
function refusalOfSource(failure: ConnectorFailureResult, notThere: SaveRefusal): SaveOutcome {
  const { category } = failure.error;
  if (category === "not_found" || category === "forbidden") return refused(notThere);
  return { kind: "refused", reason: category === "throttled" ? "source_throttled" : "source_unavailable", cause: failure };
}

/** The user's readable items for this source: the same reference, or the same message or meeting under another one. */
async function itemsOfSource(reader: RegisterReader, source: Source): Promise<ConnectorResult<StoredRecord[]>> {
  const query = { fields: ["status", "interaction"], pageSize: 100 };
  const byReference = await ownItems(reader.request, { ...query, where: { sourceReference: source.reference } });
  if (byReference.status === "failure") return byReference;
  const items = [...byReference.value.records];
  if (source.sharedIdentity !== null) {
    const byIdentity = await ownItems(reader.request, { ...query, where: { sharedIdentity: source.sharedIdentity } });
    if (byIdentity.status === "failure") return byIdentity;
    items.push(...byIdentity.value.records);
  }
  return createSuccessResult({ operation: "itemsOfSource", value: items });
}

/** The reply when an item is already there. A dismissed one does not count: saving again makes a new item. */
function alreadyThere(items: readonly StoredRecord[]): SaveResult | undefined {
  const waiting = items.find((item) => item.status === "new");
  if (waiting) return { outcome: "already_saved", itemId: waiting.id };
  const confirmed = items.find((item) => item.status === "confirmed");
  return confirmed ? { outcome: "already_confirmed", interactionId: String(confirmed.interaction) } : undefined;
}

/** Creates the item, with its audit entry and `record.change` event (FR-043). */
async function createItem(context: SaveContext, source: Source): Promise<SaveOutcome> {
  const { reader, securityEvents, now, userAddress } = context;
  const user = await reader.user();
  const access = captureAccessOf(user);
  const itemId = randomUUID();
  const fields = {
    sourceType: source.sourceType, sourceReference: source.reference, status: "new" as const, user: user.hubUserId,
    sharedIdentity: source.sharedIdentity, proposedMatches: fitSourcePeople(source.people, userAddress),
    proposedSummaryAndFields: fitProposedFields(source.fields), ...access,
  };
  const created = await withCaptureChangeRecorded({ reader, securityEvents, now }, {
    step: "created", action: "create", itemId, ...access,
    call: () => reader.request.store.createRecord("capture-item", fields, itemId),
  });
  return created.status === "failure" ? failed(created) : saved({ outcome: "created", itemId });
}

/** One item per source: looks, then creates, while holding the source lock. */
function createUnlessThere(context: SaveContext, source: Source): Promise<SaveOutcome> {
  const { reader } = context;
  const lockedOn = source.sharedIdentity ?? source.reference;
  return withSourceLock(reader.request.caller.objectId, lockedOn, async () => {
    const found = await asOneCaptureRead(reader, "saveToCaptureInbox", () => itemsOfSource(reader, source), (read) => read.status === "success");
    if (found.status === "failure") return failed(found);
    const existing = alreadyThere(found.value);
    return existing ? saved(existing) : createItem(context, source);
  });
}

/** Saves one email from the user's own mailbox. */
export async function saveEmail(context: SaveContext, reference: string): Promise<SaveOutcome> {
  if (!context.mail) return refused("source_unavailable");
  const read = await context.mail.readSavedMessage(reference);
  if (read.status === "failure") return refusalOfSource(read, "source_not_found");
  const message = read.value;
  if (message.attachments.length > MOST_ATTACHMENTS) return refused("source_unavailable");
  return createUnlessThere(context, {
    // The reference the user chose is kept, not the one the service sent back.
    sourceType: "email", reference, sharedIdentity: sharedIdentityOf("email", message.stableIdentity),
    people: sourcePeopleOfMessage(message),
    fields: {
      origin: "saved", title: message.subject, interactionType: "email", occurredAt: new Date(message.receivedAt).toISOString(),
      endsAt: null, attachments: message.attachments,
    },
  });
}

/** The instant of a calendar time, or undefined when it is not in UTC, which is what the calendar is asked in. */
function instantOf(time: EventDateTime): Date | undefined {
  if (time.timeZone !== "UTC") return undefined;
  const instant = new Date(`${time.dateTime.slice(0, 19)}Z`);
  return Number.isNaN(instant.getTime()) ? undefined : instant;
}

/**
 * Saves one meeting from the user's own calendar. Until DEC-F018-05 is approved the only read there is needs the
 * calendar matching opt-in, so a user who is not opted in is refused before the calendar is asked anything.
 */
export async function saveMeeting(context: SaveContext, reference: string): Promise<SaveOutcome> {
  const { reader, now, matchingSwitchedOn, calendar } = context;
  const decision = await currentDecision({ reader, now, switchedOn: matchingSwitchedOn });
  if (decision.status === "failure") return failed(decision);
  if (decision.value.state !== "on") return refused(matchingSwitchedOn ? "calendar_matching_off" : "meeting_save_not_available");
  if (!calendar) return refused("source_unavailable");

  const read = await calendar.readEvent({ eventRef: reference, optInState: "opted_in" });
  if (read.status === "failure") return refusalOfSource(read, "meeting_not_saved");
  const event = read.value;
  if (event.isCancelled) return refused("meeting_cancelled");
  const start = instantOf(event.start);
  const end = instantOf(event.end);
  if (!start || !end) return refused("source_unavailable");
  if (end > now) return refused("meeting_not_ended");

  return createUnlessThere(context, {
    sourceType: "calendar-event", reference,
    sharedIdentity: event.sharedIdentity === null ? null : sharedIdentityOf("calendar-event", event.sharedIdentity),
    people: sourcePeopleOfEvent(event),
    fields: {
      origin: "saved", title: event.subject, interactionType: "meeting", occurredAt: start.toISOString(),
      endsAt: end.toISOString(), attachments: [],
    },
  });
}
