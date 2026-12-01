// Fault-suite behavior for FR-009, FR-016, SIM-MCK-05, SIM-CON-08 and SC-002.
import { describe, expect, it } from "vitest";
import { applyMockFaultToResponse, getFaultBehavior } from "../../mocks/shared/fault-modes";

describe("F-002 mock faults", () => {
  it("FR-009 down is unavailable", () => {
    expect(getFaultBehavior("down").status).toBe("unavailable");
  });

  it("FR-009 slow delays exactly ten seconds", () => {
    expect(getFaultBehavior("slow").delayMilliseconds).toBe(10000);
  });

  it("FR-009 throttled returns HTTP-style throttling", () => {
    expect(getFaultBehavior("throttled").status).toBe("throttled");
  });

  it("FR-009 bad data and duplicate have distinct baseline behavior", () => {
    expect(getFaultBehavior("bad_data").status).toBe("bad_data");
    expect(getFaultBehavior("duplicate").duplicate).toBe(true);
  });

  it("FR-009 applies fault behavior to the response a caller receives", () => {
    expect(applyMockFaultToResponse("down", 200, { id: "item-1" })).toMatchObject({
      status: 503,
      category: "unavailable",
    });
    expect(applyMockFaultToResponse("throttled", 200, { id: "item-1" })).toMatchObject({
      status: 429,
      retryAfterSeconds: 30,
    });
    expect(applyMockFaultToResponse("bad_data", 200, { id: "item-1" })).toMatchObject({
      status: 502,
      body: "malformed",
    });
  });
});
