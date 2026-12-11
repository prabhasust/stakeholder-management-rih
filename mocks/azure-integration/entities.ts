// What the messaging mock holds for one run (F-040 data-model sections 4 and 9): the queue, the topic's subscription,
// the held-aside queue, their dead-letter sub-queues, the duplicate-detection records, and how the seed fills them.
// The rules that move a message between these places are in rules.ts. Test code, never deployed (SIM-MCK-18).
import { rebaseSeedDates } from "../shared/seed-rebase";

export const QUEUE_NAME = "srih-hub-events";
export const TOPIC_NAME = "srih-hub-events-topic";
export const SUBSCRIPTION_NAME = "srih-hub-events-sub";
export const HELD_ASIDE_QUEUE_NAME = "srih-held-aside";

/** A place a message can be read from. */
export type StoreName =
  | "queue" | "subscription" | "held_aside_queue"
  | "queue_dead_letter" | "subscription_dead_letter" | "held_aside_dead_letter";
/** A place a message can be sent to. */
export type SendTarget = "queue" | "topic" | "held_aside_queue";

export interface StoredMessage {
  sequenceNumber: number;
  /** Absent when the sender gave none, as the service allows. */
  messageId?: string;
  /** The bytes as sent. The service never reads them. */
  body: Buffer;
  contentType: string;
  deliveryCount: number;
  enqueuedAt: Date;
  lock?: { token: string; until: number };
  /** Set when the service moved the message to a dead-letter sub-queue. */
  deadLetterReason?: string;
  /** Custom properties a sender may add on the held-aside forward (ADR-F040-02). */
  heldReason?: string;
  originalMessageId?: string;
  /** The `duplicate` fault gives each message at most one second copy, and a copy none. */
  hasFaultCopy?: boolean;
}

export type NewMessage = Pick<StoredMessage, "messageId" | "body" | "contentType" | "heldReason" | "originalMessageId">;

/** Maximum deliveries before the service holds a message aside. Creation options of the mock (G3 correction 6). */
export interface MaximumDeliveries {
  queue: number;
  subscription: number;
  heldAsideQueue: number;
}

export const DEFAULT_MAXIMUM_DELIVERIES: MaximumDeliveries = { queue: 10, subscription: 10, heldAsideQueue: 2000 };

export class MessagingEntities {
  public readonly stores: Record<StoreName, StoredMessage[]> = {
    queue: [], subscription: [], held_aside_queue: [],
    queue_dead_letter: [], subscription_dead_letter: [], held_aside_dead_letter: [],
  };
  /** MSG-02: message id to the time it was first sent, for each place a message can be sent to. */
  public readonly firstSent: Record<SendTarget, Map<string, number>> = { queue: new Map(), topic: new Map(), held_aside_queue: new Map() };
  private readonly lastSequence: Record<"queue" | "subscription" | "held_aside_queue", number> = { queue: 0, subscription: 0, held_aside_queue: 0 };

  public constructor(public readonly maximumDeliveries: MaximumDeliveries, public readonly now: () => Date) {}

  /** Puts a new message at the end of a store, with the entity's next sequence number. */
  public append(store: "queue" | "subscription" | "held_aside_queue", message: NewMessage): StoredMessage {
    this.lastSequence[store] += 1;
    const stored: StoredMessage = { ...message, sequenceNumber: this.lastSequence[store], deliveryCount: 0, enqueuedAt: this.now() };
    this.stores[store].push(stored);
    return stored;
  }

  /** Test control `emptyRun`: no messages and no memory of what was sent. */
  public empty(): void {
    for (const messages of Object.values(this.stores)) messages.length = 0;
    for (const sent of Object.values(this.firstSent)) sent.clear();
  }
}

/** The parts of a seed record the mock loads; the seed schema has already checked the whole of it. */
export interface MessagingSeedRecord {
  itemId: string;
  dateOffset: number;
  mockSeedForm: {
    entityRole?: "queue" | "topic";
    messageId?: string;
    body?: { eventKind: string; recordId: string; eventTimeOffsetMinutes: number; scope: string; sensitivity: string };
    fault?: "duplicate" | "malformed";
    duplicateOf?: string;
    payload?: string;
  };
}

const JSON_TYPE = "application/json";

/** The seeded message as a sender would have sent it: the event time is T plus the record's offset (SYN-SEED-03). */
function seededMessage(record: MessagingSeedRecord & { date?: string }): NewMessage {
  const { eventKind, recordId, scope, sensitivity } = record.mockSeedForm.body as NonNullable<MessagingSeedRecord["mockSeedForm"]["body"]>;
  const body = { eventKind, recordId, eventTime: record.date, scope, sensitivity };
  return { messageId: record.mockSeedForm.messageId, body: Buffer.from(JSON.stringify(body)), contentType: JSON_TYPE };
}

/**
 * Loads the seed (data-model section 9). This is not a send: the ids are remembered for duplicate detection as if just
 * sent, the malformed fixture sits second on the queue, and the duplicate fixture is a second stored copy placed last,
 * which a send could never make while detection is on.
 */
export function loadSeedIntoEntities(entities: MessagingEntities, records: readonly MessagingSeedRecord[], runStart: Date): void {
  const dated = rebaseSeedDates(records as ReadonlyArray<MessagingSeedRecord & Record<string, unknown>>, runStart);
  const messages = dated.filter((record) => record.mockSeedForm.fault === undefined)
    .sort((first, second) => first.itemId.localeCompare(second.itemId));
  const malformed = dated.find((record) => record.mockSeedForm.fault === "malformed");
  const duplicate = dated.find((record) => record.mockSeedForm.fault === "duplicate");
  for (const record of messages) {
    const message = seededMessage(record);
    const target = record.mockSeedForm.entityRole as "queue" | "topic";
    entities.append(target === "queue" ? "queue" : "subscription", message);
    entities.firstSent[target].set(message.messageId as string, entities.now().getTime());
    if (record === messages[0] && malformed) {
      const messageId = malformed.mockSeedForm.messageId as string;
      entities.append("queue", { messageId, body: Buffer.from(malformed.mockSeedForm.payload as string), contentType: JSON_TYPE });
      entities.firstSent.queue.set(messageId, entities.now().getTime());
    }
  }
  const original = messages.find((record) => record.itemId === duplicate?.mockSeedForm.duplicateOf);
  if (original) entities.append("queue", seededMessage(original));
}
