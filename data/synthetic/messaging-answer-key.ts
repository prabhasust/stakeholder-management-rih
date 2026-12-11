// The answer key for the messaging seed (F-040 FR-028; data-model section 7): for each seed item, which test must see
// what. Read by tests and reviewers only; the mock and the connector never load it (SYN-KEY-04).
import type { MockSeedItem } from "./seed-access";
import { DUPLICATE_FIXTURE_ID, MALFORMED_FIXTURE_ID, MESSAGING_TARGET, createMessagingFaultFixtures, deriveMessagingSeedRecords } from "./messaging-seed";
import type { PackItem } from "./types";

export interface MessagingAnswerKeyEntry {
  itemId: string;
  seededBackends: [typeof MESSAGING_TARGET];
  entityRole: "queue" | "topic";
  expectedConnectorResults: Array<{ test: string; expected: string }>;
}

/** The message T-HELD-01 gives back until the broker moves it aside. */
const GIVEN_BACK_MESSAGE_ID = "MSG-0003";

const result = (test: string, expected: string) => ({ test, expected });

function resultsFor(record: MockSeedItem, entityRole: "queue" | "topic"): MessagingAnswerKeyEntry["expectedConnectorResults"] {
  if (record.itemId === DUPLICATE_FIXTURE_ID) {
    // In sandbox mode the broker's own duplicate detection removes the copy before the connector sees it.
    return [result("T-DUP-01", "given_once_second_reported_duplicate"), result("T-SBX-01", "received_once")];
  }
  if (record.itemId === MALFORMED_FIXTURE_ID) {
    return [
      result("T-MAL-01", "rejected_bad_data_held_aside_malformed_connector_continues"),
      result("T-MAL-02", "rejected_bad_data_given_back_not_moved"),
    ];
  }
  const ordinary = entityRole === "queue"
    ? [result("T-PUB-01", "received_once"), result("T-REC-01", "received_once"), result("T-REC-02", "not_received_again_after_done")]
    : [result("T-PUB-02", "received_once"), result("T-REC-01", "received_once")];
  return record.itemId === GIVEN_BACK_MESSAGE_ID ? [...ordinary, result("T-HELD-01", "held_aside_too_many_deliveries")] : ordinary;
}

/** One entry for each message and each of the two fault fixtures; a source record is in no seed and gets none. */
export function createSys020AnswerKeyEntries(items: readonly PackItem[]): MessagingAnswerKeyEntry[] {
  const messages = deriveMessagingSeedRecords(items);
  return [...messages, ...createMessagingFaultFixtures(messages)].map((record) => {
    // Both fixtures are sent to the queue.
    const entityRole = record.mockSeedForm.entityRole === "topic" ? "topic" : "queue";
    return { itemId: record.itemId, seededBackends: [MESSAGING_TARGET], entityRole, expectedConnectorResults: resultsFor(record, entityRole) };
  });
}
