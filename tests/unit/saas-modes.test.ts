// F-041 T043: T-MODE-01 to T-MODE-03 (FR-011, FR-015; IT-41, IT-42; SC-010). Sandbox evidence and certification
// against a real product are out of scope: no product is named, and only a person runs sandbox mode.
// Of SIM-SBX-01, SIM-SBX-02 and SIM-SBX-03, these tests show only that sandbox is refused while there is no approved
// target, and that the key comes from the secret store. The rest is in sandbox-handoff.md.
import { afterEach, describe, expect, it } from "vitest";
import { createSaasProductConnector } from "../../connectors/saas-product";
import { saasSettingsFromVariables, simulatedSaasSettings } from "../../connectors/saas-product/settings";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import type { SendableRecord } from "../../packages/saas-domain/ports";
import { seedSourceRecord, startSaasHarness, type SaasHarness } from "../helpers/saas-harness";
import { EVERYTHING, TEST_SERVICE_KEY } from "../helpers/saas-mock-harness";

const secrets = new LocalVaultStandIn({ "saas-service-key": TEST_SERVICE_KEY });
const record = seedSourceRecord("COM-001") as SendableRecord;
/** Everything sandbox mode needs, with a made-up address that is never called. */
const SANDBOX = {
  CON23_MODE: "sandbox", CON23_BASE_URL: "https://saas.sandbox.example.invalid",
  CON23_ATTEMPT_TIMEOUT_MILLISECONDS: "2000", CON23_TOTAL_BUDGET_MILLISECONDS: "9000", CON23_RETRY_LIMIT: "2",
  CON23_BACK_OFF_MILLISECONDS: "200", CON23_BREAKER_FAILURES: "5", CON23_BREAKER_OPEN_MILLISECONDS: "30000",
  CON23_RATE_LIMIT: "10", CON23_PAGE_SIZE: "50",
};

const harnesses: SaasHarness[] = [];

afterEach(async () => {
  await Promise.all(harnesses.splice(0).map((harness) => harness.close()));
});

async function start(): Promise<SaasHarness> {
  const harness = await startSaasHarness();
  harnesses.push(harness);
  return harness;
}

describe("T-MODE-01 the target is a setting", () => {
  it("follows CON23_BASE_URL with no change to the code", async () => {
    const first = await start();
    const second = await start();

    for (const target of [first, second]) {
      const settings = saasSettingsFromVariables({ CON23_MODE: "simulated", CON23_BASE_URL: target.server.url }, "simulation");
      const connector = createSaasProductConnector({ ...settings, trustedCertificatePem: target.server.certificate.toString() }, secrets);
      expect((await connector.readChangedRecords(target.context(), { changedSince: EVERYTHING })).status).toBe("success");
    }

    expect(first.server.mock.receivedCalls(first.server.runId)).toHaveLength(1);
    expect(second.server.mock.receivedCalls(second.server.runId)).toHaveLength(1);
  });

  it("follows CON23_MODE", async () => {
    const harness = await start();
    const connector = createSaasProductConnector(saasSettingsFromVariables(SANDBOX, "sandbox"), secrets);

    expect((await connector.health(harness.context())).mode).not.toBe("simulated");
  });

  it("refuses a mode that is not one of the three", () => {
    expect(() => saasSettingsFromVariables({ CON23_MODE: "production" }, "simulation")).toThrow("CON23_MODE");
  });
});

describe("T-MODE-02 and T-MODE-03 a connector that must not run", () => {
  it.each<[string, () => Parameters<typeof createSaasProductConnector>[0], string]>([
    ["live in a simulation environment", () => simulatedSaasSettings({ mode: "live" }), "live_refused"],
    ["live in a client environment", () => simulatedSaasSettings({ mode: "live", environment: "client" }), "live_refused"],
    ["sandbox while the catalogue residency is a placeholder", () => saasSettingsFromVariables(SANDBOX, "sandbox"), "location_not_approved"],
    ["sandbox with no location", () => simulatedSaasSettings({ mode: "sandbox", processingLocation: undefined }), "location_not_approved"],
    ["sandbox with no address", () => simulatedSaasSettings({ mode: "sandbox", baseUrl: undefined }), "setting_missing"],
    // The location is put right here, so the missing limit is what refuses.
    ["sandbox with a limit not set", () => ({
      ...saasSettingsFromVariables({ ...SANDBOX, CON23_RATE_LIMIT: "" }, "sandbox"), processingLocation: "Australia",
    }), "setting_missing"],
    ["simulated with no address", () => simulatedSaasSettings({ baseUrl: undefined }), "setting_missing"],
  ])("is disabled, calls nothing and says why once: %s", async (_case, settingsOf, reason) => {
    const harness = await start();
    const diagnostics: unknown[] = [];
    const settings = settingsOf();
    // The address of a running mock, where one is set, shows that no call is made to it.
    const aimed = settings.baseUrl ? { ...settings, baseUrl: harness.server.url } : settings;

    const connector = createSaasProductConnector(aimed, secrets, { diagnostics: (line) => diagnostics.push(line) });

    const disabled = { status: "failure", error: { category: "not_allowed", ruleId: "connector_disabled" } };
    expect(await connector.sendRecord(harness.context(), { sendRequestId: "request-1", record })).toMatchObject(disabled);
    expect(await connector.readChangedRecords(harness.context(), { changedSince: EVERYTHING })).toMatchObject(disabled);
    expect(await connector.health(harness.context())).toMatchObject({ state: "unknown", mode: "disabled" });
    expect(connector.gate.checkTarget()).not.toBe("ok");
    expect((await connector.gate.filter(record)).status).toBe("refused");
    expect(diagnostics).toEqual([{ target: "CON-23", event: "connector_disabled", reason }]);
    expect(harness.server.mock.receivedCalls(harness.server.runId)).toEqual([]);
  });
});
