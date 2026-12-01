// Unit tests for the request identifier and origin in the mock request log: FR-012, FR-016, SIM-MCK-12.
import { describe, expect, it } from "vitest";
import { MockRequestLog, resolveRequestIdentifier } from "../../mocks/shared/request-log";
import { MockRunManager } from "../../mocks/shared/run-manager";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("F-043 request identifier", () => {
  it("FR-012 uses a valid UUID v4 from x-request-id as the logged request identifier", () => {
    const supplied = "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11";
    expect(resolveRequestIdentifier(supplied)).toBe(supplied);
  });

  it("FR-012 replaces a missing or invalid value with a new UUID v4", () => {
    for (const bad of [undefined, "", "request-1", "0b9a3f0e-5f5c-1a3e-9d0e-3f5f1f0a7a11", ["a", "b"]]) {
      const identifier = resolveRequestIdentifier(bad as string | undefined);
      expect(identifier).toMatch(UUID_V4);
      expect(identifier).not.toBe(bad);
    }
  });
});

describe("F-043 request log origin", () => {
  it("FR-016 every entry carries scenario-engine, control or hub, and control is the default", () => {
    const manager = new MockRunManager();
    const run = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");
    for (const origin of ["scenario-engine", "control", "hub"] as const) {
      manager.recordRequest(run.runId, { requestIdentifier: origin, fieldNames: [], dataClasses: ["general"], outcome: "ok", origin });
    }
    manager.recordRequest(run.runId, { requestIdentifier: "default", fieldNames: [], dataClasses: [], outcome: "ok" });

    const origins = manager.status(run.runId)?.requestLog?.map((entry) => entry.origin);
    expect(origins).toEqual(["scenario-engine", "control", "hub", "control"]);
  });

  it("FR-012 still holds names and classes only, never payload values", () => {
    const log = new MockRequestLog();
    log.record({ requestIdentifier: "id-1", fieldNames: ["eventType"], dataClasses: ["general"], outcome: "accepted", runId: "run-a", origin: "scenario-engine" });
    expect(Object.keys(log.read("run-a")[0]).sort()).toEqual(
      ["dataClasses", "fieldNames", "origin", "outcome", "requestIdentifier", "runId"],
    );
  });
});
