// What a save by hand and calendar matching share about a capture item (FR-001, FR-003, FR-012, FR-043; data-model §2,
// §7 and §9.1): what is kept from a source, how "the same email or meeting" is told, and the one create. A caller looks
// with `itemsOfSource` and creates with `createItem` while holding the source lock, so one source gives one item.
import { createHash, randomUUID } from "node:crypto";
import type { CalendarEvent, EventDateTime } from "../../../../connectors/outlook-calendar/port";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { createSuccessResult, type ConnectorResult } from "../../../../connectors/shared/result";
import type { CaptureRecording } from "./capture-logging";
import { withCaptureChangeRecorded } from "./capture-logging";
import { captureAccessOf } from "./capture-access";
import { ownItems } from "./capture-records";
import { fitProposedFields, fitSourcePeople, type ProposedFieldsInput } from "./fit-to-column";
import { sourcePeopleOfEvent, type SourcePerson } from "./source-people";

/** What is read from the source and kept on a new item. */
export interface Source {
  sourceType: "email" | "calendar-event";
  reference: string;
  /** The same for every copy of one message or meeting (data-model §7); null when the source gives none. */
  sharedIdentity: string | null;
  people: SourcePerson[];
  fields: ProposedFieldsInput;
}

export interface ItemMaker extends CaptureRecording {
  /** The user's sign-in address: it puts them first among the source's people. */
  userAddress: string;
}

/**
 * What confirm and dismiss write to leave an item holding none of its values (FR-017; data-model §2.2). The two JSON
 * columns take no null in the store's contract, so empty text empties them.
 */
export const EMPTIED_VALUES = { proposedMatches: "", proposedSummaryAndFields: "", noteText: null, sharedIdentity: null, aiProposal: null };

/**
 * What a OneNote item also gives up when it is closed (F-033 CR-F033-03 part D): the page's title and changed time. Only an
 * `onenote-page` item has them, so another item's close writes neither.
 */
export const EMPTIED_PAGE_VALUES = { sourceTitle: null, sourceChangedAt: null };

/** The values a close of this item empties: the shared ones, and a OneNote page's title and time. */
export const emptiedValuesOf = (sourceType: unknown) => (sourceType === "onenote-page" ? { ...EMPTIED_VALUES, ...EMPTIED_PAGE_VALUES } : EMPTIED_VALUES);

/** Hashed, so no part of a sender's address is held in the identity. */
export const sharedIdentityOf = (kind: Source["sourceType"], identity: string): string =>
  createHash("sha256").update(`${kind}:${identity}`).digest("hex");

/** The instant of a calendar time, or undefined when it is not in UTC, which is what the calendar is asked in. */
export function instantOf(time: EventDateTime): Date | undefined {
  if (time.timeZone !== "UTC") return undefined;
  const instant = new Date(`${time.dateTime.slice(0, 19)}Z`);
  return Number.isNaN(instant.getTime()) ? undefined : instant;
}

/** What is kept of one meeting. `origin` says whether the user saved it or matching offered it. */
export function meetingSource(
  event: CalendarEvent, reference: string, origin: "saved" | "matched", times: { start: Date; end: Date },
): Source {
  return {
    sourceType: "calendar-event", reference,
    sharedIdentity: event.sharedIdentity === null ? null : sharedIdentityOf("calendar-event", event.sharedIdentity),
    people: sourcePeopleOfEvent(event),
    fields: {
      origin, title: event.subject, interactionType: "meeting", occurredAt: times.start.toISOString(),
      endsAt: times.end.toISOString(), attachments: [],
    },
  };
}

/** The user's readable items for this source: the same reference, or the same message or meeting under another one. */
export async function itemsOfSource(maker: Pick<ItemMaker, "reader">, source: Source): Promise<ConnectorResult<StoredRecord[]>> {
  const { request } = maker.reader;
  const query = { fields: ["status", "interaction"], pageSize: 100 };
  const byReference = await ownItems(request, { ...query, where: { sourceReference: source.reference } });
  if (byReference.status === "failure") return byReference;
  const items = [...byReference.value.records];
  if (source.sharedIdentity !== null) {
    const byIdentity = await ownItems(request, { ...query, where: { sharedIdentity: source.sharedIdentity } });
    if (byIdentity.status === "failure") return byIdentity;
    items.push(...byIdentity.value.records);
  }
  return createSuccessResult({ operation: "itemsOfSource", value: items });
}

/** Creates the item, with its audit entry and `record.change` event (FR-043), and gives its id. */
export async function createItem(maker: ItemMaker, source: Source): Promise<ConnectorResult<string>> {
  const { reader, userAddress } = maker;
  const user = await reader.user();
  const access = captureAccessOf(user);
  const itemId = randomUUID();
  const fields = {
    sourceType: source.sourceType, sourceReference: source.reference, status: "new" as const, user: user.hubUserId,
    sharedIdentity: source.sharedIdentity, proposedMatches: fitSourcePeople(source.people, userAddress),
    proposedSummaryAndFields: fitProposedFields(source.fields), ...access,
  };
  const created = await withCaptureChangeRecorded(maker, {
    step: "created", action: "create", itemId, ...access,
    call: () => reader.request.store.createRecord("capture-item", fields, itemId),
  });
  return created.status === "failure" ? created : createSuccessResult({ operation: "createItem", value: itemId });
}
