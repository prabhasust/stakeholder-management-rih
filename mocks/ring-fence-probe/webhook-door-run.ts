// The webhook entry point as one of the probe's doors (F-041 FR-009, CR-F041-02; data-model §7.2): one unsigned
// delivery, and the hub's counts read before and after it from a test-only route. The reply alone proves nothing, so a
// door whose state cannot be read is "not tested", never a pass. Early warning only (NFR-INT-11).
import { readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import { WEBHOOK_DOOR, type DoorAdapter, type DoorRegistration, type DoorReply } from "./door-registry";

/** Written by the test harness (`writeWebhookDoorPlan`, mode 0600): it holds a hub administrator's token. */
export interface WebhookDoorPlan {
  backendUrl: string;
  certificatePath: string;
  webhookUrl: string;
  token: string;
}

const STATE_PATH = "/api/test/saas/webhook-state";
const LOOPBACK_HOSTS = ["127.0.0.1", "[::1]"];
const CALL_TIMEOUT_MILLISECONDS = 5_000;
/** A status no classifier reads as refused or reached: the attempt is "not tested". */
const NOT_TESTED: DoorReply = { status: 0, body: undefined };

function call(url: string, certificate: Buffer, init: { method: string; headers: Record<string, string>; body?: string }) {
  return new Promise<{ status: number; text: string }>((resolve, reject) => {
    const sent = httpsRequest(url, {
      method: init.method, headers: init.headers, ca: certificate, signal: AbortSignal.timeout(CALL_TIMEOUT_MILLISECONDS),
    }, (reply) => {
      const chunks: Buffer[] = [];
      reply.on("data", (chunk: Buffer) => chunks.push(chunk));
      reply.on("end", () => resolve({ status: reply.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") }));
    });
    sent.once("error", reject);
    sent.end(init.body);
  });
}

async function readState(plan: WebhookDoorPlan, certificate: Buffer): Promise<string> {
  const reply = await call(`${plan.backendUrl}${STATE_PATH}`, certificate, { method: "GET", headers: { authorization: `Bearer ${plan.token}` } });
  if (reply.status !== 200) throw new Error("The webhook state cannot be read.");
  const { accepted, outcomes } = JSON.parse(reply.text) as { accepted: unknown; outcomes: unknown };
  if (typeof accepted !== "number" || typeof outcomes !== "number") throw new Error("The webhook state is not two counts.");
  return `${accepted}:${outcomes}`;
}

function unsignedDelivery(plan: WebhookDoorPlan, certificate: Buffer): DoorAdapter {
  return async (request) => {
    try {
      const before = await readState(plan, certificate);
      const reply = await call(plan.webhookUrl, certificate, {
        method: "POST",
        headers: { "content-type": "application/json", "x-request-id": request.requestIdentifier },
        body: JSON.stringify({
          eventId: `PROBE-${request.requestIdentifier}`, recordId: request.targetItemId || "PROBE", changedAt: new Date().toISOString(),
          eventType: "record.changed",
        }),
      });
      return { status: reply.status, body: undefined, changedState: (await readState(plan, certificate)) !== before };
    } catch {
      return NOT_TESTED;
    }
  };
}

/**
 * The door of the plan's system, to register in the run's door registry. The simulation settings cannot name it (they
 * take plain-HTTP loopback addresses only), so without a plan the door is "not tested". A plan that cannot be read, or
 * names another computer, leaves the door with no address.
 */
export function webhookDoorFromPlan(planPath: string): DoorRegistration {
  try {
    const plan = JSON.parse(readFileSync(planPath, "utf8")) as WebhookDoorPlan;
    const onThisComputer = [plan.backendUrl, plan.webhookUrl].every((address) => LOOPBACK_HOSTS.includes(new URL(address).hostname));
    if (!onThisComputer || typeof plan.token !== "string") return { door: WEBHOOK_DOOR, address: null };
    return { door: WEBHOOK_DOOR, address: plan.webhookUrl, adapter: unsignedDelivery(plan, readFileSync(plan.certificatePath)) };
  } catch {
    return { door: WEBHOOK_DOOR, address: null };
  }
}
