// Receiving (F-040 FR-001, FR-003, FR-004, FR-005; port contract "receive").
//
// One receive goes: lock the next message -> not a hub message: report it and move or give it back -> a second copy:
// delete it -> otherwise return it. A failure part way gives what was already taken, with `interruptedBy`.
import { kindOfDelivery } from "./duplicates";
import { forwardToHeldAside, reportedId } from "./held-aside";
import { peekLock, readLockedMessage, settleLocked, type LockedMessage } from "./locks";
import { fromService, type MessagingContract } from "./mapping";
import { succeeded, type Outcome } from "./outcome";
import type { CopyInHand, ReceivedMessage, ReceiveInput, ReceiveOutcome, ReceiveSource } from "./port";
import type { ServiceCall } from "./vendor-call";

export const DEFAULT_MAXIMUM_MESSAGES = 10;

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
