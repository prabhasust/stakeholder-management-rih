// T082: payload-free diagnostics (FR-017). The log lines of the connector (its diagnostics), the documents gateway
// (its log function), the documents mock (its request log, status view and the run manager's shared log) and anything
// written to the console hold a request id and an outcome, but no file name, file content, token or pre-authenticated
// download address. Metrics and alerts are F-011's.
import { afterEach, describe, expect, it, vi } from "vitest";
import { SHARED_ERROR_CATEGORIES } from "../../connectors/shared/result";
import { createDocumentsGateway, type DocumentsGatewayLogEntry } from "../../services/bff/src/documents/documents-gateway";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { moveRequestFor } from "../helpers/document-move-checks";
import { newRequestId, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";
import { groupsClearedForEveryFolder, recordStoreStandIn } from "../helpers/record-store-stand-in";

const FILE_NAME = "diagnostics-probe-file.txt";
const CONTENT_MARKER = "DIAGNOSTICS-CONTENT-MARKER";
const OUTCOMES = new Set<string>(["success", ...SHARED_ERROR_CATEGORIES]);

describe("T082 payload-free diagnostics", () => {
  let harness: ConnectorHarness;
  afterEach(async () => {
    vi.restoreAllMocks();
    await harness?.close();
  });

  it("every log line has a request id and an outcome, and none holds a file name, content, token or download address", async () => {
    const consoleLines: string[] = [];
    for (const method of ["log", "info", "warn", "error", "debug"] as const) {
      vi.spyOn(console, method).mockImplementation((...parts: unknown[]) => { consoleLines.push(parts.map(String).join(" ")); });
    }
    harness = await startConnectorHarness();
    const gatewayLog: DocumentsGatewayLogEntry[] = [];
    const gateway = createDocumentsGateway({
      documents: harness.connector,
      records: createRecordsGateway(recordStoreStandIn({ scope: "network", sensitivity: "sensitive" }, [])),
      sendSecurityEvent: () => undefined, raiseAlert: () => undefined,
      log: (entry) => gatewayLog.push(entry),
    });
    const context = harness.as("SEED-USER-004");
    const user = { reference: "SEED-USER-004", token: context.userToken, groups: context.userGroups, confirmedGroups: groupsClearedForEveryFolder() };

    // Store, read, download, list, a refused read and a move: successes and failures both.
    const request = storeRequestFor("network", "sensitive", { fileName: FILE_NAME, content: Buffer.from(`${CONTENT_MARKER}\n`, "utf8") });
    const stored = await harness.connector.storeDocument(harness.as("SEED-USER-004", newRequestId("diag")), request);
    if (stored.status !== "success") throw new Error("The file could not be stored.");
    const ref = stored.value.pointer.ref;
    expect((await gateway.forUser(user, newRequestId("diag")).readDocumentDetails(ref)).status).toBe("success");
    expect((await gateway.forUser(user, newRequestId("diag")).downloadDocument(ref)).status).toBe("success");
    expect((await harness.connector.listDocuments(harness.as("SEED-USER-004", newRequestId("diag")), harness.folder("network", "sensitive"), {})).status).toBe("success");
    const refused = await harness.connector.readDocumentDetails(harness.as("SEED-USER-001", newRequestId("diag")), { ...ref, itemId: "item-that-is-not-there" });
    expect(refused.status).toBe("failure");
    const moved = await harness.connector.moveDocument(
      harness.as("SEED-USER-004", newRequestId("diag")),
      moveRequestFor({ hubDocumentId: request.hubDocumentId, ref, scope: "network", sensitivity: "sensitive" }, "retail-facing", "sensitive"),
    );
    expect(moved.status).toBe("success");

    // Every line carries a request id and an outcome: a shared category (or success) for the hub's own logs, the
    // HTTP status for the mock's.
    expect(harness.diagnostics.length).toBeGreaterThanOrEqual(6);
    for (const line of harness.diagnostics) {
      expect(line.requestIdentifier).toMatch(/\S/);
      expect(OUTCOMES.has(line.outcome)).toBe(true);
    }
    expect(harness.diagnostics.some((line) => line.outcome !== "success")).toBe(true);
    expect(gatewayLog.length).toBeGreaterThanOrEqual(2);
    for (const line of gatewayLog) {
      expect(line.requestIdentifier).toMatch(/\S/);
      expect(OUTCOMES.has(line.outcome)).toBe(true);
    }
    for (const line of harness.log()) {
      expect(line.requestId).toMatch(/\S/);
      expect(line.outcome).toMatch(/^\d{3}$/);
    }

    // None of them holds a payload or a credential.
    const tokens = [...Object.values(harness.run.tokens), harness.run.serviceToken];
    const everyLog = JSON.stringify({
      connector: harness.diagnostics,
      gateway: gatewayLog,
      mock: harness.log(),
      statusView: harness.running.mock.statusView(harness.run.runId, "SEED-USER-001"),
      runManager: harness.running.manager.status(harness.run.runId),
      console: consoleLines,
    });
    expect(everyLog).not.toContain(FILE_NAME);
    expect(everyLog).not.toContain("diagnostics-probe-file");
    expect(everyLog).not.toContain(CONTENT_MARKER);
    expect(everyLog).not.toContain(request.title);
    expect(everyLog).not.toMatch(/\/download\//);
    for (const token of tokens) expect(everyLog).not.toContain(token);
  });
});
