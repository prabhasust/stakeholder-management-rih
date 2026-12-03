// T-MCK-09: the documents mock records one audit event per read, download, store and move step in the SYS-010 mock's
// per-run store, as SharePoint feeds the Microsoft 365 audit log; the SYS-010 label route records a label change the same
// way. A refused call records nothing; runs are apart; reset empties the run's added events (FR-034, FR-024, FS-ACC-08,
// Story 7 s13; mock-specification.md "Audit events", DEC-F007-18).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DocumentsRun } from "../../mocks/document-store/server";
import { BackendRouter } from "../../mocks/shared/backend-router";
import { MockRunManager, type MockRun } from "../../mocks/shared/run-manager";
import { mountAuditLabelsMock, AUDIT_LABELS_CONTRACT_PATH } from "../../mocks/sys-010-audit-labels";
import { addedAuditEventsOf } from "../../mocks/sys-010-audit-labels/audit-recorder";
import { startDocumentsMock, type RunningDocumentsMock } from "../helpers/documents-mock-harness";
import { startMockServer, type RunningMockServer } from "../support/start-mock-server";

/** The drive and item id of the first document the SYS-010 seed labels. */
function firstLabelledDocument(): { driveId: string; itemId: string } {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-010.json", "utf8")) as { records: Array<{ kind?: string; mockSeedForm?: { driveId?: string; itemId?: string } }> };
  const form = seed.records.find((row) => row.kind === "document-labels")?.mockSeedForm;
  if (!form?.driveId || !form.itemId) throw new Error("The SYS-010 seed holds no document label");
  return { driveId: form.driveId, itemId: form.itemId };
}

const manager = new MockRunManager();
let running: RunningDocumentsMock;
let control: RunningMockServer;
beforeAll(async () => {
  const router = new BackendRouter();
  mountAuditLabelsMock(router, manager);
  control = await startMockServer({ manager, backendRouter: router });
  running = await startDocumentsMock({ manager });
});
afterAll(async () => {
  await running.close();
  await control.stop();
});

const contract = parse(readFileSync(AUDIT_LABELS_CONTRACT_PATH, "utf8")) as { components: Record<string, unknown> };
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const fitsAuditLogRecord = ajv.compile({ $ref: "#/components/schemas/AuditLogRecord", components: contract.components });

type Item = { id: string; name: string; file?: unknown };
// The SYS-010 mock keeps a caller's request id only when it is a UUID (F-008), so the label change sends one.
const LABEL_REQUEST_ID = "5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b";

function startRuns(): { documents: DocumentsRun; audit: MockRun } {
  const audit = manager.create("MOCK-TEST-PERSONA", "sys-010");
  const documents = running.mock.createRun("SEED-USER-001", { auditRunId: audit.runId });
  return { documents, audit };
}

const asUser = (run: DocumentsRun, persona = "SEED-USER-001") => (method: string, path: string, requestId: string, options: Parameters<RunningDocumentsMock["send"]>[4] = {}) =>
  running.send(run.tokens[persona], "delegated", method, path, { ...options, requestId });

async function folderId(run: DocumentsRun, scope: string, level: string): Promise<string> {
  const reply = await running.send(run.tokens["SEED-USER-004"], "delegated", "GET", `/v1.0/drives/drive-${scope}/items/root/children`, { requestId: "setup-0000" });
  return ((reply.body as { value: Item[] }).value.find((item) => item.name === level) as Item).id;
}

async function aFileIn(run: DocumentsRun, scope: string, level: string): Promise<Item> {
  const reply = await running.send(run.tokens["SEED-USER-004"], "delegated", "GET", `/v1.0/drives/drive-${scope}/items/${await folderId(run, scope, level)}/children`, { requestId: "setup-0001" });
  return (reply.body as { value: Item[] }).value.filter((item) => item.file !== undefined)[0];
}

type Recorded = { record: Record<string, unknown>; permittedViewers: readonly string[] };
const eventsWithRequest = (events: readonly Recorded[], requestId: string): Recorded[] =>
  events.filter((event) => String(event.record.id).startsWith(`DOC-${requestId}-`));

describe("T-MCK-09 one audit event per call, in F-008's shape, with the request id in its id", () => {
  it("records a read, a download, a store, each move step and a label change", async () => {
    const { documents, audit } = startRuns();
    const user = asUser(documents);
    const file = await aFileIn(documents, "network", "general");
    const general = await folderId(documents, "network", "general");

    expect((await user("GET", `/v1.0/drives/drive-network/items/${file.id}`, "audit-read-0001")).status).toBe(200);
    const redirect = await user("GET", `/v1.0/drives/drive-network/items/${file.id}/content`, "audit-download-0001");
    expect(redirect.status).toBe(302);
    const stored = await user("PUT", `/v1.0/drives/drive-network/items/${general}:/4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f7a--audit.txt:/content?@microsoft.graph.conflictBehavior=fail`, "audit-store-0001", { bytes: Buffer.from("audit\n") });
    expect(stored.status).toBe(201);
    const storedId = (stored.body as { id: string }).id;

    // A move across scopes as SEED-USER-004 (both scopes): copy, promote out of the staging folder, then the removal.
    const executive = asUser(documents, "SEED-USER-004");
    const stagingReply = await executive("GET", `/v1.0/drives/drive-retail-facing/items/${await folderId(documents, "retail-facing", "general")}/children`, "setup-0002");
    const staging = ((stagingReply.body as { value: Item[] }).value.find((item) => item.name === "_srih-move") as Item).id;
    const copy = await executive("POST", `/v1.0/drives/drive-network/items/${storedId}/copy`, "audit-copy-0001", { body: { parentReference: { driveId: "drive-retail-facing", id: staging }, name: "4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f7a--audit.txt" } });
    expect(copy.status).toBe(202);
    const copied = (await running.send(undefined, "delegated", "GET", String(copy.headers.location))).body as { resourceId: string };
    const promoted = await executive("PATCH", `/v1.0/drives/drive-retail-facing/items/${copied.resourceId}`, "audit-promote-0001", { body: { parentReference: { id: await folderId(documents, "retail-facing", "general") } } });
    expect(promoted.status).toBe(200);
    expect((await executive("DELETE", `/v1.0/drives/drive-network/items/${storedId}`, "audit-remove-0001")).status).toBe(204);

    // A label change through the SYS-010 mock, on a document its seed holds and its run persona may see. Its drive and
    // item ids are read from the seed: one drive per scope and the sys-004 item id (FR-033, CR-F007-02).
    const labelTarget = firstLabelledDocument();
    const labelled = await fetch(`${control.baseUrl}/v1/mock-runs/${audit.runId}/m365/v1.0/drives/${labelTarget.driveId}/items/${labelTarget.itemId}/assignSensitivityLabel`, {
      method: "POST",
      headers: { authorization: `Bearer ${audit.credential.credential}`, "content-type": "application/json", "client-request-id": LABEL_REQUEST_ID, "x-mock-token-kind": "delegated" },
      body: JSON.stringify({ sensitivityLabelId: "placeholder-label-restricted", assignmentMethod: "standard" }),
    });
    expect(labelled.status).toBe(202);

    const events = addedAuditEventsOf(manager, audit.runId);
    const expected: Array<[string, string, string]> = [
      ["audit-read-0001", "FileAccessed", file.id],
      ["audit-download-0001", "FileDownloaded", file.id],
      ["audit-store-0001", "FileModified", storedId],
      ["audit-copy-0001", "FileModified", storedId],
      ["audit-promote-0001", "FileModified", copied.resourceId],
      ["audit-remove-0001", "FileModified", storedId],
      [LABEL_REQUEST_ID, "FileModified", labelTarget.itemId],
    ];
    for (const [requestId, operation, objectId] of expected) {
      const matching = eventsWithRequest(events, requestId);
      expect(matching, requestId).toHaveLength(1);
      const [{ record, permittedViewers }] = matching;
      expect(fitsAuditLogRecord(record), `${requestId}: ${JSON.stringify(fitsAuditLogRecord.errors)}`).toBe(true);
      expect(record.id).toBe(`DOC-${requestId}-01`);
      expect(record).toMatchObject({ operation, service: "SharePoint", objectId, auditLogRecordType: "SimulatedAuditRecord" });
      expect(permittedViewers).toEqual(["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"]);
    }
    expect(events.filter((event) => String(event.record.id).startsWith("DOC-setup-"))).toHaveLength(0);
  });

  it("records nothing for a refused call (403, 404)", async () => {
    const { documents, audit } = startRuns();
    const hidden = await aFileIn(documents, "network", "restricted");
    expect((await asUser(documents)("GET", `/v1.0/drives/drive-network/items/${hidden.id}`, "refused-404-0001")).status).toBe(404);
    const readOnly = running.mock.createRun("SEED-USER-001", { auditRunId: audit.runId, readOnlyPersonas: { "SEED-USER-001": ["network/general"] } });
    const file = await aFileIn(readOnly, "network", "general");
    expect((await asUser(readOnly)("DELETE", `/v1.0/drives/drive-network/items/${file.id}`, "refused-403-0001")).status).toBe(403);
    const events = addedAuditEventsOf(manager, audit.runId);
    expect(eventsWithRequest(events, "refused-404-0001")).toHaveLength(0);
    expect(eventsWithRequest(events, "refused-403-0001")).toHaveLength(0);
  });

  it("keeps runs apart, and a reset of the audit run empties its added events", async () => {
    const first = startRuns();
    const second = startRuns();
    const file = await aFileIn(first.documents, "network", "general");
    await asUser(first.documents)("GET", `/v1.0/drives/drive-network/items/${file.id}`, "apart-0001");
    expect(eventsWithRequest(addedAuditEventsOf(manager, first.audit.runId), "apart-0001")).toHaveLength(1);
    expect(eventsWithRequest(addedAuditEventsOf(manager, second.audit.runId), "apart-0001")).toHaveLength(0);

    expect(manager.reset(first.audit.runId, "MOCK-TEST-PERSONA")).toBe(true);
    expect(addedAuditEventsOf(manager, first.audit.runId)).toHaveLength(0);
  });
});
