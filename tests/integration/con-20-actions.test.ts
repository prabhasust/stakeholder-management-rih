// T044 (F-039 FR-004, FR-006, FR-010, FR-013, FR-020, FR-025, FR-034, NFR-INT-08): the app action door through the started
// system, as a Power App calls it. T-CALLER-03: the closed list of reads. T-FLT-11: a malformed call is a 400 and the
// connector's category is bad_data. T-FLT-12: each call is decided again. T-LOC-01 and T-MODE-01 part (a) for CON-20.
// The filter's own rules (PAR-01 to PAR-06) are in tests/unit/con-20-reply-filter.test.ts. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createPowerAppsDoor } from "../../connectors/power-apps";
import { statusOfCategory } from "../../connectors/power-apps/error-category";
import { simulatedPowerAppsSettings } from "../../connectors/power-apps/settings";
import { seededUsersWithGroups } from "../support/seeded-access-settings";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const VIEW = { dataClasses: ["public", "general", "general-personal"], residency: "Australia" };
const engager = () => seededUsersWithGroups().find((user) => user.roles.includes("engager") && user.groupIds.length > 0)!.hubUserId;
const ACTIONS = "/api/v1/app-actions";

let system: StartedSystem;
const call = (token: string, path: string, method = "GET") =>
  sendRequest(system.certificate, `${system.addresses.backend}${path}`, { method, headers: { authorization: `Bearer ${token}` } });

/** Runs `work` while the hub's log lines (standard output) are collected. */
async function withLog<Result>(work: () => Promise<Result>): Promise<{ result: Result; lines: string[] }> {
  const lines: string[] = [];
  const spy = vi.spyOn(process.stdout, "write").mockImplementation((chunk: string | Uint8Array) => { lines.push(String(chunk)); return true; });
  try { return { result: await work(), lines }; } finally { spy.mockRestore(); }
}

describe("T-CALLER-03, T-FLT-11 [FR-004, FR-010] the closed list and malformed calls, as catalogued", () => {
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("T-CALLER-03 an action that is not offered is 403, logged action_not_offered, and POST, PATCH and DELETE are 404", async () => {
    const token = await system.powerAppTokenFor(engager());
    const { result, lines } = await withLog(async () => call(token, `${ACTIONS}/create-person`));
    expect(result.status).toBe(403);
    expect(result.json()).toMatchObject({ type: "urn:srih:problem:not_allowed" });
    expect(lines.some((line) => line.includes("action_not_offered"))).toBe(true);
    for (const method of ["POST", "PATCH", "DELETE"]) expect((await call(token, `${ACTIONS}/list-stakeholders`, method)).status, method).toBe(404);
    const writes = system.records.requestLog().filter((entry) => /^(create|update|delete|apply|change|archive)/i.test(entry.outcome));
    expect(writes).toEqual([]);
  }, 60_000);

  it("T-FLT-11 an unknown parameter, a bad id and a bad page size are 400 bad_request, logged, and nothing changes", async () => {
    const token = await system.powerAppTokenFor(engager());
    const bad = [
      `${ACTIONS}/list-stakeholders?unknown=1`, `${ACTIONS}/list-stakeholders?id=${randomUUID()}`, `${ACTIONS}/list-stakeholders?pageSize=51`,
      `${ACTIONS}/list-stakeholders?pageSize=0`, `${ACTIONS}/read-person`, `${ACTIONS}/read-person?id=not-a-uuid`,
      `${ACTIONS}/read-person?id=${randomUUID()}&pageSize=5`, `${ACTIONS}/list-stakeholders?kind=other`,
    ];
    for (const path of bad) {
      const { result, lines } = await withLog(() => call(token, path));
      expect(result.status, path).toBe(400);
      expect(result.json(), path).toMatchObject({ type: "urn:srih:problem:bad_request" });
      expect(lines.some((line) => line.includes('"reason":"bad_request"')), path).toBe(true);
    }
    // The connector's category for such a call is bad_data: one table gives both forms.
    expect(statusOfCategory("bad_data")).toBe(400);
    expect(system.records.requestLog().filter((entry) => /^(create|update|delete|apply|change|archive)/i.test(entry.outcome))).toEqual([]);
  }, 60_000);

  it("T-LOC-01 an allowed call as catalogued is 200 with no items, heldBack no_class_approved, whatever the page size", async () => {
    const token = await system.powerAppTokenFor(engager());
    const reply = await call(token, `${ACTIONS}/list-stakeholders?pageSize=5`);
    expect(reply.status).toBe(200);
    expect(reply.json()).toEqual({ action: "list-stakeholders", items: [], nextCursor: null, heldBack: "no_class_approved" });
  }, 60_000);
});

describe("T-LOC-01, T-FLT-12 [FR-013, FR-020] a location held back, and each call decided again", () => {
  beforeAll(async () => { system = await startSystem({ write: () => undefined, powerApps: { testOnlyCatalogueEntry: VIEW } }); }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("T-FLT-12 the same call twice is decided twice: nothing is kept between them", async () => {
    const token = await system.powerAppTokenFor(engager());
    const first = await call(token, `${ACTIONS}/list-stakeholders?pageSize=5`);
    const second = await call(token, `${ACTIONS}/list-stakeholders?pageSize=5`);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(first.json().items.length).toBeGreaterThan(0);
    expect(second.json().items).toEqual(first.json().items);
    // Each call read the register again, as the user (one settings read each, so the store saw both).
    const reads = system.records.requestLog().filter((entry) => /^listRecords:/.test(entry.outcome));
    expect(reads.length).toBeGreaterThanOrEqual(2);
  }, 60_000);
});

describe("T-LOC-01 [FR-013] classes approved but no recorded Australian location", () => {
  beforeAll(async () => { system = await startSystem({ write: () => undefined, powerApps: { testOnlyCatalogueEntry: { dataClasses: ["general"], residency: "<must be Australia>" } } }); }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("holds everything back as location_not_approved", async () => {
    const reply = await call(await system.powerAppTokenFor(engager()), `${ACTIONS}/list-stakeholders`);
    expect(reply.status).toBe(200);
    expect(reply.json()).toEqual({ action: "list-stakeholders", items: [], nextCursor: null, heldBack: "location_not_approved" });
  }, 60_000);
});

describe("T-MODE-01 (a) [FR-016] live mode: the door is off", () => {
  it("a live-mode door refuses every call and says so once, with no catalogue read", () => {
    const lines: unknown[] = [];
    const door = createPowerAppsDoor(simulatedPowerAppsSettings({ mode: "live", environment: "client" }), { diagnostics: (line) => lines.push(line) });
    expect(door.enabled).toBe(false);
    expect(lines).toEqual([{ target: "CON-20", event: "connector_disabled", reason: "live_refused" }]);
    return expect(door.health()).resolves.toEqual({ state: "unknown", mode: "disabled" });
  });

  it("the test-only catalogue view is refused outside simulated mode", () => {
    expect(() => createPowerAppsDoor(simulatedPowerAppsSettings({ mode: "sandbox", environment: "sandbox" }), { testOnlyCatalogueEntry: VIEW })).toThrow(/test-only catalogue view is refused/);
  });
});
