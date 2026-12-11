// The messaging pack items (F-040 FR-008, FR-009, FR-023 to FR-026; data-model sections 6.1 and 6.2, rules MSB-01 to
// MSB-07): six hub-wide records that exist only to be referred to, and the 18 messages about them. A message holds
// identifiers and labels only: no title, text, name or opinion, so nothing about a person can travel in it.
import { hubRowId, recordOwnerOfBothScopes, type RecordPerson } from "./hub-records";
import type { HubEventRecordDetail, PackItem } from "./types";

export const EVENT_KINDS = [
  "commitment_due_soon", "commitment_overdue", "position_submitted_for_approval",
  "position_approved", "position_returned", "risk_escalated",
] as const;
export type MessagingEventKind = (typeof EVENT_KINDS)[number];

/** One event the builder is asked to turn into a message. */
export interface PlannedEvent {
  aboutItemId: string;
  eventKind: MessagingEventKind;
  offsetDays: number;
}

const MINUTES_IN_DAY = 1440;
/** MSB-05: no event older than two years, and none in the future. */
const OLDEST_OFFSET_DAYS = -730;
/** FR-025: the build stops unless it gives exactly these. */
const EXPECTED_COUNTS: Record<MessagingEventKind, number> = {
  commitment_due_soon: 6, commitment_overdue: 6, position_submitted_for_approval: 2,
  position_approved: 1, position_returned: 1, risk_escalated: 2,
};
/** F-005's row numbers below this are taken by the records seed. */
const FIRST_ROW_NUMBER = 9001;
const VIEWERS = ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"];

// The six source records of data-model section 6.1: offsets are days from T.
const SOURCE_RECORDS: ReadonlyArray<{ itemId: string; number: number; sensitivity: "general" | "sensitive"; facts: Omit<HubEventRecordDetail, "recordId"> }> = [
  { itemId: "EVT-COM-1", number: 0, sensitivity: "general", facts: { recordKind: "commitment", dueOffsetDays: -60 } },
  { itemId: "EVT-COM-2", number: 1, sensitivity: "sensitive", facts: { recordKind: "commitment", dueOffsetDays: -20 } },
  { itemId: "EVT-POS-1", number: 0, sensitivity: "general", facts: { recordKind: "position", submittedOffsetDays: -50, decidedOffsetDays: -45, decision: "approved" } },
  { itemId: "EVT-POS-2", number: 1, sensitivity: "sensitive", facts: { recordKind: "position", submittedOffsetDays: -40, decidedOffsetDays: -35, decision: "returned" } },
  { itemId: "EVT-RSK-1", number: 0, sensitivity: "general", facts: { recordKind: "risk", escalatedOffsetDays: -25 } },
  { itemId: "EVT-RSK-2", number: 1, sensitivity: "sensitive", facts: { recordKind: "risk", escalatedOffsetDays: -10 } },
];

function createRecordItems(responsiblePersonId: string): PackItem[] {
  return SOURCE_RECORDS.map(({ itemId, number, sensitivity, facts }) => {
    const recordId = hubRowId(facts.recordKind, FIRST_ROW_NUMBER + number);
    const form = { recordKind: facts.recordKind, recordId };
    return {
      itemId, kind: "hub-event-record", scope: "hub-wide", sensitivity, responsiblePersonId, permittedViewers: [...VIEWERS],
      hubEventRecord: { ...facts, recordId }, realInterfaceForm: { ...form }, mockSeedForm: { ...form },
      simulatedMarking: true, sentiment: null, rebasingRuleId: "rebasing-t", dataClass: "general", dateOffsetDays: 0, seedTargets: [],
    };
  });
}

/** MSB-02 to MSB-04: the events that follow from a record's dated facts. */
function plannedEventsOf(item: PackItem): PlannedEvent[] {
  const facts = item.hubEventRecord as HubEventRecordDetail;
  const event = (eventKind: MessagingEventKind, offsetDays: number): PlannedEvent => ({ aboutItemId: item.itemId, eventKind, offsetDays });
  if (facts.recordKind === "commitment") {
    const due = facts.dueOffsetDays as number;
    return [
      ...[7, 3, 1].map((days) => event("commitment_due_soon", due - days)),
      ...[1, 7, 14].map((days) => event("commitment_overdue", due + days)),
    ];
  }
  if (facts.recordKind === "position") {
    return [
      event("position_submitted_for_approval", facts.submittedOffsetDays as number),
      event(facts.decision === "approved" ? "position_approved" : "position_returned", facts.decidedOffsetDays as number),
    ];
  }
  return [event("risk_escalated", facts.escalatedOffsetDays as number)];
}

/**
 * Turns planned events into message items, oldest first. It refuses, naming the item, anything no message may be about
 * (MSB-01): a record that is not one of `records`, a ring-fenced or restricted record, or another kind of event.
 */
export function createMessageItems(records: readonly PackItem[], events: readonly PlannedEvent[]): PackItem[] {
  const byId = new Map(records.filter((item) => item.kind === "hub-event-record").map((item) => [item.itemId, item]));
  const dated = events.map((event) => {
    const record = byId.get(event.aboutItemId);
    if (!record) throw new Error(`pack-check-failed messaging-record-not-in-pack ${event.aboutItemId}`);
    if (record.scope !== "hub-wide" || record.sensitivity === "restricted") {
      throw new Error(`pack-check-failed messaging-record-not-allowed ${record.itemId}`);
    }
    if (!EVENT_KINDS.includes(event.eventKind)) throw new Error(`pack-check-failed messaging-event-kind ${event.eventKind}`);
    return { event, record, recordId: (record.hubEventRecord as HubEventRecordDetail).recordId };
  });
  return dated
    .filter(({ event }) => event.offsetDays >= OLDEST_OFFSET_DAYS && event.offsetDays <= 0)
    .sort((first, second) => first.event.offsetDays - second.event.offsetDays || first.recordId.localeCompare(second.recordId))
    .map(({ event, record, recordId }, index) => createMessageItem(index + 1, event, record, recordId));
}

/** MSB-06 and MSB-07: the number gives the identifier and the entity; the access fields are the record's own. */
function createMessageItem(sequence: number, event: PlannedEvent, record: PackItem, recordId: string): PackItem {
  const messageId = `MSG-${String(sequence).padStart(4, "0")}`;
  const entityRole = sequence % 2 === 1 ? "queue" : "topic";
  const eventTimeOffsetMinutes = event.offsetDays * MINUTES_IN_DAY;
  const body = { eventKind: event.eventKind, recordId, eventTimeOffsetMinutes, scope: record.scope, sensitivity: record.sensitivity };
  return {
    itemId: messageId, kind: "hub-event-message", scope: record.scope, sensitivity: record.sensitivity,
    responsiblePersonId: record.responsiblePersonId, permittedViewers: [...record.permittedViewers],
    hubEventMessage: { eventKind: event.eventKind, aboutItemId: record.itemId, eventTimeOffsetMinutes, entityRole },
    realInterfaceForm: { operationId: "sendMessage", entityRole, brokerProperties: { MessageId: messageId, ContentType: "application/json" }, body: { ...body } },
    mockSeedForm: { entityRole, messageId, body: { ...body }, deliveryCount: 0 },
    simulatedMarking: true, sentiment: null, rebasingRuleId: "rebasing-t", dataClass: "general", dateOffsetDays: event.offsetDays, seedTargets: [],
  };
}

/** The 24 pack items F-040 adds: six records, then their 18 messages. */
export function createMessagingPackItems(people: readonly RecordPerson[]): PackItem[] {
  const records = createRecordItems(recordOwnerOfBothScopes(people).hubUserId);
  const messages = createMessageItems(records, records.flatMap(plannedEventsOf));
  for (const eventKind of EVENT_KINDS) {
    const found = messages.filter((item) => item.hubEventMessage?.eventKind === eventKind).length;
    if (found !== EXPECTED_COUNTS[eventKind]) throw new Error(`pack-check-failed messaging-count ${eventKind} ${found}`);
  }
  return [...records, ...messages];
}
