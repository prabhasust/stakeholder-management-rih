// The messaging mock's own account of itself (SIM-MCK-17, SIM-M365-05), served at /_srih/description. It says what is
// copied and what is left out, so nobody takes a simulated pass as proof about the real service.
import type { MockContract } from "./contract";
import { HELD_ASIDE_QUEUE_NAME, QUEUE_NAME, SUBSCRIPTION_NAME, TOPIC_NAME, type MaximumDeliveries } from "./entities";
import { LOCK_MILLISECONDS } from "./rules";

export const MOCK_VERSION = "1.0.0";

const RULES: ReadonlyArray<[string, string]> = [
  ["MSG-01", "Only CON-22's service identity, for the audience of the interface called."],
  ["MSG-02", "Duplicate detection by MessageId: a repeated send is accepted and not stored."],
  ["MSG-03", "Peek-Lock gives the oldest available message and locks it."],
  ["MSG-04", "A message given back at its maximum delivery count is held aside in the dead-letter sub-queue."],
  ["MSG-05", "Delete or Unlock with an unknown or expired lock answers 410."],
  ["MSG-06", "A body over 256 KB answers 413; an unknown entity answers 404."],
  ["MSG-07", "A message sent to the topic reaches the subscription."],
  ["MSG-08", "A known workflow is accepted with a run reference; a repeated tracking id starts no second run."],
  ["MSG-09", "The mock logs each call with field names and classes, never a value or a token."],
  ["MSG-10", "A seed of another pack version, or holding a ring-fenced or restricted item, is refused."],
  ["MSG-11", "In slow mode the operation happens at once and the reply is late."],
  ["MSG-12", "The status view shows ids, event kinds, entities and held-aside reasons, marked SIMULATED DATA."],
];

const LEFT_OUT = [
  "AMQP", "sessions and ordering guarantees", "scheduled and deferred messages", "batching", "auto-forwarding",
  "message time-to-live expiry", "subscription filters and rules", "transactions", "namespace management",
  "Logic Apps run history and run status", "real throttling thresholds", "geo-replication",
];

export function describeMessagingMock(contract: MockContract, maximumDeliveries: MaximumDeliveries) {
  return {
    name: "messaging-mock",
    mockVersion: MOCK_VERSION,
    simulated: true as const,
    copies: contract.copies,
    contractVersion: contract.version,
    rules: RULES.map(([ruleId, statement]) => ({ ruleId, statement, appliedByMock: true as const })),
    maximumDeliveries: {
      [QUEUE_NAME]: maximumDeliveries.queue,
      [`${TOPIC_NAME}/subscriptions/${SUBSCRIPTION_NAME}`]: maximumDeliveries.subscription,
      [HELD_ASIDE_QUEUE_NAME]: maximumDeliveries.heldAsideQueue,
    },
    lockSeconds: LOCK_MILLISECONDS / 1000,
    duplicateDetection: "by MessageId",
    callers: "CON-22's service identity only",
    leftOut: LEFT_OUT,
    changeNotifications: "not applicable: the connector creates none",
  };
}

export type MessagingMockDescription = ReturnType<typeof describeMessagingMock>;
