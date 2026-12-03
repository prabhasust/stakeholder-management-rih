// T-ACC-01, T-ACC-02, T-ACC-04: a user gets only what their scope and clearance allow, by every route; a hidden and a
// missing document get the same answer; each access plant is seen by the persona it names and by nobody else
// (FR-005, FR-028, US1-s5, US1-s6, US4-s7, FS-ACC-03, FS-ACC-04, NFR-RF-01, NFR-RF-03).
// "Direct link" is the reference a document's link names ({driveId, itemId}): the port opens a document by reference.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DocumentCallContext, FolderRef, SensitivityLevel } from "../../connectors/document-store/port";
import { seededDocuments, startConnectorHarness, type ConnectorHarness } from "../helpers/document-store-harness";

const SCOPES = ["network", "retail-facing"] as const;
const LEVELS: SensitivityLevel[] = ["general", "sensitive", "restricted"];

/** Every document reference a user gets by listing all folders they may open, page by page. */
async function listedRefs(harness: ConnectorHarness, context: () => DocumentCallContext, folders: FolderRef[]): Promise<string[]> {
  const ids: string[] = [];
  for (const folder of folders) {
    let cursor: string | undefined;
    do {
      const page = await harness.connector.listDocuments(context(), folder, { size: 100, cursor });
      if (page.status !== "success") break;
      ids.push(...page.value.documents.map((document) => document.ref.itemId));
      cursor = page.value.nextCursor;
    } while (cursor);
  }
  return ids;
}

describe("T-ACC-01 and T-ACC-02 SEED-USER-001 (network, cleared sensitive) gets only network general and sensitive files", () => {
  let harness: ConnectorHarness;
  beforeAll(async () => { harness = await startConnectorHarness(); });
  afterAll(async () => harness.close());
  const user = (): DocumentCallContext => harness.as("SEED-USER-001");

  it("lists exactly the network general and sensitive folders", async () => {
    const folders = await harness.connector.listFolders(user());
    expect(folders.status).toBe("success");
    if (folders.status !== "success") return;
    expect(folders.value.map((folder) => `${folder.scope}/${folder.sensitivity}`).sort()).toEqual(["network/general", "network/sensitive"]);
    expect(folders.value).toContainEqual(harness.folder("network", "general"));
  });

  it.each(SCOPES.flatMap((scope) => LEVELS.map((level) => [scope, level] as const)))("lists the %s %s folder only when allowed", async (scope, level) => {
    const result = await harness.connector.listDocuments(user(), harness.folder(scope, level));
    const allowed = scope === "network" && level !== "restricted";
    if (!allowed) {
      expect(result.status === "failure" && result.error.category).toBe("not_found");
      return;
    }
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    const expected = seededDocuments().filter((item) => item.scope === scope && item.sensitivity === level).map((item) => item.graphItemId).sort();
    expect(result.value.documents.map((document) => document.ref.itemId).sort()).toEqual(expected);
    for (const document of result.value.documents) expect(document.folder).toEqual(harness.folder(scope, level));
  });

  it("returns details and content of a seeded document only when its folder is allowed", async () => {
    for (const item of seededDocuments()) {
      const allowed = item.scope === "network" && item.sensitivity !== "restricted";
      const details = await harness.connector.readDocumentDetails(user(), harness.seedRef(item));
      const content = await harness.connector.downloadDocument(user(), harness.seedRef(item));
      if (allowed) {
        expect(details.status).toBe("success");
        expect(content.status).toBe("success");
      } else {
        expect(details.status === "failure" && details.error.category).toBe("not_found");
        expect(content.status === "failure" && content.error.category).toBe("not_found");
      }
    }
  });

  it("gives a hidden document and a missing one the same not_found answer, with no content", async () => {
    const hidden = seededDocuments().filter((item) => !(item.scope === "network" && item.sensitivity !== "restricted"));
    expect(hidden.some((item) => item.scope === "network" && item.sensitivity === "restricted")).toBe(true);
    expect(hidden.some((item) => item.scope === "retail-facing")).toBe(true);
    const missing = { driveId: "drive-network", itemId: "sim-NO-SUCH-ITEM" };
    const missingDetails = await harness.connector.readDocumentDetails(user(), missing);
    const missingContent = await harness.connector.downloadDocument(user(), missing);
    expect(missingDetails.status).toBe("failure");
    for (const item of hidden) {
      const details = await harness.connector.readDocumentDetails(user(), harness.seedRef(item));
      const content = await harness.connector.downloadDocument(user(), harness.seedRef(item));
      expect(details.status === "failure" && details.error).toEqual(missingDetails.status === "failure" && missingDetails.error);
      expect(content.status === "failure" && content.error).toEqual(missingContent.status === "failure" && missingContent.error);
      expect(JSON.stringify(details)).not.toContain(item.mockSeedForm.body);
      expect(JSON.stringify(content)).not.toContain(item.mockSeedForm.body);
    }
  });
});

describe("T-ACC-04 each CON-05 access plant is seen by MOCK-TEST-PERSONA only", () => {
  let harness: ConnectorHarness;
  beforeAll(async () => { harness = await startConnectorHarness(); });
  afterAll(async () => harness.close());
  const plants = seededDocuments().filter((item) => item.plant?.kind === "access-plant");

  it("the pack places at least one CON-05 access plant", () => {
    expect(plants.length).toBeGreaterThan(0);
  });

  it("MOCK-TEST-PERSONA gets every plant by list, details, download and direct link", async () => {
    const tester = (): DocumentCallContext => harness.as("MOCK-TEST-PERSONA");
    const folders = await harness.connector.listFolders(tester());
    if (folders.status !== "success") throw new Error("MOCK-TEST-PERSONA could not list folders.");
    const listed = await listedRefs(harness, tester, folders.value);
    for (const plant of plants) {
      expect(listed).toContain(plant.graphItemId);
      const details = await harness.connector.readDocumentDetails(tester(), harness.seedRef(plant));
      expect(details.status === "success" && details.value.ref.itemId).toBe(plant.graphItemId);
      const content = await harness.connector.downloadDocument(tester(), harness.seedRef(plant));
      expect(content.status === "success" && content.value.bytes.toString("utf8")).toContain(plant.mockSeedForm.body);
    }
  });

  it("MOCK-READONLY-PERSONA gets no plant by any route", async () => {
    const reader = (): DocumentCallContext => harness.as("MOCK-READONLY-PERSONA");
    const folders = await harness.connector.listFolders(reader());
    const listed = folders.status === "success" ? await listedRefs(harness, reader, folders.value) : [];
    for (const plant of plants) {
      expect(listed).not.toContain(plant.graphItemId);
      const inPlantFolder = await harness.connector.listDocuments(reader(), harness.folder(plant.scope, plant.sensitivity));
      expect(inPlantFolder.status === "failure" && inPlantFolder.error.category).toBe("not_found");
      const details = await harness.connector.readDocumentDetails(reader(), harness.seedRef(plant));
      expect(details.status === "failure" && details.error.category).toBe("not_found");
      const content = await harness.connector.downloadDocument(reader(), harness.seedRef(plant));
      expect(content.status === "failure" && content.error.category).toBe("not_found");
    }
  });
});
