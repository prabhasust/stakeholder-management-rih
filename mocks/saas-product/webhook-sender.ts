// SM-09: sends seeded webhook events to the hub, correctly and wrongly. It signs with its own code and imports
// nothing from the hub, so the hub's checker is tested against a second implementation of the same rule.
import { createHmac, randomBytes } from "node:crypto";
import { request as httpsRequest } from "node:https";
import type { SaasStore, SeededEvent } from "./store";

export const DELIVERY_VARIANTS = ["signed", "repeat", "unsigned", "wrong_signature", "late", "out_of_order"] as const;
export type DeliveryVariant = typeof DELIVERY_VARIANTS[number];

/** Where the hub listens, and the certificate to trust for it. */
export interface WebhookTarget {
  url: string;
  certificatePem: string;
}

export interface DeliveryReply {
  eventId: string;
  status: number;
}

/** Older than the hub's 300-second window by one second. */
const LATE_BY_SECONDS = 301;

interface Prepared {
  eventId: string;
  body: string;
  signature?: string;
}

const sign = (secret: string, seconds: number, body: string): string =>
  `t=${seconds},v1=${createHmac("sha256", secret).update(`${seconds}.${body}`).digest("hex")}`;

function prepare(event: SeededEvent, variant: DeliveryVariant, secret: string): Prepared {
  // The seed's "SIMULATED DATA" marker is left out: the webhook contract allows no extra property.
  const body = JSON.stringify({ eventId: event.eventId, recordId: event.recordId, changedAt: event.changedAt, eventType: "record.changed" });
  const now = Math.floor(Date.now() / 1000);
  if (variant === "unsigned") return { eventId: event.eventId, body };
  if (variant === "wrong_signature") return { eventId: event.eventId, body, signature: sign(randomBytes(32).toString("hex"), now, body) };
  return { eventId: event.eventId, body, signature: sign(secret, variant === "late" ? now - LATE_BY_SECONDS : now, body) };
}

/** The events one control action sends, in the order it sends them. */
function eventsFor(store: SaasStore, variant: DeliveryVariant, eventId: string): SeededEvent[] {
  const event = store.events.find((candidate) => candidate.eventId === eventId);
  if (!event) throw new Error(`The SaaS seed has no event ${eventId}`);
  if (variant === "repeat") return [event, event];
  if (variant !== "out_of_order") return [event];
  const newerId = event.outOfOrderPairOf ?? event.eventId;
  const newer = store.events.find((candidate) => candidate.eventId === newerId);
  const older = store.events.find((candidate) => candidate.outOfOrderPairOf === newerId);
  if (!newer || !older) throw new Error(`The SaaS seed has no out-of-order pair for ${eventId}`);
  return [newer, older];
}

function post(target: WebhookTarget, delivery: Prepared): Promise<DeliveryReply> {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string> = { "content-type": "application/json", "content-length": String(Buffer.byteLength(delivery.body)) };
    if (delivery.signature) headers["SRIH-Signature"] = delivery.signature;
    const outgoing = httpsRequest(target.url, { method: "POST", headers, ca: target.certificatePem, minVersion: "TLSv1.2" }, (incoming) => {
      incoming.resume();
      incoming.on("end", () => resolve({ eventId: delivery.eventId, status: incoming.statusCode ?? 0 }));
    });
    outgoing.on("error", reject);
    outgoing.end(delivery.body);
  });
}

export async function sendDeliveries(
  store: SaasStore,
  target: WebhookTarget,
  secret: string,
  action: { variant: DeliveryVariant; eventId: string },
): Promise<DeliveryReply[]> {
  const replies: DeliveryReply[] = [];
  for (const event of eventsFor(store, action.variant, action.eventId)) {
    store.webhookDeliveriesSent += 1;
    replies.push(await post(target, prepare(event, action.variant, secret)));
  }
  return replies;
}
