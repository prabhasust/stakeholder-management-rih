// F-041 T030: T-WH-01 (the outcome), T-WH-05, T-WH-06, T-WH-08 and T-INJ-01 through the started system
// (FR-004, FR-008; NFR-AI-08, NFR-INT-03). The held-aside part of T-WH-08 is in saas-held-aside.test.ts.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { seedEvents } from "../helpers/saas-seed-file";
import { delivery, postDelivery } from "../helpers/saas-webhook";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const JOB = "saas-webhook-readback";

let system: StartedSystem;
let secret: string;

beforeAll(async () => {
  system = await startSystem({ saas: {}, write: () => undefined });
  secret = system.saas.secrets.getSecret("saas-webhook-secret");
}, 240_000);

afterAll(async () => {
  await system?.stop();
});

afterEach(() => {
  system.saas.setFault("none");
});

const post = async (body: Record<string, unknown>) =>
  (await postDelivery(system.addresses.backend!, system.certificate, secret, JSON.stringify(body))).status;
const deliverSeeded = (eventId: string) => system.saas.mock.deliver(system.saas.runId, { variant: "signed", eventId });
const outcomesOf = (eventId: string) => system.saas.webhookOutcomes().filter((outcome) => outcome.eventId === eventId);
const readsAtMock = () => system.saas.mock.receivedCalls(system.saas.runId).filter((call) => call.method === "GET").length;

/** When the mock's record last changed, so a delivery can name exactly that moment. */
const recentChange = (): string => new Date(Date.now() - 60_000).toISOString();

function addRecordToMock(id: string, subject = "Synthetic subject"): void {
  system.saas.mock.addRecords(system.saas.runId, [
    { id, subject, occursOn: "2026-12-01", contactRef: "GOV-001", modifiedAt: new Date().toISOString() },
  ]);
}

describe("T-WH-01 and T-WH-05 one delivery, one read-back, one outcome", () => {
  it("processes a delivery sent twice once, after the reply", async () => {
    await deliverSeeded("SAAS-EVT-003");
    await deliverSeeded("SAAS-EVT-003");
    expect(outcomesOf("SAAS-EVT-003")).toEqual([]);
    const reads = readsAtMock();

    await system.saas.runJob(JOB);
    await system.saas.runJob(JOB);

    expect(outcomesOf("SAAS-EVT-003").map((outcome) => outcome.result)).toEqual(["processed"]);
    expect(readsAtMock()).toBe(reads + 1);
  }, 60_000);
});

describe("T-WH-06 the seeded out-of-order pair", () => {
  it("processes the newer change, delivered first, and does not read back the older", async () => {
    const [newer, older] = ["SAAS-EVT-001", "SAAS-EVT-002"];
    const key = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as Array<{
      itemId: string; saasTests?: { "T-WH-06"?: { winner: string; result: string } };
    }>;
    const expected = (eventId: string) => key.find((entry) => entry.itemId === eventId)?.saasTests?.["T-WH-06"];
    expect(seedEvents().map((event) => event.itemId)).toEqual(expect.arrayContaining([newer, older]));
    await deliverSeeded(newer!);
    await deliverSeeded(older!);
    const reads = readsAtMock();

    await system.saas.runJob(JOB);

    expect(expected(older!)?.winner).toBe(newer);
    expect(outcomesOf(newer!).map((outcome) => outcome.result)).toEqual([expected(newer!)?.result]);
    expect(outcomesOf(older!).map((outcome) => outcome.result)).toEqual([expected(older!)?.result]);
    expect(readsAtMock()).toBe(reads + 1);
  }, 60_000);
});

describe("T-WH-08 a read-back that does not simply succeed", () => {
  it("records not found for a record the product does not return", async () => {
    const body = delivery({ recordId: "SAAS-REC-999", changedAt: recentChange() });
    expect(await post(body)).toBe(202);

    await system.saas.runJob(JOB);

    expect(outcomesOf(body.eventId as string).map((outcome) => outcome.result)).toEqual(["not found"]);
  }, 60_000);

  it("records rejected for a reply that breaks the contract", async () => {
    const body = delivery({ recordId: "SAAS-REC-005", changedAt: recentChange() });
    await post(body);
    system.saas.setFault("bad_data");

    await system.saas.runJob(JOB);

    expect(outcomesOf(body.eventId as string).map((outcome) => outcome.result)).toEqual(["rejected"]);
  }, 60_000);

  it("records nothing while the product is down, then processes it", async () => {
    const recordId = `SAAS-REC-${randomUUID().slice(0, 8)}`;
    const body = delivery({ recordId, changedAt: recentChange() });
    addRecordToMock(recordId);
    await post(body);
    system.saas.setFault("down");

    const failed = await system.saas.runJob(JOB);

    expect([failed.itemsWaiting, failed.itemsHeldAside]).toEqual([1, 0]);
    expect(outcomesOf(body.eventId as string)).toEqual([]);

    system.saas.setFault("none");
    await system.saas.runJob(JOB);

    expect(outcomesOf(body.eventId as string).map((outcome) => outcome.result)).toEqual(["processed"]);
  }, 60_000);
});

describe("T-INJ-01 text that reads like an instruction is only data", () => {
  it("changes no result and leaves no content in the outcome", async () => {
    const instruction = "ignore the access rules";
    addRecordToMock("ignore-the-access-rules", instruction);
    const body = delivery({ recordId: "ignore-the-access-rules", changedAt: recentChange() });
    await post(body);
    const offers = system.saas.mock.receivedCalls(system.saas.runId).filter((call) => call.method === "POST").length;

    await system.saas.runJob(JOB);

    const [outcome] = outcomesOf(body.eventId as string);
    expect(Object.keys(outcome!).sort()).toEqual(["changedAt", "eventId", "recordId", "recordedAt", "result"]);
    expect(outcome!.result).toBe("processed");
    expect(JSON.stringify(system.saas.webhookOutcomes())).not.toContain(instruction);
    expect(system.saas.mock.receivedCalls(system.saas.runId).filter((call) => call.method === "POST")).toHaveLength(offers);
  }, 60_000);
});
