// The parity suite must say which target it ran against and never swap one for the other (F-040 FR-016, FR-010).
// Test: the harness half of T-PAR-01. No sandbox call is made: building a sandbox connector uses no network.
import "../support/offline-setup";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { parityTarget } from "../helpers/con-22-parity-target";

const tokenModule = join(mkdtempSync(join(tmpdir(), "con22-token-")), "token-source.mjs");
writeFileSync(tokenModule, "export default async () => 'test-only-token';\n");

const SANDBOX = {
  CON22_MODE: "sandbox", CON22_SANDBOX_MESSAGING_URL: "https://srih-parity.servicebus.windows.net",
  CON22_SANDBOX_WORKFLOW_URL: "https://srih-parity.azurewebsites.net", CON22_PROCESSING_LOCATION: "australiaeast",
  CON22_PERMISSION_APPROVED: "true", CON22_LIMITS_APPROVED: "true",
  CON22_QUEUE: "q", CON22_TOPIC: "t", CON22_SUBSCRIPTION: "s", CON22_HELD_ASIDE_QUEUE: "h",
  CON22_PARITY_TOKEN_SOURCE: tokenModule,
};

describe("t_par_01 the target", () => {
  it.each([{}, { CON22_MODE: "simulated" }])("is the mocks for %o, and says so", async (environment) => {
    const target = await parityTarget(environment);
    expect(target.label).toBe("con-22 parity target: simulated");
    expect(target.sendingAllowed).toBe(true);
    await target.close();
  }, 60_000);

  it("is the sandbox when asked, named by location only, with no mock and no test-only class", async () => {
    const startMocks = vi.fn();
    const target = await parityTarget(SANDBOX, { startMocks });
    expect(target.label).toBe("con-22 parity target: sandbox (location australiaeast)");
    // The catalogue records no class today, so nothing may be sent from a sandbox.
    expect(target.sendingAllowed).toBe(false);
    expect(startMocks).not.toHaveBeenCalled();
  });

  it.each([
    [{ CON22_PROCESSING_LOCATION: "" }, "CON22_PROCESSING_LOCATION"],
    [{ CON22_LIMITS_APPROVED: "false" }, "CON22_LIMITS_APPROVED"],
    [{ CON22_PARITY_TOKEN_SOURCE: "" }, "CON22_PARITY_TOKEN_SOURCE"],
    [{ CON22_MODE: "live" }, "CON22_MODE"],
    [{ CON22_MODE: "Sandbox" }, "CON22_MODE"],
  ])("fails for %o, naming %s, and starts no mock", async (change, named) => {
    const startMocks = vi.fn();
    await expect(parityTarget({ ...SANDBOX, ...change }, { startMocks })).rejects.toThrow(named);
    expect(startMocks).not.toHaveBeenCalled();
  });
});
