// The business rules the messaging mock applies to messages (F-040 data-model section 9: MSG-02 to MSG-07 and MSG-10).
// Each copies the documented behaviour of the service; the facts marked [Confirm] there are checked by a person before
// a sandbox run. A mock's copy of a rule is early warning, never proof of the real service (NFR-INT-11).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import type { MessagingEntities, MessagingSeedRecord, NewMessage, SendTarget, StoredMessage, StoreName } from "./entities";

export const LOCK_MILLISECONDS = 60_000;
export const DUPLICATE_DETECTION_WINDOW_MILLISECONDS = 10 * 60_000;
/** MSG-06: a larger body is refused with 413. */
export const MAXIMUM_BODY_BYTES = 256 * 1024;
export const TOO_MANY_DELIVERIES_REASON = "MaxDeliveryCountExceeded";
export const SEED_SCHEMA_PATH = "specs/040-azure-integration-services-connector/contracts/messaging-seed.schema.json";

/** MSG-02 and MSG-07: a repeated id inside the window is accepted and not stored; a topic send reaches the subscription. */
export function sendMessage(entities: MessagingEntities, target: SendTarget, message: NewMessage): "stored" | "duplicate" {
  const sentAt = entities.now().getTime();
  if (message.messageId !== undefined) {
    const first = entities.firstSent[target].get(message.messageId);
    if (first !== undefined && sentAt - first < DUPLICATE_DETECTION_WINDOW_MILLISECONDS) return "duplicate";
    entities.firstSent[target].set(message.messageId, sentAt);
  }
  entities.append(target === "topic" ? "subscription" : target, message);
  return "stored";
}

interface HeldAsideRule {
  deadLetterStore: StoreName;
  maximum: number;
}

/** Where a message goes after too many deliveries; none for a dead-letter sub-queue, which never moves it again. */
function heldAsideRule(entities: MessagingEntities, store: StoreName): HeldAsideRule | undefined {
  const maximum = entities.maximumDeliveries;
  if (store === "queue") return { deadLetterStore: "queue_dead_letter", maximum: maximum.queue };
  if (store === "subscription") return { deadLetterStore: "subscription_dead_letter", maximum: maximum.subscription };
  if (store === "held_aside_queue") return { deadLetterStore: "held_aside_dead_letter", maximum: maximum.heldAsideQueue };
  return undefined;
}

/** MSG-04: the lock ends; a message delivered its maximum number of times moves aside at once, keeping its properties. */
function release(entities: MessagingEntities, store: StoreName, message: StoredMessage): void {
  message.lock = undefined;
  const rule = heldAsideRule(entities, store);
  if (!rule || message.deliveryCount < rule.maximum) return;
  const messages = entities.stores[store];
  messages.splice(messages.indexOf(message), 1);
  message.deadLetterReason = TOO_MANY_DELIVERIES_REASON;
  entities.stores[rule.deadLetterStore].push(message);
}

/** A lock that has run out counts as a give-back. */
export function expireLocks(entities: MessagingEntities, store: StoreName): void {
  const now = entities.now().getTime();
  for (const message of [...entities.stores[store]]) {
    if (message.lock && message.lock.until <= now) release(entities, store, message);
  }
}

/** MSG-03: locks the oldest available message; a locked message is never given to a second receive. */
export function peekLock(entities: MessagingEntities, store: StoreName): StoredMessage | undefined {
  expireLocks(entities, store);
  const message = entities.stores[store].find((candidate) => !candidate.lock);
  if (!message) return undefined;
  message.deliveryCount += 1;
  message.lock = { token: randomUUID(), until: entities.now().getTime() + LOCK_MILLISECONDS };
  return message;
}

/** The address a locked message is settled at: its id, or its sequence number when it has none. */
function addressOf(message: StoredMessage): string {
  return message.messageId ?? String(message.sequenceNumber);
}

function findLocked(entities: MessagingEntities, store: StoreName, address: string, lockToken: string): StoredMessage | undefined {
  expireLocks(entities, store);
  return entities.stores[store].find((message) => message.lock?.token === lockToken && addressOf(message) === address);
}

/** MSG-05: Delete. `lock_lost` is answered with 410. */
export function removeLocked(entities: MessagingEntities, store: StoreName, address: string, lockToken: string): "removed" | "lock_lost" {
  const message = findLocked(entities, store, address, lockToken);
  if (!message) return "lock_lost";
  entities.stores[store].splice(entities.stores[store].indexOf(message), 1);
  return "removed";
}

/** MSG-05: Unlock. */
export function unlockLocked(entities: MessagingEntities, store: StoreName, address: string, lockToken: string): "unlocked" | "lock_lost" {
  const message = findLocked(entities, store, address, lockToken);
  if (!message) return "lock_lost";
  release(entities, store, message);
  return "unlocked";
}

/** The `duplicate` fault: one second stored copy of a delivered message, at the end of the same entity. */
export function addFaultCopy(entities: MessagingEntities, store: StoreName, message: StoredMessage): void {
  if (message.hasFaultCopy || (store !== "queue" && store !== "subscription" && store !== "held_aside_queue")) return;
  message.hasFaultCopy = true;
  const { messageId, body, contentType, heldReason, originalMessageId } = message;
  entities.append(store, { messageId, body, contentType, heldReason, originalMessageId }).hasFaultCopy = true;
}

/**
 * MSG-10: refuses a seed that does not fit the messaging seed schema, which allows only hub-wide General or Sensitive
 * items and exactly 20 records (FR-009, FR-025). The pack version is checked by the shared seed loader (SYN-SEED-04).
 */
export function assertMessagingSeed(seed: unknown): asserts seed is { records: MessagingSeedRecord[]; packVersion: string } {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  ajv.addKeyword("x-data-class");
  const validate = ajv.compile(JSON.parse(readFileSync(SEED_SCHEMA_PATH, "utf8")) as object);
  if (!validate(seed)) {
    const problems = (validate.errors ?? []).slice(0, 5).map((error) => `${error.instancePath} ${error.message}`);
    throw new Error(`The messaging seed does not fit its schema, so the mock does not start: ${problems.join("; ")}`);
  }
}
