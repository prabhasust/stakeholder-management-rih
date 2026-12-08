// Messages that cannot be processed: moving a malformed one aside, and listing what is held aside (F-040 FR-004,
// FR-007; ADR-F040-02; data-model §4.1 and §4.2). A listing never deletes or sends anything.
import type { MessagingContract } from "./mapping";
import { failed, succeeded, type Failure, type Outcome } from "./outcome";
import type { HeldAsideItem, HeldAsideListing, HeldAsideReason, ReceiveSource } from "./port";
import { peekLock, readLockedMessage, settleLocked, type LockedMessage } from "./receive";
import { sourcePath } from "./service-bus-client";
import type { MessagingSettings } from "./settings";
import type { ServiceCall } from "./vendor-call";

export const DEFAULT_MAXIMUM_ITEMS = 50;
const PRINTABLE_ID = /^[\x20-\x7E]{1,128}$/;
const TOO_MANY_DELIVERIES = "MaxDeliveryCountExceeded";

/** The id of the copy in the held-aside queue: the same on every retry, and never shared by two messages. */
export const heldMessageId = (source: ReceiveSource, sequenceNumber: number): string =>
  `HELD-${source === "queue" ? "Q" : "S"}-${sequenceNumber}`;

/** What a caller is told a malformed message is called: its own id when it can be shown, else the held-aside one. */
export const reportedId = (original: string | undefined, source: ReceiveSource, sequenceNumber: number): string =>
  original !== undefined && PRINTABLE_ID.test(original) ? original : heldMessageId(source, sequenceNumber);

/** Sends the bytes of a malformed message to the held-aside queue. The original is the caller's to delete. */
export function forwardToHeldAside(call: ServiceCall, heldAsideQueue: string, source: ReceiveSource, locked: LockedMessage) {
  const headers: Record<string, string> = {
    "content-type": "application/octet-stream",
    BrokerProperties: JSON.stringify({ MessageId: heldMessageId(source, locked.sequenceNumber), ContentType: "application/octet-stream" }),
    "srih-held-reason": "malformed",
  };
  if (locked.messageId !== undefined && PRINTABLE_ID.test(locked.messageId)) headers["srih-original-message-id"] = locked.messageId;
  return call({ method: "POST", path: `/${heldAsideQueue}/messages`, headers, body: locked.body, expect: [201] });
}

/** Why an item is held aside, or undefined: the connector never invents a reason (DEC-F040-12). */
export function heldAsideReason(
  item: { heldReason?: string; deadLetterReason?: string }, inHeldAsideQueue: boolean,
): HeldAsideReason | undefined {
  if (inHeldAsideQueue && item.heldReason === "malformed") return "malformed";
  return item.deadLetterReason === TOO_MANY_DELIVERIES ? "too_many_deliveries" : undefined;
}

export interface ListingContext {
  call: ServiceCall;
  contract: MessagingContract;
  settings: MessagingSettings;
  now: () => number;
}

interface Source {
  path: string;
  heldFrom: HeldAsideItem["heldFrom"];
}

/** Everything held aside, in the order the sources are read. */
function sourcesOf(settings: MessagingSettings): Source[] {
  const deadLetters = (path: string) => `${path}/$DeadLetterQueue`;
  const heldAside = `/${settings.heldAsideQueue}`;
  return [
    { path: deadLetters(sourcePath(settings, "queue")), heldFrom: "queue" },
    { path: deadLetters(sourcePath(settings, "subscription")), heldFrom: "subscription" },
    { path: heldAside, heldFrom: "held_aside_queue" },
    { path: deadLetters(heldAside), heldFrom: "held_aside_queue" },
  ];
}

interface Held {
  source: Source;
  locked: LockedMessage;
}

/**
 * Locks up to `maxItems` messages and only then unlocks them all, so one is never read twice and the next is not
 * hidden behind it.
 */
export async function listHeldAsideMessages(context: ListingContext, maxItems: number): Promise<Outcome<HeldAsideListing>> {
  const { held, truncated, failure } = await lockHeldAside(context, maxItems);
  const listing: HeldAsideListing = { items: [], truncated, unlisted: 0 };
  for (const { source, locked } of held) {
    const item = itemOf(source, locked);
    if (item) listing.items.push(item);
    else listing.unlisted += 1;
  }
  // Each is given back once; a lock that cannot be given back ends by itself.
  for (const { source, locked } of held) await settleLocked(context.call, source.path, locked, "give_back", context.now);

  if (!failure) return succeeded(listing);
  if (held.length === 0) return failure;
  return succeeded({ ...listing, interruptedBy: { category: failure.category, reason: failure.reason } });
}

async function lockHeldAside(context: ListingContext, maxItems: number): Promise<{ held: Held[]; truncated: boolean; failure?: Failure }> {
  const startedAt = context.now();
  const held: Held[] = [];
  for (const source of sourcesOf(context.settings)) {
    for (;;) {
      const outOfTime = context.now() - startedAt >= context.settings.callBudgetMilliseconds;
      if (held.length === maxItems || outOfTime) return { held, truncated: true };
      const reply = await peekLock(context.call, source.path);
      if (!reply.ok) return { held, truncated: false, failure: reply };
      if (reply.value.status === 204) break;
      const locked = readLockedMessage(context.contract, reply.value);
      if (!locked) return { held, truncated: false, failure: failed("bad_data") };
      held.push({ source, locked });
    }
  }
  return { held, truncated: false };
}

function itemOf(source: Source, locked: LockedMessage): HeldAsideItem | undefined {
  const reason = heldAsideReason(
    { heldReason: locked.headers["srih-held-reason"] as string | undefined, deadLetterReason: locked.deadLetterReason },
    source.heldFrom === "held_aside_queue",
  );
  if (!reason) return undefined;
  const originalId = locked.headers["srih-original-message-id"] as string | undefined;
  const messageId = originalId ?? locked.messageId ?? `HELD-${source.heldFrom === "subscription" ? "S" : "Q"}-${locked.sequenceNumber}`;
  return { messageId, reason, heldFrom: source.heldFrom };
}
