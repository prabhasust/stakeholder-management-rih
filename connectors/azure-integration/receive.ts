// Receiving and settling (F-040 FR-001, FR-003, FR-004, FR-005; port contract). A message is peek-locked: it stays
// with the service until the caller settles it done, or comes again if the caller gives it back or says nothing.
//
// One receive goes: lock the next message -> not a hub message: report it and move or give it back -> a second copy:
// delete it -> otherwise return it. A failure part way gives what was already taken, with `interruptedBy`.
import { kindOfDelivery } from "./duplicates";
import { forwardToHeldAside, reportedId } from "./held-aside";
import { fromService, type MessagingContract } from "./mapping";
import { failed, succeeded, type Outcome } from "./outcome";
import type { CopyInHand, ReceivedMessage, ReceiveInput, ReceiveOutcome, ReceiveSource, Settlement } from "./port";
import { lockedPath, type HttpReply } from "./service-bus-client";
import type { ServiceCall } from "./vendor-call";

export const DEFAULT_MAXIMUM_MESSAGES = 10;

/** One locked message as the service sent it. */
export interface LockedMessage {
  /** Absent on a message that was sent without one. */
  messageId?: string;
  sequenceNumber: number;
  lockToken: string;
  lockedUntil: string;
  deliveryCount: number;
  deadLetterReason?: string;
  headers: HttpReply["headers"];
  body: Buffer;
}

/** The locked message in a 201 reply, or undefined when the reply does not fit the contract. */
export function readLockedMessage(contract: MessagingContract, reply: HttpReply): LockedMessage | undefined {
  let properties: Record<string, unknown>;
  try {
    properties = JSON.parse(String(reply.headers.brokerproperties)) as Record<string, unknown>;
  } catch {
    return undefined;
  }
  if (contract.openApi.validate("BrokerPropertiesReceived", properties).length > 0) return undefined;
  return {
    messageId: properties.MessageId as string | undefined,
    sequenceNumber: properties.SequenceNumber as number,
    lockToken: properties.LockToken as string,
    lockedUntil: new Date(properties.LockedUntilUtc as string).toISOString(),
    deliveryCount: properties.DeliveryCount as number,
    deadLetterReason: properties.DeadLetterReason as string | undefined,
    headers: reply.headers,
    body: reply.body,
  };
}

/** Takes the lock on the next message of a queue or sub-queue; 204 means there is none. */
export const peekLock = (call: ServiceCall, entityPath: string) =>
  call({ method: "POST", path: `${entityPath}/messages/head`, query: { timeout: "1" }, expect: [201, 204] });

type LockHandle = Pick<LockedMessage, "messageId" | "sequenceNumber" | "lockToken" | "lockedUntil">;

/** `done` removes the locked message; `give_back` releases it so it can be delivered again. */
export async function settleLocked(
  call: ServiceCall, entityPath: string, message: LockHandle, settlement: Settlement, now: () => number,
): Promise<Outcome<unknown>> {
  const path = lockedPath(entityPath, message.messageId ?? String(message.sequenceNumber), message.lockToken);
  const settled = await call({ method: settlement === "done" ? "DELETE" : "PUT", path, expect: [200] });
  if (settled.ok || settled.category !== "conflict" || !settled.afterNoReply) return settled;
  // "Lock lost" after our own attempt got no reply: while the lock was still ours, only that attempt can have used it.
  if (now() < Date.parse(message.lockedUntil)) return succeeded(undefined);
  return failed("timeout");
}

export interface ReceiveContext {
  call: ServiceCall;
  contract: MessagingContract;
  entityPath: string;
  /** Where a malformed message goes, or undefined while `general` is not approved: then nothing is sent (FR-007). */
  heldAsideQueue: string | undefined;
  callBudgetMilliseconds: number;
  now: () => number;
}

export async function receiveMessages(context: ReceiveContext, input: ReceiveInput): Promise<Outcome<ReceiveOutcome>> {
  const outcome: ReceiveOutcome = { messages: [], duplicates: [], malformed: [], invalidReplies: 0 };
  const giveBack: LockedMessage[] = [];
  const startedAt = context.now();

  for (let taken = 0; taken < (input.maxMessages ?? DEFAULT_MAXIMUM_MESSAGES); taken += 1) {
    if (context.now() - startedAt >= context.callBudgetMilliseconds) break;
    const reply = await peekLock(context.call, context.entityPath);
    if (!reply.ok) {
      const nothingToReport = outcome.messages.length + outcome.duplicates.length + outcome.malformed.length + outcome.invalidReplies === 0;
      if (nothingToReport) return reply;
      outcome.interruptedBy = { category: reply.category, reason: reply.reason };
      break;
    }
    if (reply.value.status === 204) break;
    const locked = readLockedMessage(context.contract, reply.value);
    if (!locked) outcome.invalidReplies += 1;
    else await takeDelivery(context, input, locked, outcome, giveBack);
  }

  // Given back only now, so this receive could not be handed the same message again.
  for (const locked of giveBack) await settleLocked(context.call, context.entityPath, locked, "give_back", context.now);
  return succeeded(outcome);
}

async function takeDelivery(
  context: ReceiveContext, input: ReceiveInput, locked: LockedMessage, outcome: ReceiveOutcome, giveBack: LockedMessage[],
): Promise<void> {
  const message = fromService(context.contract, locked.body, locked.messageId);
  const { sequenceNumber } = locked;
  if (!message) {
    const heldAside = await moveAside(context, input.from, locked);
    if (!heldAside) giveBack.push(locked);
    const messageId = reportedId(locked.messageId, input.from, sequenceNumber);
    outcome.malformed.push({ messageId, source: input.from, sequenceNumber, heldAside });
    return;
  }
  const kind = kindOfDelivery({ messageId: message.messageId, sequenceNumber }, {
    alreadyReceived: new Set(input.alreadyReceived),
    inHand: input.inHand ?? [],
    thisCall: outcome.messages.map(copyOf),
  });
  if (kind === "second_copy") {
    const removed = await settleLocked(context.call, context.entityPath, locked, "done", context.now);
    outcome.duplicates.push({ messageId: message.messageId, sequenceNumber, removed: removed.ok });
    return;
  }
  // A redelivery carries a new lock, so it replaces what this call took before.
  outcome.messages = outcome.messages.filter((earlier) => earlier.sequenceNumber !== sequenceNumber);
  outcome.messages.push(receivedMessage(message, input.from, locked));
}

/** True only when the copy is stored in the held-aside queue and the original is gone. */
async function moveAside(context: ReceiveContext, source: ReceiveSource, locked: LockedMessage): Promise<boolean> {
  if (context.heldAsideQueue === undefined) return false;
  const forwarded = await forwardToHeldAside(context.call, context.heldAsideQueue, source, locked);
  if (!forwarded.ok) return false;
  return (await settleLocked(context.call, context.entityPath, locked, "done", context.now)).ok;
}

const copyOf = (received: ReceivedMessage): CopyInHand =>
  ({ messageId: received.message.messageId, sequenceNumber: received.sequenceNumber });

function receivedMessage(message: ReceivedMessage["message"], source: ReceiveSource, locked: LockedMessage): ReceivedMessage {
  const { sequenceNumber, lockToken, lockedUntil, deliveryCount } = locked;
  return { message, source, sequenceNumber, lockToken, lockedUntil, deliveryCount };
}
