// F-034 T036 (T-AREP-08; CR-08, E-34-02, data-model 5.1a): F-008's elevation inputs are loaded into the elevation store of a
// backend started in `simulated` mode, and only there. Started in `sandbox` or `live` mode no elevation services are built at
// all, so no store exists and no request of the pack is held. Written before the loader (T037), so it fails first (no module).
import { describe, expect, it } from "vitest";
import { createElevationInputs } from "../../data/synthetic/elevation-inputs";
import { weekStartOf } from "../../packages/canonical-model/weeks";
import { elevationRequestIdOf } from "../../scripts/elevation-seed";
import { createSimulatedElevationServices } from "../../scripts/simulated-elevation-services";

const MILLISECONDS_PER_MINUTE = 60_000;
const inputs = createElevationInputs();

describe("T-AREP-08 where the pack's elevation inputs are loaded", () => {
  it.each(["sandbox", "live"] as const)("e_34_02 mode %s builds no elevation store, so it holds 0 requests from the pack", (mode) => {
    expect(createSimulatedElevationServices(mode)).toBeUndefined();
  });

  it("cr_08 simulated mode holds one request for each input, named by a stable id", async () => {
    const services = createSimulatedElevationServices("simulated")!;
    const stored = await services.store.listRequests();
    expect(stored).toHaveLength(inputs.length);
    expect(stored.map((request) => request.requestId).sort()).toEqual(inputs.map((input) => elevationRequestIdOf(input.inputId)).sort());
    // The contract names a request by a UUID, so the input id (ELEV-IN-001) is never the request id.
    for (const request of stored) expect(request.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  it("cr_08 each request is submitted its offset in minutes from 00:00 UTC on the run week's Monday, always in the past", async () => {
    const monday = Date.parse(`${weekStartOf(new Date())}T00:00:00Z`);
    const stored = await createSimulatedElevationServices("simulated")!.store.listRequests();
    for (const input of inputs) {
      const request = stored.find((candidate) => candidate.requestId === elevationRequestIdOf(input.inputId))!;
      expect(request.submittedAt, input.inputId).toBe(new Date(monday + input.submittedOffsetMinutes * MILLISECONDS_PER_MINUTE).toISOString());
      expect(Date.parse(request.submittedAt)).toBeLessThan(Date.now());
    }
  });

  it("cr_08 each request carries the steps its input expects, in order", async () => {
    const store = createSimulatedElevationServices("simulated")!.store;
    for (const input of inputs) {
      const steps = await store.readSteps(elevationRequestIdOf(input.inputId));
      expect(steps.map((step) => step.step), input.inputId).toEqual(input.expectedSteps);
    }
  });
});
