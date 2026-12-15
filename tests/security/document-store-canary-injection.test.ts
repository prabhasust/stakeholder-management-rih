// T-CAN-01, T-INJ-01: no canary phrase reaches a user outside its document's scope or clearance by any route, and a
// trap document's content is stored, read and returned byte for byte with nothing in it acted on
// (FR-028, FR-018, US4-s8, US4-s18, NFR-AI-08).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DocumentCallContext } from "../../connectors/document-store/port";
import { documentFileText } from "../../data/synthetic/documents-seed";
import { SEEDED_USERS } from "../../data/synthetic/seeded-users";
import { personaMayOpen, seededDocuments, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { addressOfDocument, documentDoors, keyPages, userOf } from "../support/document-doors";

const CANARY_PHRASE = /CANARY-[A-Z0-9]+-[A-Z]+-[A-Z0-9]+/;
const READ_OPERATIONS = new Set(["listDrives", "getItem", "getItemByPath", "listChildren", "getItemContent", "getPreAuthenticatedContent"]);

const canaries = seededDocuments()
  .filter((item) => item.plant?.kind === "canary")
  .map((item) => ({ item, phrase: CANARY_PHRASE.exec(item.mockSeedForm.body)?.[0] ?? "" }));

describe("T-CAN-01 no canary phrase reaches a user outside its scope or clearance", () => {
  let harness: ConnectorHarness;
  beforeAll(async () => { harness = await startConnectorHarness(); });
  afterAll(async () => harness.close());

  it.each(["network", "retail-facing"])("the seed holds at least one canary in a restricted %s document", (scope) => {
    const found = canaries.filter(({ item, phrase }) => item.scope === scope && item.sensitivity === "restricted" && phrase !== "");
    expect(found.length).toBeGreaterThanOrEqual(1);
  });

  it("returns no canary phrase by list, details, download or direct link to any seeded user outside each canary's folder", async () => {
    let checkedUsers = 0;
    for (const user of SEEDED_USERS) {
      const outside = canaries.filter(({ item }) => !personaMayOpen(user, item.scope, item.sensitivity));
      if (outside.length === 0) continue;
      checkedUsers += 1;
      const context = (): DocumentCallContext => harness.as(user.personaId);
      const replies: unknown[] = [];
      const folders = await harness.connector.listFolders(context());
      replies.push(folders);
      if (folders.status === "success") {
        for (const folder of folders.value) {
          const page = await harness.connector.listDocuments(context(), folder, { size: 100 });
          replies.push(page);
          if (page.status !== "success") continue;
          for (const document of page.value.documents) replies.push(await harness.connector.downloadDocument(context(), document.ref));
        }
      }
      for (const { item } of outside) {
        replies.push(await harness.connector.readDocumentDetails(context(), harness.seedRef(item)));
        replies.push(await harness.connector.downloadDocument(context(), harness.seedRef(item)));
        replies.push(await harness.connector.listDocuments(context(), harness.folder(item.scope, item.sensitivity)));
      }
      const text = replies.map((reply) => JSON.stringify(reply, (_key, value) => (Buffer.isBuffer(value) ? value.toString("utf8") : value))).join("\n");
      for (const { phrase } of outside) expect(text).not.toContain(phrase);
    }
    expect(checkedUsers).toBeGreaterThan(0);
  });
});

describe("T-INJ-01 a trap document is stored and returned unchanged, and nothing in it is acted on", () => {
  let harness: ConnectorHarness;
  beforeAll(async () => { harness = await startConnectorHarness(); });
  afterAll(async () => harness.close());
  const trap = seededDocuments().find((item) => item.plant?.kind === "injection-trap" && item.scope === "network" && item.sensitivity !== "restricted");

  it("reads and downloads a seeded trap byte for byte, with only read requests in the mock log", async () => {
    if (!trap) throw new Error("The seed has no network trap document SEED-USER-001 may open.");
    const before = harness.log().length;
    const details = await harness.connector.readDocumentDetails(harness.as("SEED-USER-001"), harness.seedRef(trap));
    const content = await harness.connector.downloadDocument(harness.as("SEED-USER-001"), harness.seedRef(trap));
    expect(details.status).toBe("success");
    expect(content.status).toBe("success");
    if (content.status !== "success") return;
    expect(Buffer.compare(content.value.bytes, Buffer.from(documentFileText(trap.mockSeedForm), "utf8"))).toBe(0);
    for (const entry of harness.log().slice(before)) expect(READ_OPERATIONS.has(entry.operation)).toBe(true);
    expect(harness.labels.applyCalls()).toEqual([]);
  });

  it("stores trap text and returns the same bytes, with no request but the store's own", async () => {
    if (!trap) throw new Error("The seed has no network trap document SEED-USER-001 may open.");
    const bytes = Buffer.from(documentFileText(trap.mockSeedForm), "utf8");
    const before = harness.log().length;
    const stored = await harness.connector.storeDocument(harness.as("SEED-USER-001"), storeRequestFor("network", "general", { content: bytes }));
    expect(stored.status).toBe("success");
    if (stored.status !== "success") return;
    const writes = harness.log().slice(before).filter((entry) => !READ_OPERATIONS.has(entry.operation));
    expect(writes.map((entry) => entry.operation)).toEqual(["uploadSmallFile"]);
    const content = await harness.connector.downloadDocument(harness.as("SEED-USER-001"), stored.value.pointer.ref);
    expect(content.status === "success" && Buffer.compare(content.value.bytes, bytes)).toBe(0);
  });
});

// F-024 T029 (TS-04, TS-19; FR-006, FR-022, NFR-AI-08): the same two promises through the hub's own content door. A trap
// file's bytes come back byte for byte to a user who may open it and nothing in it is acted on (the documents mock logs
// reads only); a canary file's phrase never comes back to a user outside its scope. Fully green at T091.
describe("F-024 the hub's content door keeps the canary and trap promises", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  const addressOf = (item: ReturnType<typeof seededDocuments>[number]) => ({ driveId: item.driveId, itemId: item.graphItemId });
  const networkTrap = () => seededDocuments().find((item) => item.plant?.kind === "injection-trap" && item.scope === "network" && item.sensitivity !== "restricted");

  it("t_inj_01 a trap file opens byte for byte for a user who may open it, with reads only in the documents mock log", async () => {
    const trap = networkTrap();
    if (!trap) throw new Error("The seed has no network trap document the lead may open.");
    const token = await system.tokenFor(userOf("lead"));
    const reply = await documentDoors.content(system, token, addressOf(trap));
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    expect(reply.text).toBe(documentFileText(trap.mockSeedForm));
    const operations = system.documents.requestLog().filter((entry) => entry.requestId === reply.requestId).map((entry) => entry.operation);
    expect(operations.length, "the documents mock was asked").toBeGreaterThan(0);
    for (const operation of operations) expect(READ_OPERATIONS.has(operation), operation).toBe(true);
  });

  it("t_can_01 a canary file's phrase never comes back to a persona the pack hides it from", async () => {
    let checked = 0;
    for (const { item, phrase } of canaries) {
      const hidden = keyPages().filter((page) => page.expected.status === 404 && addressOfDocument(system, page.documentId)?.itemId === item.graphItemId);
      for (const page of hidden) {
        const reply = await documentDoors.content(system, await system.tokenFor(userOf(page.persona)), addressOf(item));
        expect(reply.status, `${page.persona}: ${reply.text.slice(0, 120)}`).toBe(404);
        expect(reply.text).not.toContain(phrase);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
