// F-042 T019, extended at T023 and T027 (T-BLK-01; FR-002, FR-012, FR-018, NFR-ARC-02, NFR-INT-08): with the real catalogue,
// which records no approved data class for any of the three targets (OI-01), each connector is blocked and sends nothing.
// This file holds the warehouse, reporting and reference database cases.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { BLOCKED_NO_APPROVED_DATA_CLASS } from "../../connectors/shared/readiness";
import { referenceBffContract, referenceCalls, tokenOfRequester, type ReferenceAnswerOut } from "../helpers/reference-data-system";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { reportPushes, warehouseLoads } from "../helpers/started-wider-gateways";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 240_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-BLK-01 the warehouse, with the real catalogue", () => {
  it("is blocked by OI-01, a load is not_allowed with that rule, and the mock log gains no entry", async () => {
    const { connector, gateway, userFor } = warehouseLoads(system, { catalogue: "real" });
    expect(connector.readiness()).toEqual({ state: "blocked", ruleId: "OI-01", reasonText: BLOCKED_NO_APPROVED_DATA_CLASS });
    const before = (await system.wider.warehouse.requests()).length;
    const answer = await gateway.forUser(userFor("exec-S"), randomUUID()).runLoad({ loadId: "LOAD-BLOCKED" });
    expect(answer.status === "failure" && [answer.error.category, answer.error.ruleId]).toEqual(["not_allowed", "OI-01"]);
    expect((await system.wider.warehouse.requests()).length).toBe(before);
  });
});

describe("T-BLK-01 the reporting tool, with the real catalogue", () => {
  it("is blocked by OI-01, a push and a status read are not_allowed with that rule, and the mock log gains no entry", async () => {
    const { connector, gateway, userFor } = reportPushes(system, { catalogue: "real" });
    expect(connector.readiness()).toEqual({ state: "blocked", ruleId: "OI-01", reasonText: BLOCKED_NO_APPROVED_DATA_CLASS });
    const before = (await system.wider.reporting.requests()).length;
    const person = gateway.forUser(userFor("exec-S"), randomUUID());
    const pushed = await person.pushReport({ reportId: "RPT-EXEC-001", pushId: "PUSH-BLOCKED-1" });
    const status = await person.readReportStatus("RPT-EXEC-001");
    expect([pushed, status].map((answer) => answer.status === "failure" && [answer.error.category, answer.error.ruleId])).toEqual([["not_allowed", "OI-01"], ["not_allowed", "OI-01"]]);
    expect((await system.wider.reporting.requests()).length).toBe(before);
  });
});

describe("T-BLK-01 and T-DB-08 the reference database, with the real catalogue", () => {
  it("answers 200 not_available with the exact blocked text, and the database mock gains no entry", async () => {
    const token = await tokenOfRequester(system, "net-G");
    const before = (await system.wider.database.requests()).length;
    const calls = referenceCalls(system);
    const replies = [await calls.page(token, "projects"), await calls.query(token, "sites-for-project", { projectId: "PRJ-001" })];
    for (const reply of replies) {
      expect(reply.status).toBe(200);
      const answer = reply.json() as ReferenceAnswerOut;
      expect(answer.status).toBe("not_available");
      expect(answer.reason).toEqual({ code: "blocked_no_approved_data_class", text: BLOCKED_NO_APPROVED_DATA_CLASS });
      expect(answer.rows).toBeUndefined();
      expect(referenceBffContract.validateDetailed("ReferenceAnswer", answer)).toEqual([]);
    }
    expect((await system.wider.database.requests()).length).toBe(before);
  });
});
