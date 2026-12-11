// F-024 T060 (TS-09; FR-005, FR-024, SC-002, IT-122, SIM-MCK-05, NFR-AVL-11 in part, NFR-AVL-12, NFR-INT-03): an upload
// while a mock is faulted. There is no queue (Q6): when a step fails nothing is saved or kept for later, and the user
// tries again.
// - Documents mock down, slow, throttled or bad data: 503 with M-23's words; no file, no record, no history row, no new
//   security event and no backend file holding the content. Sent again once the fault clears: 201, one file, one record.
// - Records mock faulted after the file is stored: 503 with M-24's words and the document listed nowhere. Sent again once
//   the fault clears: 201 with exactly one file and one record. The fault is set just around the change set, so it is
//   called below HTTP with the started system's own connectors (as F-018's fault tests do).
// - Labels mock faulted: the upload is stored without its labels (T059).
// - Duplicate mode on any mock: one file and one record.
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { RegisterStorePort } from "../../connectors/record-store/port";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { serveDocumentDoor } from "../../services/bff/src/api/document-door-registry";
import { problemOfDocumentRefusal } from "../../services/bff/src/api/document-problems";
import { createIdempotentReplies } from "../../services/bff/src/api/idempotent-replies";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentDoors, storedState, uploadBodyOf, uploadCase, userOf } from "../support/document-doors";

vi.setConfig({ testTimeout: 180_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => {
  system.setMockFault(system.documents.runId, "none");
  system.setMockFault(system.labels.runId, "none");
  system.records.setFault("none");
  system.records.reset();
});

const FAILING_MODES: readonly FaultMode[] = ["down", "slow", "throttled", "bad_data"];
const lead = () => userOf("lead");

/** Files the documents mock stored for these requests (an upload it answered with success). */
const filesStoredFor = (...requestIds: string[]) => system.documents.requestLog()
  .filter((log) => requestIds.includes(log.requestId) && log.operation === "uploadSmallFile" && /^2\d\d$/.test(log.outcome)).length;

/** Document rows for one upload's title. */
const recordsTitled = (title: string) => system.records.readRows("srih_documents").filter((row) => row.srih_title === title).length;

function backendFilesHold(sample: string): boolean {
  const filesUnder = (folder: string): string[] => {
    try {
      return readdirSync(folder).flatMap((name) => (statSync(join(folder, name)).isDirectory() ? filesUnder(join(folder, name)) : [join(folder, name)]));
    } catch {
      return [];
    }
  };
  return filesUnder(system.simulation.outputFolder).some((file) => statSync(file).size < 20_000_000 && readFileSync(file, "utf8").includes(sample));
}

describe("TS-09 the documents mock faulted during an upload (FR-005, NFR-AVL-11)", () => {
  it.each(FAILING_MODES)("fr_005 %s: 503 not stored, nothing saved or queued; sent again later, one file and one record", async (mode) => {
    const entry = uploadCase("UPL-DOCX-OK");
    const title = `${entry.input.title} (${mode})`;
    const body = uploadBodyOf(entry, { title });
    const token = await system.tokenFor(lead());
    const before = storedState(system);
    const eventsBefore = (await system.hubSecurityEvents()).length;
    system.setMockFault(system.documents.runId, mode);
    const failed = await documentDoors.upload(system, token, body);
    system.setMockFault(system.documents.runId, "none");

    expect(failed.status, failed.text.slice(0, 300)).toBe(503);
    expect(failed.body.detail).toBe(problemOfDocumentRefusal("store_unavailable").detail);
    expect(filesStoredFor(failed.requestId)).toBe(0);
    expect(storedState(system), "no record, link or history row").toBe(before);
    expect((await system.hubSecurityEvents()).length, "nothing queued").toBe(eventsBefore);
    expect(backendFilesHold(String(body.content).slice(0, 60)), "no backend file").toBe(false);

    const again = await documentDoors.upload(system, token, body);
    expect(again.status, again.text.slice(0, 300)).toBe(201);
    expect(filesStoredFor(failed.requestId, again.requestId)).toBe(1);
    expect(recordsTitled(title)).toBe(1);
  });
});

/** The started system's connectors with the records mock faulted only while the change set is written. */
function servicesWithRecordsFaultAtWrite(mode: FaultMode) {
  const { access } = system.backendParts();
  const store = access.registerStore as RegisterStorePort;
  const faultedStore: RegisterStorePort = Object.create(store, {
    applyChangeSet: {
      value: async (...args: Parameters<RegisterStorePort["applyChangeSet"]>) => {
        system.records.setFault(mode);
        try {
          return await store.applyChangeSet(...args);
        } finally {
          system.records.setFault("none");
        }
      },
    },
  });
  return {
    access: { ...access, registerStore: faultedStore }, cursorKey: undefined, settingsReader: createAccessSettingsReader(),
    diagnostics: createAccessDiagnostics(() => undefined), replies: { kept: createIdempotentReplies(), inFlight: new Map() },
  } as Parameters<typeof serveDocumentDoor>[0];
}

/** One upload below HTTP as the lead, with its own request id. */
async function uploadBelowHttp(services: Parameters<typeof serveDocumentDoor>[0], body: unknown) {
  const user = seededUsers().find((seeded) => seeded.hubUserId === lead())!;
  const requestId = randomUUID();
  const outcome = await serveDocumentDoor(services, {
    claims: { oid: lead(), groups: user.groupIds } as never, requestId, route: { operation: "uploadDocument" },
    query: new URLSearchParams(), body, headers: { idempotencyKey: randomUUID() },
  });
  return { outcome, requestId };
}

describe("TS-09 the records mock faulted after the file is stored (FR-005, FR-024)", () => {
  it.each(FAILING_MODES)("fr_005 %s: 503 did not finish, listed nowhere; sent again later, exactly one file and one record", async (mode) => {
    const entry = uploadCase("UPL-XLSX-OK");
    const title = `${entry.input.title} (${mode})`;
    const body = uploadBodyOf(entry, { title });
    const failed = await uploadBelowHttp(servicesWithRecordsFaultAtWrite(mode), body);
    expect(failed.outcome).toMatchObject({ kind: "problem", problem: problemOfDocumentRefusal("record_not_saved") });
    expect(recordsTitled(title)).toBe(0);
    const tab = await documentDoors.tab(system, await system.tokenFor(lead()), entry.parent.table, entry.parent.recordId, { q: title.slice(0, 40), pageSize: 100 });
    expect(tab.status).toBe(200);
    expect(tab.body.rows).toEqual([]);

    const again = await documentDoors.upload(system, await system.tokenFor(lead()), body);
    expect(again.status, again.text.slice(0, 300)).toBe(201);
    expect(filesStoredFor(failed.requestId, again.requestId)).toBe(1);
    expect(recordsTitled(title)).toBe(1);
  });
});

describe("TS-09 the labels mock faulted, and duplicate mode (FR-003, FR-005)", () => {
  it.each(FAILING_MODES)("fr_003 labels %s: stored once, and the reply says whether the labels were applied, truly", async (mode) => {
    const entry = uploadCase("UPL-PDF-OK");
    const title = `${entry.input.title} (labels ${mode})`;
    system.setMockFault(system.labels.runId, mode);
    const reply = await documentDoors.upload(system, await system.tokenFor(lead()), uploadBodyOf(entry, { title }));
    system.setMockFault(system.labels.runId, "none");
    expect(reply.status, reply.text.slice(0, 300)).toBe(201);
    expect(recordsTitled(title)).toBe(1);
    // A mock that answers in a bad form may still have applied the labels: the reply must say what the labels mock holds.
    const held = await system.labels.retentionLabelOf(reply.body.document.driveId, reply.body.document.itemId);
    if (reply.body.outcome === "stored") expect(held).toBe(entry.expected.retentionLabel);
    else expect(reply.body.outcome).toBe("stored_label_not_applied");
    if (mode !== "bad_data") expect(reply.body.outcome).toBe("stored_label_not_applied");
  });

  it.each(["documents", "records", "labels"] as const)("sim_mck_05 %s mock in duplicate mode: one file and one record", async (mock) => {
    const entry = uploadCase("UPL-TXT-OK");
    const title = `${entry.input.title} (duplicate ${mock})`;
    if (mock === "records") system.records.setFault("duplicate");
    else system.setMockFault(mock === "documents" ? system.documents.runId : system.labels.runId, "duplicate");
    const reply = await documentDoors.upload(system, await system.tokenFor(lead()), uploadBodyOf(entry, { title }));
    system.records.setFault("none");
    expect(reply.status, reply.text.slice(0, 300)).toBe(201);
    expect(recordsTitled(title)).toBe(1);
  });
});
