// T-MCK-01 (F-040 FR-022, SC-008): the started system serves the messaging mock, seeded, with no network, and the
// identity mock issues CON-22's own token. `startSystem()` starts the same list as `npm run start:local`.
import "../support/offline-setup";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

async function receiveFromQueue(token: string) {
  return sendRequest(system.certificate, `${system.messaging.url}/srih-hub-events/messages/head`, {
    method: "POST", headers: { authorization: `Bearer ${token}`, "x-ms-client-request-id": randomUUID(), "content-length": "0" },
  });
}

describe("t_mck_01 the messaging mock in the started system", () => {
  it("is one ready part that replaces the readiness-only mock-SYS-020, within five minutes", () => {
    expect(system.partNames).toContain("messaging-mock");
    expect(system.partNames).not.toContain("mock-SYS-020");
    expect(system.addresses["messaging-mock"]).toBe(system.messaging.url);
    expect(system.readySeconds).toBeLessThan(300);
  });

  it("holds the seed and takes the token the identity mock issues for CON-22", async () => {
    const view = system.messaging.mock.statusView(system.messaging.runId);
    expect(view.entities.find((entity) => entity.entity === "srih-hub-events")?.count).toBe(11);
    expect(view.entities.find((entity) => entity.entity.endsWith("/srih-hub-events-sub"))?.count).toBe(9);
    const health = await sendRequest(system.certificate, `${system.messaging.url}/_srih/health`);
    expect(health.status).toBe(200);
    const received = await receiveFromQueue(await system.messaging.tokenFor("https://servicebus.azure.net"));
    expect(received.status).toBe(201);
  });

  it("is returned to its seed by the same reset as every mock, after which a new token works", async () => {
    await system.resetMocks();
    expect(system.messaging.mock.statusView(system.messaging.runId).entities[0].count).toBe(11);
    expect((await receiveFromQueue(await system.messaging.tokenFor("https://servicebus.azure.net"))).status).toBe(201);
  });
});
