// F-024 T056 (TS-05; FR-001, FR-002, FR-003, SC-001, FS-DOC-01, FS-DOC-02, BI-015, BRU-011, NFR-SEC-D03): an upload through the
// started system, for each permitted upload of the answer key.
// - The reply is 201 with the key's outcome and a page view that meets the contract.
// - The documents mock stored exactly one file for the request; the labels mock holds the key's two labels.
// - One `srih_documents` row with the parent's scope and sensitivity, the uploader as responsible person, and the parent.
// - The hub keeps no copy of the content: no stored row and no backend log line or output file holds it.
// - The document is listed on the parent's Documents tab for each user the key lets open that tab, and for nobody else.
// - An issue and a position parent work through the route alone (their screens are F-022's).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  documentContractErrors, documentDoors, documentLayout, keyTabs, keyUploads, uploadBodyOf, userOf, type KeyUpload,
} from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

const logLines: string[] = [];
let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ write: (line) => { logLines.push(String(line)); }, profilePath: profileWithBackendRateLimit(5_000) });
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

// Each case is its own file, title or parent, so each is a new upload and none repeats an earlier one (FR-005).

/** The option values the records store holds for scope and sensitivity (the Web API contract's choice columns). */
const SCOPE_OPTION: Record<string, number> = { network: 100000000, "retail-facing": 100000001 };
const SENSITIVITY_OPTION: Record<string, number> = { general: 100000000, sensitive: 100000001, restricted: 100000002 };

const permittedUploads = () => keyUploads().filter((entry) => entry.configurationId === "SET-SYNTHETIC" && entry.expected.outcome !== "refused");

/** The one stored document row of an upload, read bypassing access rules. */
function storedRow(documentId: string): Record<string, unknown> | undefined {
  return system.records.readRows("srih_documents").find((row) => row.srih_documentid === documentId);
}

/** Every file under a folder, for the "no backend file holds it" check. Missing folders hold nothing. */
function filesUnder(folder: string): string[] {
  try {
    return readdirSync(folder).flatMap((name) => {
      const path = join(folder, name);
      return statSync(path).isDirectory() ? filesUnder(path) : [path];
    });
  } catch {
    return [];
  }
}

/** The personas the key lets open the parent's Documents tab (status 200), and those it does not (404). */
function tabReaders(parent: KeyUpload["parent"]): { allowed: Set<string>; refused: Set<string> } {
  const entries = keyTabs().filter((tab) => tab.record.table === parent.table && tab.record.recordId === parent.recordId);
  return {
    allowed: new Set(entries.filter((tab) => tab.expected.status === 200).map((tab) => tab.persona)),
    refused: new Set(entries.filter((tab) => tab.expected.status === 404).map((tab) => tab.persona)),
  };
}

async function listedOnTab(persona: string, parent: KeyUpload["parent"], documentId: string): Promise<boolean | "no tab"> {
  const reply = await documentDoors.tab(system, await system.tokenFor(userOf(persona)), parent.table, parent.recordId, { pageSize: 100 });
  if (reply.status === 404) return "no tab";
  expect(reply.status, reply.text.slice(0, 200)).toBe(200);
  return (reply.body.rows as Array<{ id: string }>).some((row) => row.id === documentId);
}

describe("TS-05 a permitted upload stores one file and one record (FR-001, FR-002, FR-003)", () => {
  it("sc_001 the key has permitted uploads to check", () => {
    expect(permittedUploads().length).toBeGreaterThanOrEqual(6);
  });

  it.each(permittedUploads().map((entry) => [entry.caseId, entry] as const))("fr_001 %s gives the key's outcome, file, labels and record", async (_caseId, entry) => {
    const body = uploadBodyOf(entry);
    const reply = await documentDoors.upload(system, await system.tokenFor(userOf(entry.persona)), body);
    expect(reply.status, reply.text.slice(0, 300)).toBe(201);
    expect(documentContractErrors("UploadResult", reply.body)).toEqual([]);
    expect(reply.body.outcome).toBe(entry.expected.outcome);

    // One file, for this request, in the documents mock. Uploads close together can use up the label connector's 10 calls a second;
    // the store is then sent once more under the same id (label-pacing.ts), and the mock answers 409: the file is there already.
    const uploads = system.documents.requestLog().filter((log) => log.requestId === reply.requestId && log.operation === "uploadSmallFile");
    expect(uploads.filter((log) => /^2\d\d$/.test(log.outcome))).toHaveLength(entry.expected.filesStored ?? 1);
    expect(uploads.slice(1).map((log) => log.outcome).filter((outcome) => outcome !== "409")).toEqual([]);

    const { driveId, itemId, id } = reply.body.document as { driveId: string; itemId: string; id: string };
    await expect(system.labels.labelsOf(driveId, itemId)).resolves.toContain(entry.expected.sensitivityLabel);
    await expect(system.labels.retentionLabelOf(driveId, itemId)).resolves.toBe(entry.expected.retentionLabel);

    // One record, at the parent's access level, owned by the uploader, naming its parent.
    const rows = system.records.readRows("srih_documents").filter((row) => row.srih_driveid === driveId && row.srih_driveitemid === itemId);
    expect(rows).toHaveLength(entry.expected.recordsSaved ?? 1);
    expect(storedRow(id)).toMatchObject({
      srih_scope: SCOPE_OPTION[entry.expected.folder?.scope ?? ""], srih_sensitivity: SENSITIVITY_OPTION[entry.expected.folder?.sensitivity ?? ""],
      _srih_responsibleperson_value: userOf(entry.persona), srih_parenttable: "srih_interaction", srih_parentrecord: entry.parent.recordId,
      srih_filename: body.fileName, srih_filesize: entry.input.fileSize, srih_labelstate: "applied",
    });

    // No copy of the content anywhere in the hub: not in a stored row, a log line or a backend output file.
    const sample = String(body.content).slice(0, 60);
    const everyRow = JSON.stringify(["srih_documents", "srih_documenthistories", "srih_documentlinks"].map((set) => system.records.readRows(set)));
    expect(everyRow.includes(sample)).toBe(false);
    expect(logLines.some((line) => line.includes(sample))).toBe(false);
    for (const file of filesUnder(system.simulation.outputFolder)) {
      if (statSync(file).size < 20_000_000) expect(readFileSync(file, "utf8").includes(sample), file).toBe(false);
    }

    // On the parent's Documents tab for each user who may open it, and on nobody else's.
    const readers = tabReaders(entry.parent);
    expect(readers.allowed.size).toBeGreaterThan(0);
    for (const persona of readers.allowed) expect(await listedOnTab(persona, entry.parent, id), persona).toBe(true);
    for (const persona of readers.refused) expect(await listedOnTab(persona, entry.parent, id), persona).toBe("no tab");
  });
});

describe("TS-05 an issue and a position parent work through the route alone (FR-002)", () => {
  it.each(["issue", "position"] as const)("fr_002 an upload to a %s is stored with that record as its parent", async (kind) => {
    const parent = documentLayout().recordAt({ kind, scope: "network", level: "general" });
    const upload = permittedUploads().find((entry) => entry.caseId === "UPL-TXT-OK") as KeyUpload;
    const reply = await documentDoors.upload(system, await system.tokenFor(userOf("lead")), uploadBodyOf(upload, { parentTable: kind, parentId: parent.id }));
    expect(reply.status, reply.text.slice(0, 300)).toBe(201);
    expect(reply.body.document.highlights.storedWith).toMatchObject({ table: kind, recordId: parent.id });
    expect(storedRow(reply.body.document.id)).toMatchObject({ srih_parenttable: `srih_${kind}`, srih_parentrecord: parent.id, srih_scope: SCOPE_OPTION.network, srih_sensitivity: SENSITIVITY_OPTION.general });
  });
});
