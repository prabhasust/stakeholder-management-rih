// Storing a kept attachment (TS-31; FR-021, FR-023, FS-CAP-09; IT-05, SC-008): the file goes into the folder for the interaction's
// team and level with that level's label, and only F-007's connector talks to the document store.
import { readdirSync, readFileSync } from "node:fs";import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadSimulationLabelSettings } from "../../mocks/sys-010-audit-labels";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { confirmKeepingLetter, documentRowsNamed, letterName, waitingRowsOf } from "../support/capture-attachments";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
// A confirm needs a person of our organisation, so the internal people are put back after each reset.
beforeEach(async () => {
  system.records.reset();
  await system.runInternalPeopleSync();
});

const labelFor = (level: "general" | "sensitive") =>
  loadSimulationLabelSettings().sensitivityLabels.find((label) => label.level === level)!.id;
const folderOf = (scope: string, level: string) => `/${scope === "network" ? "Network" : "Retail-facing"}/${level}/`;

const newestDocumentRow = () => documentRowsNamed(system, letterName()).at(-1)!;

describe("TS-31 a kept file is stored and labelled", () => {
  it("fr_021 a general confirm stores the file in the folder of its team and level, with that label", async () => {
    const { reply, interactionId, scope, userId } = await confirmKeepingLetter(system);

    expect(reply.body.attachments).toEqual([{ name: letterName(), state: "stored" }]);
    const row = newestDocumentRow();
    expect(row).toMatchObject({
      documentType: "Correspondence", scope, sensitivity: "general", responsiblePerson: userId,
      sensitivityLabel: labelFor("general"),
    });
    expect(String(row.url)).toContain(folderOf(scope, "general"));
    await expect(system.labels.labelsOf(String(row.driveId), String(row.driveItemId))).resolves.toEqual([labelFor("general")]);
    expect(waitingRowsOf(system, interactionId).map((waiting) => [waiting.attachmentState, waiting.state]))
      .toEqual([["stored", "archived"]]);
  });

  it("fr_021 the document row has the waiting row's id and is linked to the interaction", async () => {
    const { interactionId } = await confirmKeepingLetter(system);
    const [waiting] = waitingRowsOf(system, interactionId);
    expect(newestDocumentRow().id).toBe(waiting.hubDocumentId);
  });

  it("fr_021 a level the user chose decides the folder and the label", async () => {
    const { scope } = await confirmKeepingLetter(system, { sensitivity: "sensitive" });
    const row = newestDocumentRow();
    expect(String(row.url)).toContain(folderOf(scope, "sensitive"));
    await expect(system.labels.labelsOf(String(row.driveId), String(row.driveItemId))).resolves.toEqual([labelFor("sensitive")]);
  });

  it("fr_023 the file is uploaded once and labelled once", async () => {
    const uploadsBefore = system.documents.requestLog().filter((entry) => entry.operation === "uploadSmallFile").length;
    const labelledBefore = system.labels.assignments();
    await confirmKeepingLetter(system);
    expect(system.documents.requestLog().filter((entry) => entry.operation === "uploadSmallFile")).toHaveLength(uploadsBefore + 1);
    expect(system.labels.assignments().filter((requestId) => !labelledBefore.includes(requestId))).toHaveLength(1);
  });

  it("fr_023 capture itself never calls the labels connector or the documents backend", () => {
    const folder = "services/bff/src/capture";
    // F-020 added the folder `ai/`: every file below `capture/` counts, not only the ones beside it (test fix, no assertion changed).
    const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
    const code = files.map((entry) => readFileSync(join(entry.parentPath, entry.name), "utf8")).join("\n");
    expect(code).not.toMatch(/connectors\/audit-labels|applyLabels|createDocumentStoreConnector/);
  });

  it("fr_021 the interaction page lists the labelled document with the same level (green at T058)", async () => {
    const { user, interactionId } = await confirmKeepingLetter(system);
    const reply = await callBackend(system, user.token, "GET", `/api/v1/interactions/${interactionId}/documents`, {});
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.documents).toEqual([expect.objectContaining({ title: letterName(), sensitivity: "general" })]);
  });
});
