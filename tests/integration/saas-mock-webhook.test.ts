// F-041 T009: T-MCK-07, the webhooks the SaaS mock can send (FR-019, FR-020, SIM-MCK-05, rule SM-09). The receiver
// here checks each signature with its own code, so the mock and the hub's checker are never one piece of code.
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import type { DeliveryVariant } from "../../mocks/saas-product/webhook-sender";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { startSaasMock, TEST_WEBHOOK_SECRET, type SaasMockHarness } from "../helpers/saas-mock-harness";
import { seedEvents } from "../helpers/saas-seed-file";

const contract = loadOpenApiContract("specs/041-saas-product-connector/contracts/saas-webhook.openapi.yaml");
const received: Array<{ signature: string | undefined; body: string; at: number }> = [];
let receiver: Server;
let harness: SaasMockHarness;

beforeAll(async () => {
  const files = createLocalCertificate();
  const certificatePem = readFileSync(files.certificatePath, "utf8");
  receiver = createServer({ key: readFileSync(files.keyPath), cert: certificatePem }, (request, response) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      received.push({ signature: request.headers["srih-signature"] as string | undefined, body: Buffer.concat(chunks).toString("utf8"), at: Date.now() });
      response.writeHead(202, { "content-type": "application/json" });
      response.end(JSON.stringify({ status: "accepted" }));
    });
  });
  await new Promise<void>((resolve) => receiver.listen(0, "127.0.0.1", resolve));
  const url = `https://127.0.0.1:${(receiver.address() as AddressInfo).port}/webhooks/saas`;
  harness = await startSaasMock({ webhookTarget: () => ({ url, certificatePem }) });
});

afterAll(async () => {
  await harness.close();
  receiver.closeAllConnections();
  await new Promise<void>((resolve) => receiver.close(() => resolve()));
});

beforeEach(() => {
  received.length = 0;
});

/** What the signature header claims and whether it is true, worked out here. */
function check(delivery: { signature: string | undefined; body: string; at: number }): { valid: boolean; ageSeconds: number } | undefined {
  const match = /^t=([0-9]+),v1=([0-9a-f]{64})$/.exec(delivery.signature ?? "");
  if (!match) return undefined;
  const expected = createHmac("sha256", TEST_WEBHOOK_SECRET).update(`${match[1]}.${delivery.body}`).digest("hex");
  return { valid: match[2] === expected, ageSeconds: Math.round(delivery.at / 1000 - Number(match[1])) };
}

const deliver = (variant: DeliveryVariant, eventId = "SAAS-EVT-001") => harness.mock.deliver(harness.runId, { variant, eventId });

describe("T-MCK-07 every kind of delivery", () => {
  it("signed: one delivery the receiver can verify, valid against the contract, with no marker", async () => {
    const replies = await deliver("signed");

    expect(replies).toEqual([{ eventId: "SAAS-EVT-001", status: 202 }]);
    expect(check(received[0]!)).toMatchObject({ valid: true });
    expect(Math.abs(check(received[0]!)!.ageSeconds)).toBeLessThanOrEqual(2);
    expect(contract.validate("WebhookDelivery", JSON.parse(received[0]!.body))).toEqual([]);
    expect(received[0]!.body).not.toContain("SIMULATED");
  });

  it("repeat: the same delivery twice", async () => {
    await deliver("repeat");

    expect(received).toHaveLength(2);
    expect(received[1]!.body).toBe(received[0]!.body);
    expect(check(received[1]!)).toMatchObject({ valid: true });
  });

  it("unsigned: no signature header", async () => {
    await deliver("unsigned");

    expect(received[0]!.signature).toBeUndefined();
  });

  it("wrong_signature: a well-formed header that does not verify", async () => {
    await deliver("wrong_signature");

    expect(check(received[0]!)).toMatchObject({ valid: false });
  });

  it("late: correctly signed with a sending time 301 seconds old", async () => {
    await deliver("late");

    const result = check(received[0]!)!;
    expect(result.valid).toBe(true);
    expect(result.ageSeconds).toBeGreaterThanOrEqual(301);
    expect(result.ageSeconds).toBeLessThanOrEqual(303);
  });

  it("out_of_order: the newer change of a pair first, then the older", async () => {
    const older = seedEvents().find((event) => event.mockSeedForm.outOfOrderPairOf !== undefined)!;
    const newerId = String(older.mockSeedForm.outOfOrderPairOf);

    await deliver("out_of_order", newerId);

    const bodies = received.map((delivery) => JSON.parse(delivery.body) as { eventId: string; changedAt: string });
    expect(bodies.map((body) => body.eventId)).toEqual([newerId, older.itemId]);
    expect(Date.parse(bodies[0]!.changedAt)).toBeGreaterThan(Date.parse(bodies[1]!.changedAt));
  });

  it("counts what it sent", async () => {
    const before = harness.mock.statusView(harness.runId).webhookDeliveriesSent;

    await deliver("repeat");

    expect(harness.mock.statusView(harness.runId).webhookDeliveriesSent).toBe(before + 2);
  });
});
