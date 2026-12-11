// Peek-locking a message and settling the lock (F-040 FR-001, FR-005; port contract "Retry rule"). A locked message
// stays with the service until it is removed, released, or the lock ends by itself.
import type { MessagingContract } from "./mapping";
import { failed, succeeded, type Outcome } from "./outcome";
import type { Settlement } from "./port";
import { lockedPath, type HttpReply } from "./service-bus-client";
import type { ServiceCall } from "./vendor-call";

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

export type LockHandle = Pick<LockedMessage, "messageId" | "sequenceNumber" | "lockToken" | "lockedUntil">;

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
