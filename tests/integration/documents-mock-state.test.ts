// T-MCK-03, T-MCK-05, T-MCK-06, T-MCK-08: reset, the status view, getDelta and the description of the documents mock
// (FR-020, FR-021, FR-024, Story 4 s9, s10, s19, s20, SIM-MCK-06, SIM-MCK-07, SIM-MCK-15, SIM-MCK-17, SIM-M365-03, SIM-M365-05).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DocumentsRun } from "../../mocks/document-store/server";
import { readGraphContract } from "../helpers/documents-schemas";
import { startDocumentsMock, type RunningDocumentsMock } from "../helpers/documents-mock-harness";

let running: RunningDocumentsMock;
beforeAll(async () => { running = await startDocumentsMock(); });
afterAll(async () => { await running.close(); });

type Item = { id: string; name: string; file?: unknown; parentReference: { id?: string } };
const as = (run: DocumentsRun, persona: string) => (method: string, path: string, options?: Parameters<RunningDocumentsMock["send"]>[4]) =>
  running.send(run.tokens[persona], "delegated", method, path, options);

async function folderId(run: DocumentsRun, scope: string, level: string): Promise<string> {
  const reply = await as(run, "SEED-USER-004")("GET", `/v1.0/drives/drive-${scope}/items/root/children`);
  return ((reply.body as { value: Item[] }).value.find((item) => item.name === level) as Item).id;
}

async function fileNames(run: DocumentsRun, scope: string, level: string): Promise<string[]> {
  const reply = await as(run, "SEED-USER-004")("GET", `/v1.0/drives/drive-${scope}/items/${await folderId(run, scope, level)}/children`);
  return (reply.body as { value: Item[] }).value.filter((item) => item.file !== undefined).map((item) => item.name).sort();
}

describe("T-MCK-03 reset returns the run to its seed state", () => {
  it("drops a stored file and undoes a move", async () => {
    const run = running.mock.createRun("SEED-USER-004");
    const before = await fileNames(run, "network", "general");
    const general = await folderId(run, "network", "general");
    const name = "3f2a1b0c-9d8e-4f7a-8b6c-5d4e3f2a1b0c--reset-test.txt";
    const stored = await as(run, "SEED-USER-004")("PUT", `/v1.0/drives/drive-network/items/${general}:/${name}:/content?@microsoft.graph.conflictBehavior=fail`, { bytes: Buffer.from("reset\n") });
    expect(stored.status).toBe(201);
    const [firstFile] = ((await as(run, "SEED-USER-004")("GET", `/v1.0/drives/drive-network/items/${general}/children`)).body as { value: Item[] }).value.filter((item) => item.file && item.name !== name);
    await as(run, "SEED-USER-004")("PATCH", `/v1.0/drives/drive-network/items/${firstFile.id}`, { body: { parentReference: { id: await folderId(run, "network", "sensitive") } } });
    expect(await fileNames(run, "network", "general")).not.toEqual(before);

    expect(running.mock.resetRun(run.runId)).toBe(true);
    expect(await fileNames(run, "network", "general")).toEqual(before);
  });
});

describe("T-MCK-06 the status view lists what the mock received, never content, never a hidden file", () => {
  it("lists operation, persona, outcome and request id, with no bytes and no name the viewer may not see", async () => {
    const run = running.mock.createRun("SEED-USER-001");
    const executive = as(run, "SEED-USER-004");
    const restrictedFiles = ((await executive("GET", `/v1.0/drives/drive-network/items/${await folderId(run, "network", "restricted")}/children`)).body as { value: Item[] }).value.filter((item) => item.file);
    const general = await folderId(run, "network", "general");
    const secretText = "status-view-must-not-show-this-text";
    await as(run, "SEED-USER-001")("PUT", `/v1.0/drives/drive-network/items/${general}:/9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d--status.txt:/content?@microsoft.graph.conflictBehavior=fail`, { bytes: Buffer.from(secretText), requestId: "status-request-0001" });
    await executive("GET", `/v1.0/drives/drive-network/items/${restrictedFiles[0].id}`, { requestId: "status-request-0002" });

    const view = running.mock.statusView(run.runId, "SEED-USER-001");
    const text = JSON.stringify(view);
    expect(view.requests.some((entry) => entry.requestId === "status-request-0001" && entry.operation === "uploadSmallFile" && entry.persona === "SEED-USER-001" && entry.outcome === "201")).toBe(true);
    expect(text).not.toContain(secretText);
    for (const hidden of restrictedFiles) {
      expect(text).not.toContain(hidden.name);
      expect(text).not.toContain(hidden.id);
    }
  });
});

describe("T-MCK-05 getDelta returns changed items the caller may see only", () => {
  it("gives SEED-USER-001 no item of a folder it may not open, and a later call gives only what changed", async () => {
    const run = running.mock.createRun("SEED-USER-001");
    const first = await as(run, "SEED-USER-001")("GET", "/v1.0/drives/drive-network/root/delta");
    expect(first.status).toBe(200);
    const body = first.body as { value: Item[]; "@odata.deltaLink": string };
    const restricted = await folderId(run, "network", "restricted");
    expect(body.value.some((item) => item.parentReference.id === restricted || item.id === restricted)).toBe(false);
    expect(body.value.some((item) => item.file !== undefined)).toBe(true);

    const general = await folderId(run, "network", "general");
    const name = "1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f--delta.txt";
    await as(run, "SEED-USER-004")("PUT", `/v1.0/drives/drive-network/items/${general}:/${name}:/content?@microsoft.graph.conflictBehavior=fail`, { bytes: Buffer.from("seen") });
    await as(run, "SEED-USER-004")("PUT", `/v1.0/drives/drive-network/items/${restricted}:/2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f--hidden.txt:/content?@microsoft.graph.conflictBehavior=fail`, { bytes: Buffer.from("hidden") });

    const later = await as(run, "SEED-USER-001")("GET", body["@odata.deltaLink"]);
    expect((later.body as { value: Item[] }).value.map((item) => item.name)).toEqual([name]);
  });
});

describe("T-MCK-08 the description says what the mock copies, applies and leaves out", () => {
  it("states its version, the Graph version and contract version, DS-01 to DS-10, and that change notifications are not copied", () => {
    const description = running.mock.describe();
    expect(description.mockVersion).toBe("1.0.0");
    expect(description.copies).toMatch(/Microsoft Graph v1\.0/);
    expect(description.contractVersion).toBe((readGraphContract() as { info: { version: string } }).info.version);
    expect(description.rules.map((rule) => rule.ruleId)).toEqual(["DS-01", "DS-02", "DS-03", "DS-04", "DS-05", "DS-06", "DS-07", "DS-08", "DS-09", "DS-10"]);
    expect(description.rules.filter((rule) => !rule.appliedByMock).map((rule) => rule.ruleId)).toEqual(["DS-03", "DS-04", "DS-05", "DS-07"]);
    expect(description.changeNotifications).toMatch(/not copied/);
    expect(description.changeNotifications).toMatch(/no subscription/);
    for (const part of ["version history", "check-in", "upload sessions", "sharing links", "holds (f-008 d-q5)", "recycle bin"]) {
      expect(description.leftOut.join(" ").toLowerCase(), part).toContain(part);
    }
    // F-024 CR-F024-03 D: retention labels are applied through the labels mock, so they are no longer on the list.
    expect(description.leftOut.join(" ").toLowerCase()).not.toContain("retention labels");
    expect(description.simulated).toBe(true);
  });
});
