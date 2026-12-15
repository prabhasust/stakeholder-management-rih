// The start option that turns calendar matching on for tests (TS-48 start part; FR-006, FR-007; data-model §3.1):
// the backend accepts it only in simulated mode under the test harness, and refuses to start otherwise.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startBackendForTest } from "../helpers/backend-harness";
import { startSystem } from "../helpers/started-system";

const REFUSAL = /calendar matching test switch/;
let harnessMarker: string | undefined;
beforeAll(() => { harnessMarker = process.env.SRIH_TEST_HARNESS; });
afterAll(() => {
  if (harnessMarker === undefined) delete process.env.SRIH_TEST_HARNESS;
  else process.env.SRIH_TEST_HARNESS = harnessMarker;
});

/** Starts the backend alone with the switch given, and closes it again if it did start. */
async function startWithSwitch(mode: "simulated" | "sandbox" | "live", harness: boolean): Promise<void> {
  if (harness) process.env.SRIH_TEST_HARNESS = "1";
  else delete process.env.SRIH_TEST_HARNESS;
  const backend = await startBackendForTest({
    calendarMatchingTestSwitch: true,
    changeCheckedProfile: (profile) => ({ ...profile, mode }),
  });
  await backend.close();
}

describe("TS-48 the calendar matching test switch at start", () => {
  it("fr_007 is accepted in simulated mode under the test harness", async () => {
    await expect(startWithSwitch("simulated", true)).resolves.toBeUndefined();
  });

  it.each(["sandbox", "live"] as const)("fr_007 refuses the start in %s mode", async (mode) => {
    await expect(startWithSwitch(mode, true)).rejects.toThrow(REFUSAL);
  });

  it("fr_007 refuses the start without the test harness", async () => {
    await expect(startWithSwitch("simulated", false)).rejects.toThrow(REFUSAL);
  });

  it("fr_006 the shared helper starts the whole system with the switch on", async () => {
    const system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true });
    expect(system.addresses.backend).toMatch(/^https:/);
    await system.stop();
  }, 180_000);
});
