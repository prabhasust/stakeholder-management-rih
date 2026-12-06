// Checks a change notification body from the calendar service, one entry at a time (FR-009, FR-010, MS-11;
// contracts/outlook-ports.md "takeNotification, one entry at a time"; DEC-F017-22, DEC-F017-23).
// One body may carry entries for several subscriptions, and so for several users, because every subscription uses the
// one receiving address. The caller (F-018) holds each subscription's client state and opt-in state and gives a lookup;
// the connector keeps nothing. For each entry, in this order: unknown subscription -> client state -> opt-in.
import { createHash, timingSafeEqual } from "node:crypto";
import { checkSchema } from "./graph-client";
import type { ExpectedSubscription, NotificationOutcome, NotificationRefusalRule, SubscriptionLookup } from "./port";
import { makeFailure } from "./vendor-errors";

/** The largest body taken (port contract). A larger one is bad data before any lookup. */
export const MAX_NOTIFICATION_BYTES = 65_536;

interface GraphNotification {
  subscriptionId: string;
  clientState: string | null;
  changeType: "created" | "updated" | "deleted";
  resourceData: { id: string };
}

/**
 * Compares two client states in constant time. Both are hashed first, so neither their length nor where they differ
 * shows in how long the compare takes.
 */
function sameClientState(sent: string, expected: string): boolean {
  const digest = (text: string) => createHash("sha256").update(text, "utf8").digest();
  return timingSafeEqual(digest(sent), digest(expected));
}

/**
 * The caller's answer for one subscription, or null when it answers null, fails, answers something that is not an
 * expected subscription, or has not answered within the time limit (fail closed, threat D-04).
 */
async function lookUpWithin(lookup: SubscriptionLookup, subscriptionRef: string, limitMilliseconds: number): Promise<ExpectedSubscription | null> {
  let timer: NodeJS.Timeout | undefined;
  const tooLate = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), limitMilliseconds); });
  const answer = Promise.resolve()
    .then(() => lookup(subscriptionRef))
    .catch(() => null);
  try {
    const found = await Promise.race([answer, tooLate]);
    const isExpected = typeof found?.clientState === "string" && typeof found.optInState === "string";
    return isExpected ? found : null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Checks a body against the contract, then each entry against the caller's lookup. `onRefused` is called once per
 * refused entry, with its rule only. A body that fails the contract or the size limit is bad data, before any lookup.
 */
export async function checkNotification(
  notification: unknown,
  lookup: SubscriptionLookup,
  limitMilliseconds: number,
  onRefused: (ruleId: NotificationRefusalRule) => void,
): Promise<NotificationOutcome> {
  const text = JSON.stringify(notification);
  if (text === undefined || Buffer.byteLength(text, "utf8") > MAX_NOTIFICATION_BYTES) throw makeFailure("bad_data");
  const entries = (checkSchema("NotificationCollection", notification) as { value: GraphNotification[] }).value;

  // One lookup per distinct subscription, all together, each under the time limit.
  const references = [...new Set(entries.map((entry) => entry.subscriptionId))];
  const answers = await Promise.all(references.map((reference) => lookUpWithin(lookup, reference, limitMilliseconds)));
  const expected = new Map(references.map((reference, index) => [reference, answers[index]]));

  const outcome: NotificationOutcome = { items: [], refusedCount: 0, refused: [] };
  for (const entry of entries) {
    const known = expected.get(entry.subscriptionId) ?? null;
    let ruleId: NotificationRefusalRule | undefined;
    if (known === null) ruleId = "unknown_subscription";
    else if (entry.clientState === null || !sameClientState(entry.clientState, known.clientState)) ruleId = "client_state_mismatch";
    else if (known.optInState !== "opted_in") ruleId = "opted_out";

    if (ruleId) {
      outcome.refused.push({ subscriptionRef: entry.subscriptionId, ruleId });
      outcome.refusedCount += 1;
      onRefused(ruleId);
    } else {
      // Only the references are carried on; nothing else of the entry (P-02).
      outcome.items.push({ subscriptionRef: entry.subscriptionId, changeType: entry.changeType, eventRef: entry.resourceData.id });
    }
  }
  return outcome;
}
