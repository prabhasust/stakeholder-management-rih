// T031 (F-039 FR-001, FR-010, FR-012, FR-013, NFR-INT-02, NFR-INT-05, SIM-CON-04, SIM-MCK-08, SIM-MCK-11, SIM-CON-09):
// CON-19's operations and refusals, against a stub transport: what `health` and `capabilities` say, that every failure
// is one of the nine categories, that live is refused, that sandbox changes only settings, and that a location that is
// not recorded as Australia stops every call with no request (T-OPS-01, T-ERR-01, T-MODE-01, T-MODE-02, T-LOC-01).
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDynamicsConnector } from "../../connectors/dynamics-365";
import type { DynamicsCallContext } from "../../connectors/dynamics-365/port";
import { dynamicsSettingsFromVariables, simulatedDynamicsSettings } from "../../connectors/dynamics-365/settings";
import type { Transport, TransportReply, TransportRequest } from "../../connectors/shared/dataverse-read-client";
import { SHARED_ERROR_CATEGORIES } from "../../connectors/shared/result";

const VIEW = { dataClasses: ["public", "general", "general-personal"], residency: "Australia" };
const ACCOUNT_ID = "5eed0391-0000-4000-8000-000000000001";
const REQUEST_ID = "6f1c2c2e-0c53-4d0b-9a60-1d0e9b1f2a77";
const USER_TOKEN = "test-only-user-value-that-must-never-be-logged";
const account = { accountid: ACCOUNT_ID, name: "Synthetic Directorate", websiteurl: null, address1_city: null };

const context = (overrides: Partial<DynamicsCallContext> = {}): DynamicsCallContext => ({
  identity: { kind: "signed-in", reference: "SEED-USER-001" }, userToken: USER_TOKEN, requestContext: { requestIdentifier: REQUEST_ID }, ...overrides,
});

/** A transport that records what it is asked and answers with what a test gives. */
function stubTransport(answer: (request: TransportRequest) => TransportReply | Promise<TransportReply> = () => ({ status: 200, headers: {}, body: { value: [account] } })) {
  const requests: TransportRequest[] = [];
  const transport: Transport = async (request) => { requests.push(request); return answer(request); };
  return { transport, requests };
}

const FAST = { retryLimit: 0, attemptTimeoutMilliseconds: 500, totalBudgetMilliseconds: 1_000 };
afterEach(() => { vi.unstubAllEnvs(); });

describe("T-OPS-01 health and capabilities", () => {
  it("gives { unknown, disabled } as the catalogue stands, with no call", async () => {
    const { transport, requests } = stubTransport();
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport });
    expect(await connector.health(context())).toEqual({ state: "unknown", mode: "disabled" });
    expect(requests).toHaveLength(0);
  });

  it("under the test-only view gives unknown with no user context, and one small read as the user with one", async () => {
    const { transport, requests } = stubTransport();
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport, testOnlyCatalogueEntry: VIEW });
    expect(await connector.health()).toEqual({ state: "unknown", mode: "simulated" });
    expect(requests).toHaveLength(0);
    expect(await connector.health(context())).toEqual({ state: "available", mode: "simulated" });
    expect(requests).toHaveLength(1);
    expect(requests[0].url).toContain("/api/data/v9.2/accounts?");
    expect(requests[0].url).toContain("%24top=1".replace("%24", "$"));
    expect(requests[0].headers.authorization).toBe(`Bearer ${USER_TOKEN}`);
  });

  it("says unavailable when the small read fails to reach Dynamics 365", async () => {
    const { transport } = stubTransport(() => ({ status: 503, headers: {}, body: { error: { code: "x", message: "y" } } }));
    const connector = createDynamicsConnector(simulatedDynamicsSettings(FAST), { transport, testOnlyCatalogueEntry: VIEW });
    expect(await connector.health(context())).toEqual({ state: "unavailable", mode: "simulated" });
  });

  it("lists the four reads only, as the signed-in user", () => {
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport: stubTransport().transport });
    expect(connector.capabilities()).toEqual({ operations: ["listAccounts", "readAccount", "listContacts", "readContact"], actsAs: "signed-in user" });
    // No write, create or delete exists on the connector at all.
    expect(Object.keys(connector).sort()).toEqual(["capabilities", "circuitState", "health", "listAccounts", "listContacts", "readAccount", "readContact"]);
  });
});

describe("T-ERR-01 every failure is one of the nine categories", () => {
  const expected: Array<[number, string]> = [
    [400, "bad_data"], [401, "unauthorised"], [403, "forbidden"], [404, "not_found"], [429, "throttled"],
    [500, "unavailable"], [502, "unavailable"], [503, "unavailable"], [504, "unavailable"],
  ];
  it.each(expected)("status %i is %s, and the failure carries no body", async (status, category) => {
    const { transport } = stubTransport(() => ({ status, headers: { "retry-after": "1" }, body: { error: { code: "0x1", message: "A secret message." } } }));
    const connector = createDynamicsConnector(simulatedDynamicsSettings({ ...FAST, totalBudgetMilliseconds: 100 }), { transport, testOnlyCatalogueEntry: VIEW });
    const result = await connector.readAccount(context(), ACCOUNT_ID);
    expect(result.status).toBe("failure");
    if (result.status !== "failure") return;
    expect(SHARED_ERROR_CATEGORIES).toContain(result.error.category);
    expect(result.error.category).toBe(category);
    expect(JSON.stringify(result)).not.toContain("A secret message.");
  });

  it("a reply that does not fit the contract is bad_data and nothing is passed on", async () => {
    const { transport } = stubTransport(() => ({ status: 200, headers: {}, body: { value: [{ ...account, revenue: 1 }] } }));
    const connector = createDynamicsConnector(simulatedDynamicsSettings(FAST), { transport, testOnlyCatalogueEntry: VIEW });
    const result = await connector.listAccounts(context(), {});
    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data" } });
  });

  it("a connection that fails is unavailable and one that never answers is a timeout", async () => {
    const refused = createDynamicsConnector(simulatedDynamicsSettings(FAST), { transport: async () => { throw new Error("ECONNREFUSED"); }, testOnlyCatalogueEntry: VIEW });
    expect(await refused.readAccount(context(), ACCOUNT_ID)).toMatchObject({ status: "failure", error: { category: "unavailable" } });
    const silent = createDynamicsConnector(simulatedDynamicsSettings({ ...FAST, attemptTimeoutMilliseconds: 50, totalBudgetMilliseconds: 100 }), {
      transport: () => new Promise(() => undefined), testOnlyCatalogueEntry: VIEW,
    });
    expect(await silent.readAccount(context(), ACCOUNT_ID)).toMatchObject({ status: "failure", error: { category: "timeout" } });
  });

  it("an id that is not an id is refused before any request", async () => {
    const { transport, requests } = stubTransport();
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport, testOnlyCatalogueEntry: VIEW });
    expect(await connector.readAccount(context(), "not-an-id")).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    expect(requests).toHaveLength(0);
  });

  it("a service identity is refused unauthorised before any request, and 401 is not retried with any other identity", async () => {
    const { transport, requests } = stubTransport(() => ({ status: 401, headers: {}, body: { error: { code: "x", message: "y" } } }));
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport, testOnlyCatalogueEntry: VIEW });
    const service = await connector.listContacts(context({ identity: { kind: "service", reference: "SERVICE-CON-21" } }), {});
    expect(service).toMatchObject({ status: "failure", error: { category: "unauthorised" } });
    expect(requests).toHaveLength(0);
    const refused = await connector.listContacts(context(), {});
    expect(refused).toMatchObject({ status: "failure", error: { category: "unauthorised" } });
    expect(requests).toHaveLength(1);
  });

  it("never logs the user's token or a value of the reply", async () => {
    const lines: unknown[] = [];
    const { transport } = stubTransport();
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport, testOnlyCatalogueEntry: VIEW, diagnostics: (line) => lines.push(line) });
    await connector.listAccounts(context(), {});
    expect(lines.length).toBeGreaterThan(0);
    expect(JSON.stringify(lines)).not.toContain(USER_TOKEN);
    expect(JSON.stringify(lines)).not.toContain("Synthetic Directorate");
    expect(lines[lines.length - 1]).toMatchObject({ target: "CON-19", operation: "listAccounts", outcome: "success", requestIdentifier: REQUEST_ID });
  });
});

describe("T-MODE-01 live is refused", () => {
  it("makes a connector that refuses every operation, says disabled, and makes no call", async () => {
    const { transport, requests } = stubTransport();
    const lines: unknown[] = [];
    const connector = createDynamicsConnector(simulatedDynamicsSettings({ mode: "live", environment: "client" }), { transport, diagnostics: (line) => lines.push(line) });
    expect(await connector.listAccounts(context(), {})).toMatchObject({ status: "failure", error: { category: "forbidden", ruleId: "live_refused" } });
    expect(await connector.readContact(context(), ACCOUNT_ID)).toMatchObject({ status: "failure", error: { ruleId: "live_refused" } });
    expect(await connector.health(context())).toEqual({ state: "unknown", mode: "disabled" });
    expect(requests).toHaveLength(0);
    expect(lines).toContainEqual({ target: "CON-19", event: "connector_disabled", reason: "live_refused" });
  });

  it("is read from CON19_MODE by the settings, and the factory refuses it", async () => {
    const settings = dynamicsSettingsFromVariables({ CON19_MODE: "live" }, "client");
    expect(settings.mode).toBe("live");
    const connector = createDynamicsConnector(settings, { transport: stubTransport().transport });
    expect(await connector.listAccounts(context(), {})).toMatchObject({ error: { ruleId: "live_refused" } });
  });

  it("refuses a mode that is not simulated, sandbox or live", () => {
    expect(() => dynamicsSettingsFromVariables({ CON19_MODE: "demo" }, "simulation")).toThrow(/CON19_MODE/);
  });
});

describe("T-MODE-02 sandbox changes only settings", () => {
  it("gives setting_missing without them, with no call", async () => {
    const { transport, requests } = stubTransport();
    const settings = dynamicsSettingsFromVariables({ CON19_MODE: "sandbox" }, "sandbox");
    expect(settings.baseUrl).toBeUndefined();
    const connector = createDynamicsConnector(settings, { transport });
    expect(await connector.listAccounts(context(), {})).toMatchObject({ status: "failure", error: { category: "forbidden", ruleId: "setting_missing" } });
    expect(requests).toHaveLength(0);
  });

  it("with its settings goes by the catalogue's location, which is not recorded, so no call", async () => {
    const { transport, requests } = stubTransport();
    const settings = dynamicsSettingsFromVariables({
      CON19_MODE: "sandbox", CON19_BASE_URL: "https://sandbox.example", CON19_ATTEMPT_TIMEOUT_MILLISECONDS: "2000", CON19_TOTAL_BUDGET_MILLISECONDS: "9000",
      CON19_RETRY_LIMIT: "2", CON19_BACK_OFF_MILLISECONDS: "200", CON19_BREAKER_FAILURES: "5", CON19_BREAKER_OPEN_MILLISECONDS: "30000",
      CON19_RATE_LIMIT: "10", CON19_PAGE_SIZE: "50", CON19_MAX_PAGES: "20",
    }, "sandbox");
    const connector = createDynamicsConnector(settings, { transport });
    expect(await connector.listAccounts(context(), {})).toMatchObject({ status: "failure", error: { category: "forbidden", ruleId: "location_not_approved" } });
    expect(requests).toHaveLength(0);
  });

  it("refuses the test-only catalogue view outside simulated mode and outside a test run", () => {
    const { transport } = stubTransport();
    const sandbox = simulatedDynamicsSettings({ mode: "sandbox", environment: "sandbox" });
    expect(() => createDynamicsConnector(sandbox, { transport, testOnlyCatalogueEntry: VIEW })).toThrow(/test-only/i);
    vi.stubEnv("NODE_ENV", "production");
    expect(() => createDynamicsConnector(simulatedDynamicsSettings(), { transport, testOnlyCatalogueEntry: VIEW })).toThrow(/test-only/i);
  });
});

describe("T-LOC-01 a location not recorded as Australia stops every call", () => {
  it.each([
    ["the catalogue as it stands (a placeholder)", undefined],
    ["a recorded location outside Australia", { dataClasses: VIEW.dataClasses, residency: "Germany" }],
    ["no recorded location", { dataClasses: VIEW.dataClasses, residency: undefined }],
    ["an empty location", { dataClasses: VIEW.dataClasses, residency: "" }],
    ["a placeholder", { dataClasses: VIEW.dataClasses, residency: "<must be Australia>" }],
  ])("%s gives forbidden: location_not_approved and makes 0 calls", async (_name, entry) => {
    const { transport, requests } = stubTransport();
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport, ...(entry ? { testOnlyCatalogueEntry: entry } : {}) });
    for (const result of [
      await connector.listAccounts(context(), {}), await connector.readAccount(context(), ACCOUNT_ID),
      await connector.listContacts(context(), {}), await connector.readContact(context(), ACCOUNT_ID),
    ]) {
      expect(result).toMatchObject({ status: "failure", error: { category: "forbidden", ruleId: "location_not_approved" } });
    }
    expect(requests).toHaveLength(0);
  });

  it("an approved location with no approved class gives forbidden: no_class_approved and 0 calls", async () => {
    const { transport, requests } = stubTransport();
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport, testOnlyCatalogueEntry: { dataClasses: [], residency: "Australia" } });
    expect(await connector.listContacts(context(), {})).toMatchObject({ status: "failure", error: { category: "forbidden", ruleId: "no_class_approved" } });
    expect(requests).toHaveLength(0);
  });
});

describe("what the connector sends and gives under the view", () => {
  it("sends only GET, with the mapped $select, the user's token, the request id and the page size, to the environment's own address", async () => {
    const { transport, requests } = stubTransport();
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport, testOnlyCatalogueEntry: VIEW });
    const result = await connector.listAccounts(context(), { pageSize: 20 });
    expect(result).toMatchObject({ status: "success", value: { items: [{ accountId: ACCOUNT_ID, organisationName: "Synthetic Directorate", website: null, city: null }], nextPageToken: null } });
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({ method: "GET" });
    expect(requests[0].url.startsWith("https://127.0.0.1:3464/api/data/v9.2/accounts?")).toBe(true);
    expect(decodeURIComponent(requests[0].url)).toContain("$select=accountid,name,websiteurl,address1_city");
    expect(requests[0].headers).toMatchObject({ authorization: `Bearer ${USER_TOKEN}`, "x-ms-client-request-id": REQUEST_ID, prefer: "odata.maxpagesize=20", "odata-version": "4.0" });
  });

  it("an empty result is a success with no items, never not_found", async () => {
    const { transport } = stubTransport(() => ({ status: 200, headers: {}, body: { value: [] } }));
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport, testOnlyCatalogueEntry: VIEW });
    expect(await connector.listContacts(context(), {})).toMatchObject({ status: "success", value: { items: [], nextPageToken: null } });
  });

  it("names the columns it left out of a page", async () => {
    const { transport } = stubTransport();
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport, testOnlyCatalogueEntry: { dataClasses: ["general"], residency: "Australia" } });
    const result = await connector.listAccounts(context(), {});
    expect(result).toMatchObject({ status: "success", value: { items: [{ accountId: ACCOUNT_ID, city: null }], omittedFieldNames: ["organisationName", "website"] } });
  });
});
