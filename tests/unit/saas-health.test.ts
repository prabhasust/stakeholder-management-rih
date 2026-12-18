// F-041 T041: T-HLT-01, what `health()` reports (FR-014, NFR-AVL-10; contracts/saas-ports.md). `unknown` is never
// shown as `available`.
import { afterEach, describe, expect, it } from "vitest";
import { createSaasProductConnector } from "../../connectors/saas-product";
import { simulatedSaasSettings } from "../../connectors/saas-product/settings";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { startSaasHarness, type SaasHarness } from "../helpers/saas-harness";

const BOTH = ["send to the SaaS product", "read from the SaaS product"];

let harness: SaasHarness;

afterEach(async () => {
  await harness?.close();
});

const health = () => harness.connector.health(harness.context());
const calls = () => harness.server.mock.receivedCalls(harness.server.runId);
const setFault = (mode: "down" | "throttled" | "bad_data" | "slow") => harness.server.manager.setFault(harness.server.runId, mode);

describe("T-HLT-01 health", () => {
  it("is available after one good call, with no function affected", async () => {
    harness = await startSaasHarness();

    expect(await health()).toStrictEqual({ state: "available", mode: "simulated", affectedFunctions: [] });
    expect(calls().map((call) => [call.method, call.status])).toEqual([["GET", 200]]);
  });

  it.each<["down" | "throttled" | "bad_data" | "slow", string]>([
    ["down", "unavailable"],
    ["slow", "unavailable"],
    ["throttled", "unknown"],
    ["bad_data", "unknown"],
  ])("on the first check with the product %s reports %s, after one attempt", async (fault, state) => {
    harness = await startSaasHarness({ settings: { attemptTimeoutMilliseconds: 300 } });
    setFault(fault);

    expect(await health()).toStrictEqual({ state, mode: "simulated", affectedFunctions: BOTH });
    expect(calls()).toHaveLength(1);
  });

  it("reports unknown when the product refuses the hub's key", async () => {
    harness = await startSaasHarness({ mock: { serviceKey: "test-only-another-key-00000000000000000000" } });

    expect(await health()).toMatchObject({ state: "unknown", affectedFunctions: BOTH });
  });

  it("does not move the breaker, however often it fails", async () => {
    harness = await startSaasHarness();
    setFault("down");

    for (let check = 0; check < 8; check += 1) await health();

    expect(harness.connector.circuitState()).toBe("closed");
  });

  it("reports a disabled connector as disabled and unknown, making no call", async () => {
    harness = await startSaasHarness();
    const disabled = createSaasProductConnector(
      simulatedSaasSettings({ mode: "live", baseUrl: harness.server.url }), new LocalVaultStandIn({}),
    );

    expect(await disabled.health(harness.context())).toStrictEqual({ state: "unknown", mode: "disabled", affectedFunctions: BOTH });
    expect(calls()).toEqual([]);
  });
});
