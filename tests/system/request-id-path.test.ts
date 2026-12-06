// T017 (TS-24, P-04, DC-08; FR-033, SIM-MCK-12): one request id followed through four logs on the started system:
// the request itself, the backend's log line, the record store connector's diagnostic line and the records mock's
// request log. No search keyword appears in any log line or address, and for a user without the column profile no
// masked or opinion value appears in any backend, connector or mock log line.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { frameworkKey } from "../helpers/framework-key";
import { listDoor, recordDoor, searchDoor, userWithoutColumnProfile, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
let lines: string[] = [];
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Captures everything written to standard output while one call runs: the backend and connector log there. */
async function capturing(call: () => Promise<DoorReply>): Promise<DoorReply> {
  lines = [];
  const original = process.stdout.write.bind(process.stdout);
  const spy = vi.spyOn(process.stdout, "write").mockImplementation(((chunk: string | Uint8Array, ...rest: unknown[]) => {
    lines.push(...String(chunk).split("\n").filter((line) => line !== ""));
    return original(chunk as never, ...(rest as []));
  }) as typeof process.stdout.write);
  try {
    return await call();
  } finally {
    spy.mockRestore();
  }
}
afterEach(() => { lines = []; });

function expectFourLogs(reply: DoorReply, label: string): void {
  expect(reply.status, label).toBe(200);
  expect(reply.headers["x-request-id"], label).toBe(reply.requestId);
  const backendLines = lines.filter((line) => line.includes(reply.requestId) && line.includes("sign_in.succeeded"));
  expect(backendLines, `${label}: backend log line`).toHaveLength(1);
  const connectorLines = lines.filter((line) => line.includes(reply.requestId) && line.includes("record-store-connector"));
  expect(connectorLines.length, `${label}: connector diagnostic line`).toBeGreaterThan(0);
  const mockEntries = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId);
  expect(mockEntries.length, `${label}: records mock request log`).toBeGreaterThan(0);
}

describe("TS-24 one request id through four logs", () => {
  it("fr_033 a list, a record and a search request each carry the same id in all four logs", async () => {
    const entry = frameworkKey().lists[0].users[0];
    const token = await system.tokenFor(entry.user);
    expectFourLogs(await capturing(() => listDoor(system, token, "issue", { fields: ["title"] })), "list");
    expectFourLogs(await capturing(() => recordDoor(system, token, "issue", entry.visible[0].id, ["title"])), "record");
    expectFourLogs(await capturing(() => searchDoor(system, token, "issue", { keyword: "bulk issue 10", fields: ["title"] })), "search");
  });

  it("fr_033 no keyword appears in any log line, mock log entry or address", async () => {
    const entry = frameworkKey().lists[0].users[0];
    const token = await system.tokenFor(entry.user);
    const keyword = "bulk issue 10";
    const reply = await capturing(() => searchDoor(system, token, "issue", { keyword, fields: ["title"] }));
    expect(reply.status).toBe(200);
    expect(lines.filter((line) => line.toLowerCase().includes(keyword))).toEqual([]);
    expect(JSON.stringify(system.records.requestLog()).toLowerCase()).not.toContain(keyword);
  });

  it("dc_08 for a user without the column profile, no masked or opinion value appears in any log", async () => {
    const noProfile = userWithoutColumnProfile();
    const token = await system.tokenFor(noProfile.hubUserId);
    const page = await listDoor(system, token, "interaction", { fields: ["subject"], pageSize: 5 });
    expect(page.status).toBe(200);
    for (const record of page.body.records as Array<{ id: string }>) {
      const stored = system.records.readRow("srih_interactions", record.id) ?? {};
      const opinionValues = Object.entries(stored)
        .filter(([column, value]) => /notes|stakeholderviews|sentiment/.test(column) && typeof value === "string" && value.length > 3)
        .map(([, value]) => String(value));
      const reply = await capturing(() => recordDoor(system, token, "interaction", record.id, ["subject", "notes", "stakeholderViews", "sentiment"]));
      expect(reply.status).toBe(200);
      for (const value of opinionValues) {
        expect(reply.text).not.toContain(value);
        expect(lines.filter((line) => line.includes(value))).toEqual([]);
        expect(JSON.stringify(system.records.requestLog())).not.toContain(value);
      }
    }
  });
});
