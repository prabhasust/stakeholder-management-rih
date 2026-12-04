// T069: the request id goes all the way through (T-RID-01; FR-017; SIM-MCK-12): from the documents gateway to the
// connector's diagnostic, the mock's request log (`client-request-id`) and the CON-12 call. The pre-authenticated
// download address is in no log.
import { afterEach, describe, expect, it } from "vitest";
import { createDocumentsGateway, type DocumentsGatewayLogEntry } from "../../services/bff/src/documents/documents-gateway";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";
import { groupsClearedForEveryFolder, recordStoreStandIn } from "../helpers/record-store-stand-in";

describe("T069 the request id through gateway, connector, mock and CON-12", () => {
  let harness: ConnectorHarness;
  afterEach(async () => harness?.close());

  it("T-RID-01: one request id in every log, and no download address in any", async () => {
    harness = await startConnectorHarness();
    const stored = await harness.connector.storeDocument(harness.as("SEED-USER-001"), storeRequestFor("network", "sensitive"));
    if (stored.status !== "success") throw new Error("The file could not be stored.");
    const gatewayLog: DocumentsGatewayLogEntry[] = [];
    const gateway = createDocumentsGateway({
      documents: harness.connector,
      records: createRecordsGateway(recordStoreStandIn({ scope: "network", sensitivity: "sensitive" }, [])),
      sendSecurityEvent: () => undefined, raiseAlert: () => undefined,
      log: (entry) => gatewayLog.push(entry),
    });
    const context = harness.as("SEED-USER-001");
    const user = { reference: "SEED-USER-001", token: context.userToken, groups: context.userGroups, confirmedGroups: groupsClearedForEveryFolder() };

    const detailsId = "rid-details-0001";
    const details = await gateway.forUser(user, detailsId).readDocumentDetails(stored.value.pointer.ref);
    expect(details.status).toBe("success");
    expect(gatewayLog).toContainEqual({ operation: "readDocumentDetails", requestIdentifier: detailsId, outcome: "success" });
    expect(harness.diagnostics.some((entry) => entry.requestIdentifier === detailsId && entry.operation === "readDocumentDetails")).toBe(true);
    expect(harness.log().filter((entry) => entry.requestId === detailsId).map((entry) => entry.operation)).toContain("getItem");
    expect(harness.labels.calls.filter((call) => call.requestIdentifier === detailsId).map((call) => call.kind)).toEqual(["read"]);

    const downloadId = "rid-download-0001";
    const download = await gateway.forUser(user, downloadId).downloadDocument(stored.value.pointer.ref);
    expect(download.status).toBe("success");
    const downloadEntries = harness.log().filter((entry) => entry.requestId === downloadId).map((entry) => entry.operation);
    expect(downloadEntries).toEqual(expect.arrayContaining(["getItem", "getItemContent", "getPreAuthenticatedContent"]));

    // The short-lived address (`/download/<id>`) is in no log: not the gateway's, the connector's or the mock's.
    const everyLog = JSON.stringify({ gatewayLog, diagnostics: harness.diagnostics, mock: harness.log() });
    expect(everyLog).not.toMatch(/\/download\//);
    expect(JSON.stringify(download)).not.toMatch(/\/download\//);
  });
});
