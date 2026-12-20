// F-023 T068 (TS-10; FR-006, FR-009, BRU-10): closing and archiving a risk through the started system. Nothing is
// ever deleted, and an archived risk takes no further change (links and relations: risk-links.test.ts).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { RiskPage, RiskRecordView } from "../../apps/web/src/features/risks/risk-client";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { laidRisk, riskContractErrors, riskDoors } from "../support/risk-doors";
import { pageOf, storedState, users, versionOfRisk } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => system.records.reset());

const tokenOf = (profile: string) => system.tokenFor(users()[profile]);

async function send(profile: string, riskId: string, method: "PUT" | "POST" | "PATCH", path: string, body?: unknown) {
  const token = await tokenOf(profile);
  const version = await versionOfRisk(system, token, riskId);
  return riskDoors.change(system, token, method, `/${riskId}${path}`, body, { version });
}

const fieldOf = (reply: { status: number; body: unknown }) => [reply.status, (reply.body as { field?: string }).field];

async function listedIds(query: Record<string, string> = {}): Promise<string[]> {
  const reply = await riskDoors.list(system, await tokenOf("lead"), { pageSize: "100", ...query });
  expect(reply.status, reply.text).toBe(200);
  return (reply.body as unknown as RiskPage).rows.map((row) => row.id);
}

describe("TS-10 closing (FR-006)", () => {
  it("fr_006 a closed risk leaves the default list and is listed with closed risks", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const reply = await send("engagerOwner", risk.id, "POST", "/close");
    expect(reply.status, reply.text).toBe(200);
    expect(riskContractErrors("RiskRecordView", reply.body)).toEqual([]);
    expect((reply.body as RiskRecordView).status).toBe("closed");
    expect(await listedIds()).not.toContain(risk.id);
    expect(await listedIds({ status: "all" })).toContain(risk.id);
  });

  it("fr_006 an escalated risk is neither closed nor archived", async () => {
    const risk = laidRisk("RSK-ESC-ELT");
    const before = storedState(system);
    expect(fieldOf(await send("lead", risk.id, "POST", "/close"))).toEqual([400, "status"]);
    expect(fieldOf(await send("lead", risk.id, "POST", "/archive"))).toEqual([400, "state"]);
    expect(storedState(system)).toBe(before);
  });
});

describe("TS-10 archiving (FR-009, BRU-10)", () => {
  it.each(["lead", "steward"])("fr_009 %s archives, and the links and history remain", async (profile) => {
    const risk = laidRisk("RSK-CLEARED");
    const before = await pageOf(system, await tokenOf("lead"), risk.id);
    const reply = await send(profile, risk.id, "POST", "/archive");
    expect(reply.status, reply.text).toBe(200);
    const after = await pageOf(system, await tokenOf("lead"), risk.id);
    expect(after.archived).toBe(true);
    expect([after.people.length, after.related.length, after.history.length]).toEqual([before.people.length, before.related.length, before.history.length]);
    expect(after.history.length).toBeGreaterThan(0);
    expect(await listedIds({ status: "all" })).not.toContain(risk.id);
  });

  it.each(["engagerOwner", "relOwner", "execFull"])("fr_009 %s may not archive", async (profile) => {
    const before = storedState(system);
    expect((await send(profile, laidRisk("RSK-OWN-ENGAGER").id, "POST", "/archive")).status).toBe(403);
    expect(storedState(system)).toBe(before);
  });

  it("brn_10 no door deletes a risk", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const before = storedState(system);
    const reply = await callBackend(system, await tokenOf("lead"), "DELETE", `/api/v1/risks/${risk.id}`);
    expect([404, 405]).toContain(reply.status);
    expect(storedState(system)).toBe(before);
  });

  it("fr_009 an archived risk takes no change", async () => {
    const risk = laidRisk("RSK-ARCHIVED");
    const before = storedState(system);
    for (const [method, path, body, field] of [
      ["PATCH", "", { actions: "Later words." }, "state"],
      ["PUT", "/owner", { owner: users().relOwner }, "state"],
      ["POST", "/close", undefined, "state"],
      ["POST", "/archive", undefined, "state"],
    ] as const) {
      expect(fieldOf(await send("lead", risk.id, method, path, body)), `${method} ${path}`).toEqual([400, field]);
    }
    expect(storedState(system)).toBe(before);
  });
});
