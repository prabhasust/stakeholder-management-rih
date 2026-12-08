// Tells a second copy of a message from the same message delivered again (F-040 FR-003; port contract, "Duplicates
// and redeliveries"). Only a second copy is ever deleted.
import type { CopyInHand } from "./port";

export interface KnownMessages {
  /** Ids the caller has finished processing. */
  alreadyReceived: ReadonlySet<string>;
  /** Copies the caller holds and has not settled. */
  inHand: readonly CopyInHand[];
  /** Copies this receive has already taken. */
  thisCall: readonly CopyInHand[];
}

export function kindOfDelivery(delivered: CopyInHand, known: KnownMessages): "first" | "redelivery" | "second_copy" {
  if (known.alreadyReceived.has(delivered.messageId)) return "second_copy";
  const held = [...known.inHand, ...known.thisCall].filter((copy) => copy.messageId === delivered.messageId);
  if (held.length === 0) return "first";
  // The service numbers each stored message once, so the same number is the same stored message.
  return held.some((copy) => copy.sequenceNumber === delivered.sequenceNumber) ? "redelivery" : "second_copy";
}
