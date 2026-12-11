// The SYS-020 derivation (F-040 FR-024, FR-027, FR-029; data-model section 6.3, rules MSB-08 and MSB-09). The generic
// derivation is not used: it would name a mock persona as the responsible person and drop the record's kind. Only the
// messages become records; the six source records are in no seed.
import type { MockSeedItem } from "./seed-access";
import type { PackItem } from "./types";

export const MESSAGING_TARGET = "SYS-020";
export const DUPLICATE_FIXTURE_ID = "FAULT-SYS-020-DUPLICATE";
export const MALFORMED_FIXTURE_ID = "FAULT-SYS-020-MALFORMED";
export const MALFORMED_MESSAGE_ID = "MSG-FAULT-MALFORMED";
/** Not valid JSON, so it can never pass as a message body. */
const MALFORMED_BODY = "{\"unfinished\": [1, 2";

/** One seed record for each message item; its date offset is in minutes from T (MSB-09). */
export function deriveMessagingSeedRecords(items: readonly PackItem[]): MockSeedItem[] {
  return items.filter((item) => item.kind === "hub-event-message").map((item) => ({
    itemId: item.itemId,
    kind: "hub-event-message",
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: item.responsiblePersonId as string,
    permittedViewers: [...item.permittedViewers],
    dateOffset: item.hubEventMessage?.eventTimeOffsetMinutes as number,
    realInterfaceForm: item.realInterfaceForm,
    mockSeedForm: item.mockSeedForm,
    rebasingRuleId: "rebasing-t",
    simulatedMarking: true,
    sentiment: null,
  }));
}

/** MSB-08: a second copy of the first message, and a body that cannot be read. Both are outside the count of 18. */
export function createMessagingFaultFixtures(records: readonly MockSeedItem[]): MockSeedItem[] {
  const first = records[0];
  if (!first) throw new Error("pack-check-failed messaging-seed-empty");
  const access = {
    scope: first.scope,
    sensitivity: first.sensitivity,
    responsiblePersonId: first.responsiblePersonId,
    permittedViewers: [...first.permittedViewers],
    rebasingRuleId: "rebasing-t",
    simulatedMarking: true as const,
    sentiment: null,
  };
  const duplicate: MockSeedItem = {
    ...access,
    itemId: DUPLICATE_FIXTURE_ID,
    dateOffset: first.dateOffset,
    realInterfaceForm: { operationId: "sendMessage", entityRole: "queue", repeatOf: first.itemId },
    mockSeedForm: { fault: "duplicate", faultFixtureId: DUPLICATE_FIXTURE_ID, duplicateOf: first.itemId },
  };
  const malformed: MockSeedItem = {
    ...access,
    sensitivity: "general",
    itemId: MALFORMED_FIXTURE_ID,
    dateOffset: 0,
    realInterfaceForm: { operationId: "sendMessage", entityRole: "queue", messageId: MALFORMED_MESSAGE_ID, rawBody: MALFORMED_BODY },
    mockSeedForm: { fault: "malformed", faultFixtureId: MALFORMED_FIXTURE_ID, messageId: MALFORMED_MESSAGE_ID, payload: MALFORMED_BODY },
  };
  return [duplicate, malformed];
}
