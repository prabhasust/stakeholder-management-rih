// Mock isolation behavior for FR-008, FR-013, FR-017, D-02, D-04,
// SIM-MCK-01, SIM-MCK-06, SIM-MCK-15, CHK029 and CHK030.
import { describe, expect, it } from "vitest";
import { MockRunManager } from "../../mocks/shared/run-manager";

describe("F-002 mock run isolation", () => {
  it("D-02 resets only the selected run", () => {
    const manager = new MockRunManager();
    const first = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");
    const second = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");

    manager.setFault(first.runId, "down");
    const reset = manager.reset(first.runId, "MOCK-TEST-PERSONA");

    expect(reset).toBe(true);
    expect(manager.status(first.runId)?.faultMode).toBe("none");
    expect(manager.status(second.runId)?.faultMode).toBe("none");
  });

  it("FR-008 refuses an unknown or invalid fixed seed before a run is ready", () => {
    const manager = new MockRunManager();

    expect(() => manager.create("MOCK-TEST-PERSONA", "not-an-approved-seed")).toThrow(
      "Synthetic seed",
    );
  });

  it("FR-008 returns payload-free request metadata only for the selected run", () => {
    const manager = new MockRunManager();
    const run = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");

    manager.recordRequest(run.runId, {
      requestIdentifier: "request-123",
      fieldNames: ["name"],
      dataClasses: ["general"],
      outcome: "success",
    });

    expect(manager.status(run.runId)?.requestLog).toEqual([
      expect.objectContaining({
        requestIdentifier: "request-123",
        runId: run.runId,
      }),
    ]);
  });

  it("FR-015 keeps status response requestLog at the 100-entry contract limit", () => {
    const manager = new MockRunManager();
    const run = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");

    for (let index = 0; index < 101; index += 1) {
      manager.recordRequest(run.runId, {
        requestIdentifier: `request-${index}`,
        fieldNames: [],
        dataClasses: ["general"],
        outcome: "success",
      });
    }

    const requestLog = manager.status(run.runId)?.requestLog;
    expect(requestLog).toHaveLength(100);
    expect(requestLog?.[0].requestIdentifier).toBe("request-1");
    expect(requestLog?.[99].requestIdentifier).toBe("request-100");
  });
});
