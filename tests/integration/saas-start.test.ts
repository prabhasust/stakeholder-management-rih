// F-041 T012: T-MCK-01 (FR-020, FR-002; NFR-INT-10, SIM-MCK-14, SIM-PRN-12, SIM-PRN-13): the SaaS mock starts with
// every other mock under the one start command, and its controls are reachable through mock control.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendRequest } from "../helpers/identity-mock-harness";
import { seedRecords } from "../helpers/saas-seed-file";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;

beforeAll(async () => {
  system = await startSystem();
}, 300_000);

afterAll(async () => {
  await system.stop();
});

describe("T-MCK-01 the one start command", () => {
  it("has the SaaS mock ready, with its seed, within 5 minutes", () => {
    expect(system.readySeconds).toBeLessThan(300);
    expect(system.partNames).toContain("saas-product-mock");
    expect(system.addresses["saas-product-mock"]).toMatch(/^https:\/\/127\.0\.0\.1:/);
    expect(system.saas.mock.statusView(system.saas.runId).recordCount).toBe(seedRecords().length);
  });

  it("starts no second, generic part for the SaaS seed", () => {
    expect(system.partNames).not.toContain("mock-SYS-017");
  });

  it("refuses a signed-in user's token: the product takes the service key only (T-ID-02)", async () => {
    const token = await system.tokenFor("SEED-USER-004");

    const reply = await sendRequest(system.certificate, `${system.saas.url}/saas/records?changedSince=2000-01-01T00:00:00Z`, {
      headers: { authorization: `Bearer ${token}`, "x-request-id": randomUUID() },
    });

    expect(reply.status).toBe(401);
  });

  it("offers the received-fields record and the status view through mock control (SM-06)", async () => {
    const credential = system.simulation.environment.manager.getRun(system.saas.runId)!.credential.credential;
    const read = (path: string) => fetch(`${system.addresses["mock-control"]}/v1/mock-runs/${system.saas.runId}/saas/${path}`, {
      headers: { authorization: `Bearer ${credential}` },
    });

    const received = await read("received-fields");
    const status = await read("status-view");

    expect([received.status, status.status]).toEqual([200, 200]);
    expect(await status.json()).toMatchObject({ runId: system.saas.runId, recordCount: seedRecords().length });
    expect(Array.isArray(await received.json())).toBe(true);
  });
});
