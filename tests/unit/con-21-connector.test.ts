// T037 (F-039 FR-007, FR-010, FR-012, FR-013, FR-015, FR-025, FR-034, NFR-INT-08, NFR-SEC-A11, SIM-CON-04, SIM-CON-08,
// SIM-MCK-11): CON-21's mapping, classification filter, operations and refusals, against a stub transport (T-MAP-03,
// T-DCF-02, T-OPS-01, T-ERR-01, T-MODE-01, T-MODE-02, T-LOC-01). Synthetic data only.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createPowerPagesConnector } from "../../connectors/power-pages";
import { SUBMISSION_COLUMNS, SUBMISSION_SELECT, mapSubmissionRow } from "../../connectors/power-pages/mapping";
import type { PortalCallContext } from "../../connectors/power-pages/port";
import { portalSettingsFromVariables, simulatedPortalSettings } from "../../connectors/power-pages/settings";
import type { Transport, TransportReply, TransportRequest } from "../../connectors/shared/dataverse-read-client";
import { SHARED_ERROR_CATEGORIES } from "../../connectors/shared/result";

const VIEW = { dataClasses: ["public", "general", "general-personal"], residency: "Australia" };
const ID = "5eed0393-0000-4000-8000-000000000001";
const REQUEST_ID = "6f1c2c2e-0c53-4d0b-9a60-1d0e9b1f2a77";
const SERVICE_TOKEN = "test-only-service-value-that-must-never-be-logged";
const row = {
  srih_consultationsubmissionid: ID, srih_consultationreference: "CONS-SIM-001", srih_submittername: "Synthetic Submitter",
  srih_submissiontext: "A synthetic procedural submission.", createdon: "2026-12-01T01:02:03Z",
};
const context = (overrides: Partial<PortalCallContext> = {}): PortalCallContext => ({ requestContext: { requestIdentifier: REQUEST_ID }, ...overrides });
const noneHandedOn = () => { const ids = new Set<string>(); return { has: (id: string) => ids.has(id), addAll: (more: string[]) => more.forEach((id) => ids.add(id)), count: () => ids.size }; };

function stubTransport(answer: (request: TransportRequest) => TransportReply | Promise<TransportReply> = () => ({ status: 200, headers: {}, body: { value: [row] } })) {
  const requests: TransportRequest[] = [];
  const transport: Transport = async (request) => { requests.push(request); return answer(request); };
  return { transport, requests };
}
const FAST = { retryLimit: 0, attemptTimeoutMilliseconds: 500, totalBudgetMilliseconds: 1_000 };
const tokenSource = async () => SERVICE_TOKEN;
afterEach(() => { vi.unstubAllEnvs(); });

describe("T-MAP-03 the mapping is data-model §3.2", () => {
  it("maps each column to its hub field and class, and selects nothing else", () => {
    expect(SUBMISSION_COLUMNS).toEqual([
      { field: "submissionId", column: "srih_consultationsubmissionid", dataClass: "general" },
      { field: "consultationReference", column: "srih_consultationreference", dataClass: "public" },
      { field: "submitterName", column: "srih_submittername", dataClass: "general-personal" },
      { field: "text", column: "srih_submissiontext", dataClass: "general" },
      { field: "submittedAt", column: "createdon", dataClass: "general" },
    ]);
    expect(SUBMISSION_SELECT).toBe("srih_consultationsubmissionid,srih_consultationreference,srih_submittername,srih_submissiontext,createdon");
  });

  it("passes on every mapped field under the full view", () => {
    expect(mapSubmissionRow(row, VIEW.dataClasses).item).toEqual({
      submissionId: ID, consultationReference: "CONS-SIM-001", submitterName: "Synthetic Submitter", text: "A synthetic procedural submission.", submittedAt: "2026-12-01T01:02:03Z",
    });
  });
});

describe("T-DCF-02 the classification filter drops what the approved classes do not cover", () => {
  it("has 3 of 3 planted fields absent from the mapping, after checking all three are in the input", () => {
    const planted = { governmentid: "RESTRICTED-PLANT", srih_opinion: "OPINION-PLANT", birthdate: "SENSITIVE-PLANT" };
    const input = { ...row, ...planted };
    for (const value of Object.values(planted)) expect(JSON.stringify(input)).toContain(value);
    const mapped = mapSubmissionRow(input, VIEW.dataClasses);
    for (const value of Object.values(planted)) expect(JSON.stringify(mapped), value).not.toContain(value);
    expect(mapped.omittedFieldNames.sort()).toEqual(["birthdate", "governmentid", "srih_opinion"]);
  });

  it("has 3 of 3 absent from what the connector hands on: a record that carries them fails the contract and is rejected", async () => {
    const planted = { governmentid: "RESTRICTED-PLANT", srih_opinion: "OPINION-PLANT", birthdate: "SENSITIVE-PLANT" };
    const second = { ...row, srih_consultationsubmissionid: "5eed0393-0000-4000-8000-000000000002" };
    const { transport } = stubTransport(() => ({ status: 200, headers: {}, body: { value: [{ ...row, ...planted }, second] } }));
    const connector = createPowerPagesConnector(simulatedPortalSettings(FAST), { transport, tokenSource, testOnlyCatalogueEntry: VIEW });
    const result = await connector.readNewSubmissions(context(), noneHandedOn());
    expect(result.status).toBe("success");
    for (const value of Object.values(planted)) expect(JSON.stringify(result), value).not.toContain(value);
    if (result.status === "success") {
      expect(result.value.handedOn.map((item) => item.submissionId)).toEqual([second.srih_consultationsubmissionid]);
      expect(result.value.rejected).toEqual([{ submissionId: ID, category: "bad_data" }]);
    }
  });

  it("passes on only the fields of an approved class", async () => {
    const { transport } = stubTransport();
    const connector = createPowerPagesConnector(simulatedPortalSettings(FAST), { transport, tokenSource, testOnlyCatalogueEntry: { dataClasses: ["general"], residency: "Australia" } });
    const result = await connector.readNewSubmissions(context(), noneHandedOn());
    if (result.status !== "success") throw new Error("expected success");
    expect(result.value.handedOn).toEqual([{ submissionId: ID, text: row.srih_submissiontext, submittedAt: row.createdon }]);
  });
});

describe("T-OPS-01 health and capabilities", () => {
  it("gives { unknown, disabled } as the catalogue stands, with no call", async () => {
    const { transport, requests } = stubTransport();
    const connector = createPowerPagesConnector(simulatedPortalSettings(), { transport, tokenSource });
    expect(await connector.health()).toEqual({ state: "unknown", mode: "disabled" });
    expect(requests).toHaveLength(0);
  });

  it("under the test-only view makes one small read with its own token, and gives available", async () => {
    const { transport, requests } = stubTransport();
    const connector = createPowerPagesConnector(simulatedPortalSettings(), { transport, tokenSource, testOnlyCatalogueEntry: VIEW });
    expect(await connector.health(context())).toEqual({ state: "available", mode: "simulated" });
    expect(requests).toHaveLength(1);
    expect(requests[0].headers.prefer).toBe("odata.maxpagesize=1");
  });

  it("gives unavailable when the site is down", async () => {
    const { transport } = stubTransport(() => ({ status: 503, headers: {}, body: undefined }));
    const connector = createPowerPagesConnector(simulatedPortalSettings(FAST), { transport, tokenSource, testOnlyCatalogueEntry: VIEW });
    expect(await connector.health(context())).toEqual({ state: "unavailable", mode: "simulated" });
  });

  it("lists exactly two operations, as the service, and the port has no write", () => {
    const connector = createPowerPagesConnector(simulatedPortalSettings(), { transport: stubTransport().transport, tokenSource });
    expect(connector.capabilities()).toEqual({ operations: ["readNewSubmissions", "readSubmission"], actsAs: "service" });
    expect(Object.keys(connector).sort()).toEqual(["capabilities", "circuitState", "health", "readNewSubmissions", "readSubmission"]);
  });
});

describe("only CON-21's own identity is used: a user token is never sent", () => {
  it("sends the service token and no other, whatever the caller's context holds, and only GET", async () => {
    const { transport, requests } = stubTransport();
    const connector = createPowerPagesConnector(simulatedPortalSettings(FAST), { transport, tokenSource, testOnlyCatalogueEntry: VIEW });
    const withUserToken = { ...context(), userToken: "test-only-USER-VALUE-MUST-NOT-BE-SENT" } as PortalCallContext;
    await connector.readNewSubmissions(withUserToken, noneHandedOn());
    await connector.readSubmission(withUserToken, ID);
    expect(requests.length).toBeGreaterThan(1);
    for (const request of requests) {
      expect(request.method).toBe("GET");
      expect(request.headers.authorization).toBe(`Bearer ${SERVICE_TOKEN}`);
      expect(JSON.stringify(request)).not.toContain("USER-VALUE");
      expect(request.headers["x-ms-client-request-id"]).toBe(REQUEST_ID);
    }
  });

  it("gives unauthorised and makes no call when it has no token of its own", async () => {
    const { transport, requests } = stubTransport();
    const connector = createPowerPagesConnector(simulatedPortalSettings(FAST), { transport, testOnlyCatalogueEntry: VIEW });
    expect(await connector.readNewSubmissions(context(), noneHandedOn())).toMatchObject({ status: "failure", error: { category: "unauthorised" } });
    expect(requests).toHaveLength(0);
  });
});

describe("T-ERR-01 every failure is one of the nine categories", () => {
  it.each([[400, "bad_data"], [401, "unauthorised"], [403, "forbidden"], [404, "not_found"], [500, "unavailable"], [502, "unavailable"], [503, "unavailable"], [504, "unavailable"]])(
    "status %i gives %s", async (status, category) => {
      const { transport } = stubTransport(() => ({ status, headers: {}, body: undefined }));
      const connector = createPowerPagesConnector(simulatedPortalSettings(FAST), { transport, tokenSource, testOnlyCatalogueEntry: VIEW });
      const result = await connector.readSubmission(context(), ID);
      expect(result).toMatchObject({ status: "failure", error: { category } });
      expect(SHARED_ERROR_CATEGORIES).toContain(category);
    },
  );

  it("does not retry a 401, which is its own token being refused, nor a 500; it retries a 503", async () => {
    for (const [status, calls] of [[401, 1], [500, 1], [503, 3]] as const) {
      const { transport, requests } = stubTransport(() => ({ status, headers: {}, body: undefined }));
      const connector = createPowerPagesConnector(simulatedPortalSettings({ retryLimit: 2, backOffMilliseconds: 1 }), { transport, tokenSource, testOnlyCatalogueEntry: VIEW });
      await connector.readSubmission(context(), ID);
      expect(requests, String(status)).toHaveLength(calls);
    }
  });

  it("gives bad_data for a reply that is not the contract, and for an id that is not an id, with no call", async () => {
    const { transport, requests } = stubTransport(() => ({ status: 200, headers: {}, body: { unreadable: true } }));
    const connector = createPowerPagesConnector(simulatedPortalSettings(FAST), { transport, tokenSource, testOnlyCatalogueEntry: VIEW });
    expect(await connector.readSubmission(context(), ID)).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    const calls = requests.length;
    expect(await connector.readSubmission(context(), "not-an-id")).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    expect(requests).toHaveLength(calls);
  });

  it("writes a payload-free diagnostic: no token and no value", async () => {
    const lines: unknown[] = [];
    const connector = createPowerPagesConnector(simulatedPortalSettings(FAST), { transport: stubTransport().transport, tokenSource, testOnlyCatalogueEntry: VIEW, diagnostics: (line) => lines.push(line) });
    await connector.readNewSubmissions(context(), noneHandedOn());
    expect(JSON.stringify(lines)).not.toContain(SERVICE_TOKEN);
    expect(JSON.stringify(lines)).not.toContain("Synthetic Submitter");
    expect(lines[lines.length - 1]).toMatchObject({ target: "CON-21", operation: "readNewSubmissions", outcome: "success", requestIdentifier: REQUEST_ID });
  });
});

describe("T-MODE-01 live is refused; T-MODE-02 sandbox changes only settings", () => {
  it("makes a connector that refuses every operation with live_refused, says disabled, and makes no call", async () => {
    const { transport, requests } = stubTransport();
    const lines: unknown[] = [];
    const connector = createPowerPagesConnector(simulatedPortalSettings({ mode: "live", environment: "client" }), { transport, tokenSource, diagnostics: (line) => lines.push(line) });
    expect(await connector.readNewSubmissions(context(), noneHandedOn())).toMatchObject({ status: "failure", error: { category: "forbidden", ruleId: "live_refused" } });
    expect(await connector.health(context())).toEqual({ state: "unknown", mode: "disabled" });
    expect(requests).toHaveLength(0);
    expect(lines).toContainEqual({ target: "CON-21", event: "connector_disabled", reason: "live_refused" });
  });

  it("gives setting_missing in sandbox without its settings, with no call", async () => {
    const { transport, requests } = stubTransport();
    const settings = portalSettingsFromVariables({ CON21_MODE: "sandbox" }, "sandbox");
    expect(settings.baseUrl).toBeUndefined();
    const connector = createPowerPagesConnector(settings, { transport, tokenSource });
    expect(await connector.readNewSubmissions(context(), noneHandedOn())).toMatchObject({ error: { category: "forbidden", ruleId: "setting_missing" } });
    expect(requests).toHaveLength(0);
  });

  it("refuses a mode that is not simulated, sandbox or live, and the test-only view outside simulated mode and a test run", () => {
    expect(() => portalSettingsFromVariables({ CON21_MODE: "demo" }, "simulation")).toThrow(/CON21_MODE/);
    const { transport } = stubTransport();
    expect(() => createPowerPagesConnector(simulatedPortalSettings({ mode: "sandbox", environment: "sandbox" }), { transport, testOnlyCatalogueEntry: VIEW })).toThrow(/test-only/i);
    vi.stubEnv("NODE_ENV", "production");
    expect(() => createPowerPagesConnector(simulatedPortalSettings(), { transport, testOnlyCatalogueEntry: VIEW })).toThrow(/test-only/i);
  });
});

describe("T-LOC-01 a location not recorded as Australia stops every call", () => {
  it.each([
    ["the catalogue as it stands (a placeholder)", undefined],
    ["a recorded location outside Australia", { dataClasses: VIEW.dataClasses, residency: "Germany" }],
    ["no recorded location", { dataClasses: VIEW.dataClasses, residency: undefined }],
    ["a placeholder", { dataClasses: VIEW.dataClasses, residency: "<must be Australia>" }],
  ])("%s gives forbidden: location_not_approved and makes 0 calls", async (_name, entry) => {
    const { transport, requests } = stubTransport();
    const connector = createPowerPagesConnector(simulatedPortalSettings(), { transport, tokenSource, ...(entry ? { testOnlyCatalogueEntry: entry } : {}) });
    for (const result of [await connector.readNewSubmissions(context(), noneHandedOn()), await connector.readSubmission(context(), ID)]) {
      expect(result).toMatchObject({ status: "failure", error: { category: "forbidden", ruleId: "location_not_approved" } });
    }
    expect(requests).toHaveLength(0);
  });

  it("gives forbidden: no_class_approved and makes 0 calls when no class is approved", async () => {
    const { transport, requests } = stubTransport();
    const connector = createPowerPagesConnector(simulatedPortalSettings(), { transport, tokenSource, testOnlyCatalogueEntry: { dataClasses: [], residency: "Australia" } });
    expect(await connector.readNewSubmissions(context(), noneHandedOn())).toMatchObject({ error: { category: "forbidden", ruleId: "no_class_approved" } });
    expect(requests).toHaveLength(0);
  });
});
