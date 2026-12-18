// F-041 T028: T-WH-01 (the 202), T-WH-05, T-WH-10, T-WH-11 and T-CTR-01 for webhook replies
// (FR-004, FR-005, FR-007; NFR-001).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { delivery, postDelivery, startWebhookBackend } from "../helpers/saas-webhook";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const contract = loadOpenApiContract("specs/041-saas-product-connector/contracts/saas-webhook.openapi.yaml");

let system: StartedSystem;
let secret: string;

beforeAll(async () => {
  system = await startSystem({ saas: {}, write: () => undefined });
  secret = system.saas.secrets.getSecret("saas-webhook-secret");
}, 240_000);

afterAll(async () => {
  await system?.stop();
});

const post = (body: string, signature?: string | null) =>
  postDelivery(system.addresses.backend!, system.certificate, secret, body, { signature });

describe("T-WH-01 a signed delivery", () => {
  it("is acknowledged with 202 before anything is processed", async () => {
    const before = await system.saas.webhookCounts();

    const reply = await post(JSON.stringify(delivery()));

    expect(reply.status).toBe(202);
    expect(contract.validate("Acknowledgement", reply.json())).toEqual([]);
    expect(await system.saas.webhookCounts()).toEqual({ accepted: before.accepted + 1, outcomes: before.outcomes });
  }, 60_000);
});

describe("T-WH-05 the same delivery twice", () => {
  it("is acknowledged twice and stored once", async () => {
    const before = await system.saas.webhookCounts();
    const body = JSON.stringify(delivery());

    expect((await post(body)).status).toBe(202);
    expect((await post(body)).status).toBe(202);

    expect((await system.saas.webhookCounts()).accepted).toBe(before.accepted + 1);
  }, 60_000);

  it("is refused and logged when it is signed with a secret that has since been replaced", async () => {
    let current = "test-only-old-secret";
    const backend = await startWebhookBackend({ secrets: { getSecret: () => current } });
    const body = JSON.stringify(delivery());
    const old = current;
    expect((await postDelivery(backend.address, backend.certificate, old, body)).status).toBe(202);

    current = "test-only-new-secret";
    const repeat = await postDelivery(backend.address, backend.certificate, old, body);
    await backend.close();

    expect(repeat.status).toBe(401);
    expect(backend.logLines).toMatchObject([{ eventType: "request.refused", reason: "signature_mismatch" }]);
  }, 60_000);
});

describe("T-WH-10 the started system serves the entry point", () => {
  it("accepts a seeded event the SaaS mock delivers", async () => {
    const replies = await system.saas.mock.deliver(system.saas.runId, { variant: "signed", eventId: "SAAS-EVT-003" });

    expect(replies).toEqual([{ eventId: "SAAS-EVT-003", status: 202 }]);
  }, 60_000);
});

describe("T-WH-11 an inbox that cannot store", () => {
  it("answers 503, acknowledges nothing, logs it and sends one event", async () => {
    const backend = await startWebhookBackend({
      secrets: new LocalVaultStandIn({ "saas-webhook-secret": "test-only-secret" }),
      inbox: { putOnce: async () => { throw new Error("full"); }, listUnprocessed: async () => [], count: async () => 0 },
    });

    const reply = await postDelivery(backend.address, backend.certificate, "test-only-secret", JSON.stringify(delivery()));
    const events = await backend.events();
    await backend.close();

    expect(reply.status).toBe(503);
    expect(contract.validate("Problem", reply.json())).toEqual([]);
    expect(backend.logLines).toMatchObject([{ eventType: "request.refused", reason: "inbox_unavailable" }]);
    expect(events.map((event) => event.type)).toEqual(["access.denied"]);
  }, 60_000);
});
