// CON-22's settings and factory (F-040 FR-001, FR-010, FR-011, FR-015, NFR-001, NFR-004).
// Tests: T-OPS-01, T-MODE-01 to T-MODE-03, T-TLS-01, the factory part of T-LIM-02, and the defaults of the connector
// specification section 6. No call leaves this process except to the harness's own mocks.
import "../support/offline-setup";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createMessagingConnector, createMessagingConnectorFromEnvironment } from "../../connectors/azure-integration";
import { readMessagingSettings } from "../../connectors/azure-integration/settings";
import { startMessagingHarness, type MessagingHarness } from "../helpers/con-22-harness";
import { connectorFor, valueOf } from "../helpers/con-22-connector";

const SIMULATED = { CON22_TOKEN_URL: "https://127.0.0.1:1/token" };
const SANDBOX = {
  CON22_MODE: "sandbox",
  CON22_SANDBOX_MESSAGING_URL: "https://srih-sandbox.servicebus.windows.net",
  CON22_SANDBOX_WORKFLOW_URL: "https://srih-sandbox.azurewebsites.net",
  CON22_PROCESSING_LOCATION: "australiaeast",
  CON22_PERMISSION_APPROVED: "true",
  CON22_LIMITS_APPROVED: "true",
  CON22_QUEUE: "q-test", CON22_TOPIC: "t-test", CON22_SUBSCRIPTION: "s-test", CON22_HELD_ASIDE_QUEUE: "h-test",
};
const tokenSource = async () => "test-only-token";
const settingsFor = (variables: Record<string, string>, hasTokenSource = true) =>
  readMessagingSettings(variables, { hasTokenSource, hasTestOnlyClasses: false });

describe("the defaults of the connector specification section 6", () => {
  it("are the test-only values", () => {
    expect(settingsFor(SIMULATED)).toMatchObject({
      mode: "simulated", messagingUrl: "https://127.0.0.1:3448", workflowUrl: "https://127.0.0.1:3448",
      attemptTimeoutMilliseconds: 3000, attemptCap: 3, backOffMilliseconds: 200, callBudgetMilliseconds: 12_000,
      breakerThreshold: 5, breakerOpenMilliseconds: 30_000, requestsPerSecond: 20, maximumMessageBytes: 1024, minimumTls: "TLSv1.2",
      queue: "srih-hub-events", topic: "srih-hub-events-topic", subscription: "srih-hub-events-sub", heldAsideQueue: "srih-held-aside",
      enabledWorkflows: ["srih-sim-event-relay"], clientId: "srih-sim-messaging", credentialName: "con-22-client-credential",
    });
  });
});

describe("t_mode_01 live mode", () => {
  it.each(["live", "LIVE", "other"])("refuses CON22_MODE=%s", (mode) => {
    expect(() => settingsFor({ ...SIMULATED, CON22_MODE: mode })).toThrow(/CON22_MODE/);
  });

  it("gives the shared guard's reason for live", () => {
    expect(() => settingsFor({ ...SIMULATED, CON22_MODE: "live" })).toThrow("Live mode is refused");
  });
});

describe("t_mode_02 sandbox with every condition met", () => {
  it("builds the same connector aimed at the sandbox addresses, with no default workflow and no call made", () => {
    expect(settingsFor(SANDBOX)).toMatchObject({
      mode: "sandbox", messagingUrl: SANDBOX.CON22_SANDBOX_MESSAGING_URL, workflowUrl: SANDBOX.CON22_SANDBOX_WORKFLOW_URL, enabledWorkflows: [],
    });
    expect(typeof createMessagingConnector({ variables: SANDBOX, tokenSource }).publishToQueue).toBe("function");
  });
});

describe("t_mode_03 each missing condition is named", () => {
  it.each([
    ["CON22_PROCESSING_LOCATION", ""],
    ["CON22_PROCESSING_LOCATION", "<Australian region>"],
    ["CON22_PROCESSING_LOCATION", "westeurope"],
    ["CON22_PERMISSION_APPROVED", "false"],
    ["CON22_LIMITS_APPROVED", ""],
    ["CON22_SANDBOX_MESSAGING_URL", "https://srih-sandbox.example.invalid"],
    ["CON22_SANDBOX_WORKFLOW_URL", "https://azurewebsites.net.example.invalid"],
    ["CON22_QUEUE", ""],
    ["CON22_HELD_ASIDE_QUEUE", "Not A Name"],
  ])("refuses sandbox when %s is '%s'", (name, value) => {
    expect(() => settingsFor({ ...SANDBOX, [name]: value })).toThrow(name);
  });

  it("refuses sandbox without a tokenSource, and names every missing condition at once", () => {
    expect(() => settingsFor(SANDBOX, false)).toThrow("tokenSource");
    expect(() => settingsFor({ CON22_MODE: "sandbox" }, false)).toThrow(/CON22_PROCESSING_LOCATION.*CON22_PERMISSION_APPROVED.*CON22_LIMITS_APPROVED.*tokenSource/s);
  });

  it.each(["https://example.invalid", "https://127.0.0.1.example.invalid"])("refuses the simulated address %s", (address) => {
    expect(() => settingsFor({ ...SIMULATED, CON22_SIMULATED_URL: address })).toThrow("CON22_SIMULATED_URL");
    expect(() => settingsFor({ CON22_TOKEN_URL: `${address}/token` })).toThrow("CON22_TOKEN_URL");
  });

  it("refuses simulated mode with no token address", () => {
    expect(() => settingsFor({})).toThrow("CON22_TOKEN_URL");
  });
});

describe("t_tls_01 only https at TLS 1.2 or higher", () => {
  it("refuses an http address and an older TLS version", () => {
    expect(() => settingsFor({ ...SIMULATED, CON22_SIMULATED_URL: "http://127.0.0.1:3448" })).toThrow("https");
    expect(() => settingsFor({ ...SANDBOX, CON22_SANDBOX_MESSAGING_URL: "http://srih-sandbox.servicebus.windows.net" })).toThrow("https");
    expect(() => settingsFor({ ...SIMULATED, CON22_MIN_TLS: "TLSv1.1" })).toThrow("CON22_MIN_TLS");
    expect(settingsFor({ ...SIMULATED, CON22_MIN_TLS: "TLSv1.3" }).minimumTls).toBe("TLSv1.3");
  });

  it.each(["0", "-1", "1.5", "many"])("refuses a limit of '%s'", (value) => {
    expect(() => settingsFor({ ...SIMULATED, CON22_REQUEST_LIMIT: value })).toThrow("CON22_REQUEST_LIMIT");
  });
});

describe("t_ops_01 the port, built with the catalogue as it stands (t_lim_02)", () => {
  let harness: MessagingHarness;
  beforeAll(async () => { harness = await startMessagingHarness(); }, 60_000);
  afterAll(async () => { await harness?.close(); });

  it("has exactly the eight operations", async () => {
    const connector = connectorFor(harness, { testOnlyApprovedClasses: undefined });
    const names = ["publishToQueue", "publishToTopic", "receive", "settle", "listHeldAside", "startWorkflow", "health", "capabilities"];
    expect(valueOf(await connector.capabilities())).toEqual(names);
    expect(Object.keys(connector).sort()).toEqual([...names].sort());
  });

  it("reports health and mode, keeps the caller's request id and sends no message", async () => {
    const requestId = "11111111-1111-4111-8111-111111111111";
    const health = await connectorFor(harness).health({ requestId });
    expect(valueOf(health)).toEqual({ reachable: true, mode: "simulated" });
    expect(health.requestId).toBe(requestId);
    expect(harness.mock.requestLog(harness.runId)).toEqual([]);
  });

  it("has an environment entry that never takes the test-only class", () => {
    const options = { testOnlyApprovedClasses: ["general"] } as never;
    expect(() => createMessagingConnectorFromEnvironment({ ...SANDBOX, CON22_MODE: "live" }, options)).toThrow("Live mode");
  });
});
