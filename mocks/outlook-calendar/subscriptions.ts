// OM-05, the calendar mock's subscriptions and change notifications (calendar-mock.md; DEC-F017-05, MS-10, MS-11):
//   - a subscription is made only after its receiving address echoes a validation token within 10,000 ms;
//   - the address must be on this computer (https://127.0.0.1:* or https://localhost:*);
//   - it expires at the earlier of the asked time and 4,230 minutes from now, on the run's clock;
//   - each change to the owner's calendar is posted to every active subscription of that owner, one body per address
//     with one entry per subscription (at most 100 entries a body); nothing after expiry or removal;
//   - only the maker may renew or remove it; anyone else gets 404.
// A notification carries ids only, never a subject, body, attendee, location or time.
import { randomBytes, randomUUID } from "node:crypto";
import { request } from "node:https";
import type { ChangeType } from "./calendar-store";

export const MAX_SUBSCRIPTION_MINUTES = 4230;
export const VALIDATION_TIMEOUT_MILLISECONDS = 10_000;
const MAX_ENTRIES_PER_BODY = 100;
const DELIVERY_TIMEOUT_MILLISECONDS = 10_000;

export interface MockSubscription {
  id: string;
  ownerUserId: string;
  notificationUrl: string;
  clientState: string;
  resource: string;
  changeType: string;
  expiresAt: number;
  state: "active" | "removed";
}

/** The Subscription body the contract declares. */
export function subscriptionReply(subscription: MockSubscription): Record<string, unknown> {
  return {
    id: subscription.id,
    resource: subscription.resource,
    changeType: subscription.changeType,
    notificationUrl: subscription.notificationUrl,
    expirationDateTime: new Date(subscription.expiresAt).toISOString(),
    clientState: subscription.clientState,
  };
}

/** The expiry a subscription gets: never more than 4,230 minutes from now. */
export function cappedExpiry(askedMilliseconds: number, nowMilliseconds: number): number {
  return Math.min(askedMilliseconds, nowMilliseconds + MAX_SUBSCRIPTION_MINUTES * 60_000);
}

/** One HTTPS POST to a loopback receiver, trusting only the local certificate. Resolves with the status and text. */
function post(url: string, body: string, certificatePem: string, contentType: string): Promise<{ status: number; text: string }> {
  return new Promise((resolve) => {
    const bytes = Buffer.from(body, "utf8");
    const outgoing = request(url, {
      method: "POST",
      ca: certificatePem,
      minVersion: "TLSv1.2",
      timeout: DELIVERY_TIMEOUT_MILLISECONDS,
      headers: { "Content-Type": contentType, "Content-Length": String(bytes.length) },
    }, (reply) => {
      const chunks: Buffer[] = [];
      reply.on("data", (chunk: Buffer) => chunks.push(chunk));
      reply.on("end", () => resolve({ status: reply.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") }));
    });
    // A receiver that cannot be reached, or does not answer in time, counts as no answer.
    outgoing.on("timeout", () => outgoing.destroy());
    outgoing.on("error", () => resolve({ status: 0, text: "" }));
    outgoing.end(bytes);
  });
}

/** True when the receiving address echoes a fresh validation token with 200 within 10,000 ms. */
export async function addressEchoes(notificationUrl: string, certificatePem: string): Promise<boolean> {
  const validationToken = randomBytes(24).toString("base64url");
  const url = new URL(notificationUrl);
  url.searchParams.set("validationToken", validationToken);
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<{ status: number; text: string }>((resolve) => {
    timer = setTimeout(() => resolve({ status: 0, text: "" }), VALIDATION_TIMEOUT_MILLISECONDS);
  });
  try {
    const answer = await Promise.race([post(url.toString(), "", certificatePem, "text/plain"), timeout]);
    return answer.status === 200 && answer.text === validationToken;
  } finally {
    // Cleared at once, so a quick answer leaves no 10 s timer holding the process open (mid-build decision 3).
    clearTimeout(timer);
  }
}

/** Every subscription of every run, by run. A reset or an end of a run removes all of that run's subscriptions. */
export class SubscriptionBook {
  private readonly byRun = new Map<string, MockSubscription[]>();

  public add(runId: string, subscription: Omit<MockSubscription, "id" | "state">): MockSubscription {
    const made: MockSubscription = { ...subscription, id: randomUUID(), state: "active" };
    this.byRun.set(runId, [...(this.byRun.get(runId) ?? []), made]);
    return made;
  }

  /** The maker's own live subscription, or undefined (another user's id gets the same answer as a missing one). */
  public ownActive(runId: string, ownerUserId: string, id: string, nowMilliseconds: number): MockSubscription | undefined {
    return (this.byRun.get(runId) ?? []).find((subscription) =>
      subscription.id === id && subscription.ownerUserId === ownerUserId && isLive(subscription, nowMilliseconds));
  }

  public activeCount(runId: string, nowMilliseconds: number): number {
    return (this.byRun.get(runId) ?? []).filter((subscription) => isLive(subscription, nowMilliseconds)).length;
  }

  public clearRun(runId: string): void {
    this.byRun.delete(runId);
  }

  /**
   * Posts one change to every live subscription of the owner: one body per receiving address, one entry per
   * subscription. Resolves when every post has been answered or has failed.
   */
  public async notify(runId: string, ownerUserId: string, eventId: string, changeType: ChangeType, nowMilliseconds: number, certificatePem: string): Promise<void> {
    const live = (this.byRun.get(runId) ?? []).filter((subscription) => subscription.ownerUserId === ownerUserId && isLive(subscription, nowMilliseconds));
    const byAddress = new Map<string, MockSubscription[]>();
    for (const subscription of live) byAddress.set(subscription.notificationUrl, [...(byAddress.get(subscription.notificationUrl) ?? []), subscription]);
    const posts: Array<Promise<unknown>> = [];
    for (const [address, subscriptions] of byAddress) {
      for (let start = 0; start < subscriptions.length; start += MAX_ENTRIES_PER_BODY) {
        const value = subscriptions.slice(start, start + MAX_ENTRIES_PER_BODY).map((subscription) => ({
          subscriptionId: subscription.id,
          clientState: subscription.clientState,
          changeType,
          resource: `me/events/${eventId}`,
          resourceData: { id: eventId },
          subscriptionExpirationDateTime: new Date(subscription.expiresAt).toISOString(),
        }));
        posts.push(post(address, JSON.stringify({ value }), certificatePem, "application/json"));
      }
    }
    await Promise.all(posts);
  }
}

function isLive(subscription: MockSubscription, nowMilliseconds: number): boolean {
  return subscription.state === "active" && subscription.expiresAt > nowMilliseconds;
}
