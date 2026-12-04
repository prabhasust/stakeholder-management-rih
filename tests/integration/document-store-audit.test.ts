// T071: every access to a document is logged (T-AUDIT-01; FR-034, FS-ACC-08). CON-05 has no access-log operation:
// SharePoint feeds the Microsoft 365 audit log, and CON-12 (F-008) reads it. In simulated mode the documents mock's
// recorder (T094) stands in for that feed, writing into the SYS-010 mock of the same run. A read through the documents
// gateway and CON-05, with a known request id, is then found by CON-12's `readAuditEvents`, the request id in its id.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AuditLabelsConnector } from "../../connectors/audit-labels";
import { BackendRouter } from "../../mocks/shared/backend-router";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { mountAuditLabelsMock } from "../../mocks/sys-010-audit-labels";
import { addedAuditEventsOf } from "../../mocks/sys-010-audit-labels/audit-recorder";
import { createDocumentsGateway } from "../../services/bff/src/documents/documents-gateway";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { moveRequestFor, storeForMove } from "../helpers/document-move-checks";
import type { DocumentLabelsPort } from "../../connectors/document-store";
import { LABEL_OF, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";
import { groupsClearedForEveryFolder, recordStoreStandIn } from "../helpers/record-store-stand-in";
import { simulatedOptions, startRun } from "../support/conformance-harness";
import { targetFacts } from "../support/conformance-targets";
import { loadSimulationSettings } from "../support/simulation-settings";
import { startMockServer, type RunningMockServer } from "../support/start-mock-server";

const DAY = 24 * 60 * 60 * 1000;
const manager = new MockRunManager();
let control: RunningMockServer;
beforeAll(async () => {
  const router = new BackendRouter();
  mountAuditLabelsMock(router, manager);
  control = await startMockServer({ manager, backendRouter: router });
});
afterAll(async () => control.stop());

describe("T071 a document read is found in the audit log through CON-12", () => {
  let harness: ConnectorHarness;
  afterAll(async () => harness?.close());

  it("T-AUDIT-01: a read gives FileAccessed and a download FileDownloaded, each with its own request id", async () => {
    const auditRun = await startRun(targetFacts["audit-labels"], control.baseUrl);
    harness = await startConnectorHarness({ manager, runSettings: { auditRunId: auditRun.runId } });
    const stored = await harness.connector.storeDocument(harness.as("SEED-USER-001"), storeRequestFor("network", "sensitive"));
    if (stored.status !== "success") throw new Error("The file could not be stored.");
    const ref = stored.value.pointer.ref;
    const gateway = createDocumentsGateway({
      documents: harness.connector,
      records: createRecordsGateway(recordStoreStandIn({ scope: "network", sensitivity: "sensitive" }, [])),
      sendSecurityEvent: () => undefined, raiseAlert: () => undefined,
    });
    const context = harness.as("SEED-USER-001");
    const user = { reference: "SEED-USER-001", token: context.userToken, groups: context.userGroups, confirmedGroups: groupsClearedForEveryFolder() };

    const readId = "audit-read-0071";
    const downloadId = "audit-download-0071";
    expect((await gateway.forUser(user, readId).readDocumentDetails(ref)).status).toBe("success");
    expect((await gateway.forUser(user, downloadId).downloadDocument(ref)).status).toBe("success");

    const audit = new AuditLabelsConnector({ ...simulatedOptions(auditRun, { clock: { now: () => new Date() } }), labels: loadSimulationSettings() });
    const records = await audit.readAuditEvents({ start: new Date(Date.now() - DAY).toISOString(), end: new Date(Date.now() + DAY).toISOString() });

    const read = records.filter((record) => record.id.startsWith(`DOC-${readId}-`));
    expect(read.length).toBeGreaterThan(0);
    expect(read.every((record) => record.operation === "FileAccessed" && record.objectId === ref.itemId)).toBe(true);
    const downloaded = records.filter((record) => record.id.startsWith(`DOC-${downloadId}-`) && record.operation === "FileDownloaded");
    expect(downloaded).toHaveLength(1);
    expect(downloaded[0].objectId).toBe(ref.itemId);

    // CON-05 has no access-log operation: the evidence is CON-12's (D5).
    const operations = harness.connector.capabilities();
    expect(operations.status === "success" && operations.value.some((name) => /audit|log/i.test(name))).toBe(false);
  });
});

// G4 decision 2: the exact events of each connector sequence, one request id each, as test-strategy T-MCK-09 lists
// them. `nn` counts the events of one request id in order. The label calls here go to the CON-12 test double, so the
// SYS-010 label events of the list (store, both moves) are not made in this run; the T099 block below checks the same
// lists with them.
describe("T-MCK-09 the event list of each connector sequence", () => {
  let harness: ConnectorHarness;
  afterAll(async () => harness?.close());

  it("read, download, store and a move across scopes give the listed events, in order", async () => {
    const auditRun = await startRun(targetFacts["audit-labels"], control.baseUrl);
    harness = await startConnectorHarness({ manager, runSettings: { auditRunId: auditRun.runId } });
    const eventsOf = (requestId: string): Array<[string, string]> => addedAuditEventsOf(manager, auditRun.runId)
      .filter((event) => String(event.record.id).startsWith(`DOC-${requestId}-`))
      .map((event) => [String(event.record.id), `${String(event.record.operation)} ${String(event.record.objectId)}`]);

    const storeId = "seq-store-0001";
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive", storeId);
    const item = stored.ref.itemId;
    expect(eventsOf(storeId)).toEqual([[`DOC-${storeId}-01`, `FileModified ${item}`]]);

    const readId = "seq-read-0001";
    expect((await harness.connector.readDocumentDetails(harness.as("SEED-USER-004", readId), stored.ref)).status).toBe("success");
    expect(eventsOf(readId)).toEqual([[`DOC-${readId}-01`, `FileAccessed ${item}`]]);

    const downloadId = "seq-download-0001";
    expect((await harness.connector.downloadDocument(harness.as("SEED-USER-004", downloadId), stored.ref)).status).toBe("success");
    expect(eventsOf(downloadId)).toEqual([
      [`DOC-${downloadId}-01`, `FileAccessed ${item}`],
      [`DOC-${downloadId}-02`, `FileDownloaded ${item}`],
    ]);

    const withinId = "seq-within-0001";
    const other = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const within = await harness.connector.moveDocument(harness.as("SEED-USER-004", withinId), moveRequestFor(other, "network", "general"));
    expect(within.status).toBe("success");
    expect(eventsOf(withinId)).toEqual([
      [`DOC-${withinId}-01`, `FileAccessed ${other.ref.itemId}`], // the user reads the from item
      [`DOC-${withinId}-02`, `FileModified ${other.ref.itemId}`], // moveItem to the new level's folder (same id)
    ]);

    const moveId = "seq-move-0001";
    const moved = await harness.connector.moveDocument(harness.as("SEED-USER-004", moveId), moveRequestFor(stored, "retail-facing", "sensitive"));
    if (moved.status !== "success") throw new Error(`The move failed: ${moved.error.category}.`);
    const copy = moved.value.pointer.ref.itemId;
    expect(eventsOf(moveId)).toEqual([
      [`DOC-${moveId}-01`, `FileAccessed ${item}`], // the user reads the from item
      [`DOC-${moveId}-02`, `FileModified ${item}`], // copy into the target's _srih-move
      [`DOC-${moveId}-03`, `FileAccessed ${item}`], // the delete guard reads the from item again
      [`DOC-${moveId}-04`, `FileModified ${item}`], // the user's DELETE of the old item
      [`DOC-${moveId}-05`, `FileModified ${copy}`], // promote the copy out of _srih-move
    ]);
  });
});

// T099 (FR-034, FS-ACC-08, US7-s13; G4 decision 2): the same event lists end to end, with the label calls sent through
// CON-12 to the SYS-010 mock of the same run. The documents mock tells that run about each item it makes, so the
// SYS-010 `applyLabels` events of the list are made too: store 02, within-library 03 and cross-scope 03.
describe("T099 the event list of each connector sequence, with the SYS-010 label events", () => {
  let harness: ConnectorHarness;
  afterAll(async () => harness?.close());

  it("store, a move within a library and a move across scopes each record their applyLabels FileModified event", async () => {
    const auditRun = await startRun(targetFacts["audit-labels"], control.baseUrl);
    const con12 = new AuditLabelsConnector({ ...simulatedOptions(auditRun, { clock: { now: () => new Date() } }), labels: loadSimulationSettings() });
    // CON-12 as the label port, with the SYS-010 run's mock token for the user (one run-bound token per mock).
    const labels: DocumentLabelsPort = {
      applyLabels: (document, change, _caller, context) => con12.applyLabels(document, change, { userToken: auditRun.bearer }, context),
      readLabels: (document, _caller, context) => con12.readLabels(document, { userToken: auditRun.bearer }, context),
    };
    harness = await startConnectorHarness({ manager, runSettings: { auditRunId: auditRun.runId }, connector: { labels } });
    const eventsOf = (requestId: string): Array<[string, string]> => addedAuditEventsOf(manager, auditRun.runId)
      .filter((event) => String(event.record.id).startsWith(`DOC-${requestId}-`))
      .map((event) => [String(event.record.id), `${String(event.record.operation)} ${String(event.record.objectId)}`]);
    const labelOf = (requestId: string, nn: string): unknown => addedAuditEventsOf(manager, auditRun.runId)
      .find((event) => event.record.id === `DOC-${requestId}-${nn}`)?.record.auditData;

    // UUID request ids, as the hub sends them: SYS-010 keeps only a UUID `client-request-id` (F-008 contract), and the
    // documents mock and SYS-010 must number one request id's events together.
    const storeId = randomUUID();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive", storeId);
    const item = stored.ref.itemId;
    expect(eventsOf(storeId)).toEqual([
      [`DOC-${storeId}-01`, `FileModified ${item}`], // the upload
      [`DOC-${storeId}-02`, `FileModified ${item}`], // SYS-010 applyLabels on the new item
    ]);
    expect(labelOf(storeId, "02")).toMatchObject({ SensitivityLabelId: LABEL_OF.sensitive });

    // Up a level, so the label is raised: SYS-010 asks a justification only to lower a label (implementation notes).
    const withinId = randomUUID();
    const other = await storeForMove(harness, "SEED-USER-004", "network", "general");
    const within = await harness.connector.moveDocument(harness.as("SEED-USER-004", withinId), moveRequestFor(other, "network", "sensitive"));
    expect(within.status === "success" && within.value.outcome).toBe("moved");
    expect(eventsOf(withinId)).toEqual([
      [`DOC-${withinId}-01`, `FileAccessed ${other.ref.itemId}`], // the user reads the from item
      [`DOC-${withinId}-02`, `FileModified ${other.ref.itemId}`], // moveItem to the new level's folder (same id)
      [`DOC-${withinId}-03`, `FileModified ${other.ref.itemId}`], // SYS-010 applyLabels for the new level
    ]);
    expect(labelOf(withinId, "03")).toMatchObject({ SensitivityLabelId: LABEL_OF.sensitive });

    const moveId = randomUUID();
    const moved = await harness.connector.moveDocument(harness.as("SEED-USER-004", moveId), moveRequestFor(stored, "retail-facing", "sensitive"));
    if (moved.status !== "success") throw new Error(`The move failed: ${moved.error.category}.`);
    const copy = moved.value.pointer.ref.itemId;
    expect(eventsOf(moveId)).toEqual([
      [`DOC-${moveId}-01`, `FileAccessed ${item}`], // the user reads the from item
      [`DOC-${moveId}-02`, `FileModified ${item}`], // copy into the target's _srih-move
      [`DOC-${moveId}-03`, `FileModified ${copy}`], // SYS-010 applyLabels on the staged copy
      [`DOC-${moveId}-04`, `FileAccessed ${item}`], // the delete guard reads the from item again
      [`DOC-${moveId}-05`, `FileModified ${item}`], // the user's DELETE of the old item
      [`DOC-${moveId}-06`, `FileModified ${copy}`], // promote the copy out of _srih-move
    ]);
  });
});
