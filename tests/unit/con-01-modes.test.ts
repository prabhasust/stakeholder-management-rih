// FR-015, FR-016, NFR-INT-05, NFR-ARC-13, NFR-INT-08, SIM-MCK-03, SIM-MCK-08, SIM-MCK-09, SIM-MCK-11 (threat T-20):
// one code path for simulated and sandbox; live is refused where it must be; a target outside Australia is never enabled.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDirectoryConnector } from "../../connectors/entra-directory/directory-connector";
import { createRequestContext } from "../../connectors/shared/request-context";
import { buildCon01, testSettings } from "../helpers/con01-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });

describe("CON-01 modes", () => {
  it.each([["simulation", "simulated"], ["sandbox", "sandbox"]] as const)("the same code lists users in the %s environment in %s mode", async (environment, mode) => {
    const { connector } = buildCon01(identity, { options: { environment, mode } });
    const result = await connector.listUsers(createRequestContext());
    expect(result.status).toBe("success");
  });

  it.each(["developer", "simulation", "sandbox"] as const)("live mode is refused in the %s environment, with a reason", (environment) => {
    expect(() => buildCon01(identity, { options: { environment, mode: "live" } })).toThrow(/Live mode is refused/);
  });

  it("live mode is refused in a client environment too (F-002 has no trusted certification source)", () => {
    expect(() => buildCon01(identity, { options: { environment: "client", mode: "live" } })).toThrow(/Live mode is refused/);
  });

  it("a target recorded outside Australia cannot be enabled", () => {
    const settings = { ...testSettings(identity), processingLocation: "Singapore" } as unknown as ReturnType<typeof testSettings>;
    expect(() =>
      createDirectoryConnector({ environment: "simulation", mode: "simulated", settings, secrets: new LocalVaultStandIn({}), onDiagnostic: () => {} }),
    ).toThrow(/processing location/);
  });

  it("a connector with a missing limit is not enabled, and the message names the limit", () => {
    expect(() => buildCon01(identity, { settings: { retryLimit: undefined as unknown as number } })).toThrow(/Retries and back-off/);
  });
});
