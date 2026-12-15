// F-033 T089 (TS-35; FR-039, FR-040, NFR-INT-05, NFR-INT-08, NFR-ARC-02, SIM-MCK-08, SIM-MCK-10, SIM-MCK-11, US8-s7, US8-s8, US8-s9,
// US8-s13): the mode, location and class rules of CON-06 and CON-07. One mode setting each, and it changes only the address;
// `live` is refused in every environment; a `*_PROCESSING_LOCATION` other than Australia makes the connector impossible to build;
// a planted column of a class the target does not carry is dropped, named in the diagnostic and never reaches the mock; simulated
// mode needs no tenant credential; no Graph scope string is written in the connector code.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createExcelWorkbooksConnector } from "../../connectors/excel-workbooks";
import { workbooksSettingsFromEnvironment } from "../../connectors/excel-workbooks";
import { buildWorkbooksSettings } from "../../connectors/excel-workbooks/settings";
import { createOnenoteNotesConnector, notesSettingsFromEnvironment } from "../../connectors/onenote-notes";
import { buildNotesSettings } from "../../connectors/onenote-notes/settings";
import { GRAPH_CONNECTOR_LIMITS } from "../../connectors/shared/call-guard";
import { createRequestContext, type ConnectorDiagnostic } from "../../connectors/shared/request-context";
import { createExcelWorkbooksMock } from "../../mocks/excel-workbooks/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { readJson, type OutlookSeed, type SeedRecord } from "../support/outlook-seed-files";

const ENVIRONMENTS = ["developer", "simulation", "sandbox", "client"] as const;

describe("one mode setting, and it changes only the address (US8-s7, SIM-MCK-03)", () => {
  it("CON06_MODE simulated to sandbox changes the mode and the address and nothing else", () => {
    const environment = { CON06_MODE: "simulated", CON06_SIMULATED_URL: "https://127.0.0.1:3449/v1.0", CON06_SANDBOX_URL: "https://127.0.0.2:3449/v1.0", CON06_PROCESSING_LOCATION: "Australia" };
    const simulated = notesSettingsFromEnvironment(environment, "developer");
    const sandbox = notesSettingsFromEnvironment({ ...environment, CON06_MODE: "sandbox" }, "developer");
    expect(simulated.baseUrl).toBe("https://127.0.0.1:3449/v1.0");
    expect(sandbox.baseUrl).toBe("https://127.0.0.2:3449/v1.0");
    expect({ ...sandbox, mode: "x", baseUrl: "x" }).toEqual({ ...simulated, mode: "x", baseUrl: "x" });
  });

  it("CON07_MODE simulated to sandbox changes the mode and the address and nothing else", () => {
    const environment = { CON07_MODE: "simulated", CON07_SIMULATED_URL: "https://127.0.0.1:3450/v1.0", CON07_SANDBOX_URL: "https://127.0.0.2:3450/v1.0", CON07_PROCESSING_LOCATION: "Australia" };
    const simulated = workbooksSettingsFromEnvironment(environment, "developer");
    const sandbox = workbooksSettingsFromEnvironment({ ...environment, CON07_MODE: "sandbox" }, "developer");
    expect(simulated.baseUrl).toBe("https://127.0.0.1:3450/v1.0");
    expect(sandbox.baseUrl).toBe("https://127.0.0.2:3450/v1.0");
    expect({ ...sandbox, mode: "x", baseUrl: "x" }).toEqual({ ...simulated, mode: "x", baseUrl: "x" });
  });

  it("sandbox mode with no sandbox address is refused, and a mode that is not one of the three is refused", () => {
    const options = { environment: "developer" as const, simulatedUrl: "https://127.0.0.1:3449/v1.0", processingLocation: "Australia" };
    expect(() => buildNotesSettings({ ...options, mode: "sandbox" })).toThrow(/CON06_SANDBOX_URL/);
    expect(() => buildWorkbooksSettings({ ...options, mode: "sandbox" })).toThrow(/CON07_SANDBOX_URL/);
    expect(() => buildNotesSettings({ ...options, mode: "pretend" })).toThrow(/CON06_MODE/);
    expect(() => buildWorkbooksSettings({ ...options, mode: "pretend" })).toThrow(/CON07_MODE/);
  });
});

describe("live is refused (US8-s8, FR-039, SIM-MCK-10)", () => {
  it.each(ENVIRONMENTS)("CON-06 and CON-07 refuse `live` in the %s environment", (environment) => {
    expect(() => notesSettingsFromEnvironment({ CON06_MODE: "live", CON06_SIMULATED_URL: "https://127.0.0.1:3449/v1.0", CON06_PROCESSING_LOCATION: "Australia" }, environment)).toThrow(/live/i);
    expect(() => workbooksSettingsFromEnvironment({ CON07_MODE: "live", CON07_SIMULATED_URL: "https://127.0.0.1:3450/v1.0", CON07_PROCESSING_LOCATION: "Australia" }, environment)).toThrow(/live/i);
  });
});

describe("the processing location (US8-s9, NFR-INT-05, SIM-MCK-11)", () => {
  it.each(["Australia", "Singapore", "", undefined])("CON06_PROCESSING_LOCATION %s and CON07_PROCESSING_LOCATION %s: only Australia builds", (location) => {
    const notes = () => notesSettingsFromEnvironment({ CON06_MODE: "simulated", CON06_SIMULATED_URL: "https://127.0.0.1:3449/v1.0", CON06_PROCESSING_LOCATION: location }, "developer");
    const workbooks = () => workbooksSettingsFromEnvironment({ CON07_MODE: "simulated", CON07_SIMULATED_URL: "https://127.0.0.1:3450/v1.0", CON07_PROCESSING_LOCATION: location }, "developer");
    if (location === "Australia") {
      expect(notes().processingLocation).toBe("Australia");
      expect(workbooks().processingLocation).toBe("Australia");
    } else {
      expect(notes).toThrow(/Australia/);
      expect(workbooks).toThrow(/Australia/);
    }
  });

  it("the limits are the approved ones: 8 s an attempt, 30 s a call, two retries, 500 ms first wait", () => {
    const settings = notesSettingsFromEnvironment({ CON06_MODE: "simulated", CON06_SIMULATED_URL: "https://127.0.0.1:3449/v1.0", CON06_PROCESSING_LOCATION: "Australia" }, "developer");
    expect(settings.limits).toEqual({ ...GRAPH_CONNECTOR_LIMITS });
    expect(GRAPH_CONNECTOR_LIMITS).toMatchObject({ attemptTimeoutMilliseconds: 8_000, callBudgetMilliseconds: 30_000, retryLimit: 2, backOffMilliseconds: 500 });
  });
});

describe("simulated mode needs no tenant credential (NFR-INT-08)", () => {
  it("builds from the address and the location alone, and reads no secret setting", () => {
    const settings = notesSettingsFromEnvironment({ CON06_MODE: "simulated", CON06_SIMULATED_URL: "https://127.0.0.1:3449/v1.0", CON06_PROCESSING_LOCATION: "Australia" }, "developer");
    expect(Object.keys(settings).filter((name) => /secret|password|credential|clientId|tenant/i.test(name))).toEqual([]);
    expect(() => createOnenoteNotesConnector({ environment: "developer", mode: "simulated", simulatedUrl: "https://127.0.0.1:3449/v1.0", processingLocation: "Australia" })).not.toThrow();
    expect(() => createExcelWorkbooksConnector({ environment: "developer", mode: "simulated", simulatedUrl: "https://127.0.0.1:3450/v1.0", processingLocation: "Australia" })).not.toThrow();
  });
});

describe("a planted column of a class the target does not carry (FR-040, US8-s13)", () => {
  const seed = readJson<OutlookSeed>("data/synthetic/seeds/sys-022.json");
  const steward = (seed.records.find((record) => record.itemId === "WB-SE-MASTER") as SeedRecord).ownerUserId;

  it("is dropped on write, named in the diagnostic, and its header never reaches the mock", async () => {
    const manager = new MockRunManager(100);
    const mock = createExcelWorkbooksMock({ manager });
    const listening = await mock.listen(0);
    try {
      const { runId, tokens } = mock.createRun();
      const diagnostics: ConnectorDiagnostic[] = [];
      const connector = createExcelWorkbooksConnector({
        environment: "developer", mode: "simulated", simulatedUrl: `${listening.url}/v1.0`, processingLocation: "Australia", caCertificatePem: listening.certificatePem,
        onDiagnostic: (diagnostic) => diagnostics.push(diagnostic),
      });
      const context = { identity: { kind: "signed-in" as const, reference: steward }, userToken: tokens[steward], requestContext: createRequestContext() };
      const written = await connector.writeListTable(context, {
        path: "Exports/Planted.xlsx", about: [["List", "Planted"]], replaceExisting: true,
        list: { columns: [{ header: "Name", dataClass: "general" }, { header: "PlantedSecretColumn", dataClass: "restricted" }], rows: [["A", "never sent"]] },
      });
      expect(written.status === "success" && written.value.omittedColumns).toEqual(["PlantedSecretColumn"]);
      expect(diagnostics.at(-1)?.omittedFieldNames).toEqual(["PlantedSecretColumn"]);
      expect(JSON.stringify(diagnostics)).not.toContain("never sent");
      expect(mock.requestLog(runId).flatMap((entry) => entry.writtenHeaders ?? [])).not.toContain("PlantedSecretColumn");
      expect(mock.tableOf(runId, steward, "Exports/Planted.xlsx", "SRIHList")?.columns).toEqual(["Name"]);
    } finally {
      await listening.close();
    }
  });
});

describe("no Graph scope string is written in the connector code (NFR-ARC-02)", () => {
  it("CON-06 and CON-07 hold no scope name: the sign-in layer asks for the scopes, never the connector", () => {
    const files = ["onenote-notes", "excel-workbooks", "shared"].flatMap((folder) => readdirSync(join("connectors", folder)).filter((name) => name.endsWith(".ts")).map((name) => join("connectors", folder, name)));
    const scopes = /\b(?:Notes|Files|Sites|Mail|Calendars|User|Group|Directory)\.(?:Read|ReadWrite|Create|Send|Manage)(?:\.\w+)?\b|graph\.microsoft\.com\/\.default/;
    expect(files.filter((file) => scopes.test(readFileSync(file, "utf8")))).toEqual([]);
  });
});
