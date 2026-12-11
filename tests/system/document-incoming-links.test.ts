// F-024 T045 (TS-17; FR-017, FR-022, SC-004, FS-ASK-02, FS-INT-05): every way into a document lands on its page.
// - Each `incomingLinks` entry of the answer key: the address gives the page to a user who may open the document, and
//   the one 404 body (byte for byte a random address's) to any other.
// - Each surface hands out that same hub address, never the file's own SharePoint address (CR-F024-06):
//   the assistant's source link (F-019), an interaction's View source (F-016), a person's linked documents (F-014) and an
//   organisation's Documents tab (F-024). The capture attachment row (F-018) is proved on a stored attachment in T047,
//   because the pack seeds no capture association (ASSUMPTION, implementation-notes).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { idColumnOf } from "../../mocks/record-store/columns";
import { linkOf } from "../../services/bff/src/assistant/answer-view";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentDoors, keyIncomingLinks, parentOfDocument, userOf, type DocumentAddress, type KeyIncomingLink } from "../support/document-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The drive and item an address `/documents/{driveId}/{itemId}` names. */
function addressParts(address: string): DocumentAddress {
  const [, , driveId, itemId] = address.split("/");
  return { driveId: decodeURIComponent(driveId), itemId: decodeURIComponent(itemId) };
}

/** The stored id of the document at an address, read from the records mock bypassing access rules. */
function documentIdAt(address: string): string {
  const { driveId, itemId } = addressParts(address);
  const row = system.records.readRows("srih_documents").find((candidate) => candidate.srih_driveid === driveId && candidate.srih_driveitemid === itemId);
  if (!row) throw new Error(`The records mock has no document at ${address}.`);
  return String(row[idColumnOf("srih_documents")]);
}

const entriesFrom = (from: string): KeyIncomingLink[] => keyIncomingLinks().filter((entry) => entry.from === from);
const withoutRequestId = (text: string) => text.replace(/"requestId":"[^"]*"/, "");

describe("TS-17 each incoming link lands on the document page (FR-017, FR-022)", () => {
  it("fr_017 every key entry gives the page to a user who may open it and the one 404 body to any other", async () => {
    const entries = keyIncomingLinks();
    expect(entries.length).toBeGreaterThan(0);
    const mismatches: string[] = [];
    let compared = 0;
    for (const entry of entries) {
      const token = await system.tokenFor(userOf(entry.persona));
      const reply = await documentDoors.get(system, token, addressParts(entry.address));
      const label = `${entry.caseId} ${entry.from} ${entry.persona}`;
      compared += 1;
      if (entry.result === "page") {
        if (reply.status !== 200) mismatches.push(`${label}: status ${reply.status}, key page`);
        else if ((reply.body as { id: string }).id !== documentIdAt(entry.address)) mismatches.push(`${label}: another document's page`);
        continue;
      }
      const random = await documentDoors.get(system, token, { driveId: `b!${randomUUID()}`, itemId: randomUUID() });
      if (reply.status !== 404) mismatches.push(`${label}: status ${reply.status}, key not_found`);
      else if (withoutRequestId(reply.text) !== withoutRequestId(random.text)) mismatches.push(`${label}: 404 body differs from a random address's`);
    }
    expect(compared).toBe(entries.length);
    expect(mismatches).toEqual([]);
  }, 300_000);

  it("fr_017 the key covers each surface, and both results", () => {
    const surfaces = new Set(keyIncomingLinks().map((entry) => entry.from));
    for (const from of ["assistant-source", "view-source", "capture-attachment", "person-documents-section", "organisation-documents-section", "direct"]) {
      expect(surfaces.has(from), from).toBe(true);
    }
    expect(keyIncomingLinks().some((entry) => entry.result === "not_found")).toBe(true);
  });
});

describe("TS-17 each surface hands out the hub address (CR-F024-06)", () => {
  it("fs_ask_02 the assistant's source link for a document is the page address", () => {
    const entries = entriesFrom("assistant-source");
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) expect(linkOf({ kind: "document", ...addressParts(entry.address) })).toBe(entry.address);
  });

  it("fr_017 View source of an interaction whose source is a document opens the page address, for exactly the key's users", async () => {
    // ASSUMPTION (T045): the pack names a document source on interactions only for earlier files, so the View source
    // surface is proved on each seeded interaction whose source is a document the key has an entry for.
    const addresses = new Set(keyIncomingLinks().map((entry) => entry.address));
    const interactions = system.records.readRows("srih_interactions")
      .filter((row) => row.srih_sourcetype === "document" && addresses.has(`/documents/${String(row.srih_sourcelink)}`));
    expect(interactions.length).toBeGreaterThan(0);
    let compared = 0;
    for (const interaction of interactions) {
      const address = `/documents/${String(interaction.srih_sourcelink)}`;
      const interactionId = String(interaction[idColumnOf("srih_interactions")]);
      for (const entry of keyIncomingLinks().filter((candidate) => candidate.address === address && candidate.result === "page")) {
        const token = await system.tokenFor(userOf(entry.persona));
        const reply = await callBackend(system, token, "GET", `/api/v1/interactions/${interactionId}/source`);
        // A user who may not open the interaction cannot use its View source at all, so it hands them nothing.
        if (reply.status === 404) continue;
        expect(reply.status, `${entry.persona} ${interactionId}`).toBe(200);
        const view = reply.body as { outcome: string; openUrl?: string | null };
        expect(view.outcome, `${entry.persona} ${interactionId}`).toBe("opened");
        expect(view.openUrl, `${entry.persona} ${interactionId}`).toBe(address);
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(0);
  }, 120_000);

  it("fr_017 a person's linked documents carry the page address, and a document the user may not open is not listed", async () => {
    const entries = entriesFrom("person-documents-section");
    expect(entries.length).toBeGreaterThan(0);
    let compared = 0;
    for (const entry of entries) {
      const documentId = documentIdAt(entry.address);
      const people = [...new Set(system.records.readRows("srih_links")
        .filter((row) => row._srih_artefact_value === documentId).map((row) => String(row._srih_person_value)))];
      expect(people.length, entry.caseId).toBeGreaterThan(0);
      const token = await system.tokenFor(userOf(entry.persona));
      for (const personId of people) {
        const reply = await callBackend(system, token, "GET", `/api/v1/register/people/${personId}`);
        if (reply.status === 404) continue;
        expect(reply.status).toBe(200);
        const documents = (reply.body as { linked: { documents: Array<{ id: string; driveId?: string; driveItemId?: string }> } }).linked.documents;
        const row = documents.find((candidate) => candidate.id === documentId);
        if (entry.result === "not_found") { expect(row, `${entry.persona} sees a document they may not open`).toBeUndefined(); continue; }
        expect(row, `${entry.persona} ${personId}`).toBeDefined();
        expect(`/documents/${row?.driveId}/${row?.driveItemId}`).toBe(entry.address);
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(0);
  }, 120_000);

  it("fr_017 an organisation's Documents tab rows carry the page address, and a document the user may not open is not listed", async () => {
    const entries = entriesFrom("organisation-documents-section");
    expect(entries.length).toBeGreaterThan(0);
    let compared = 0;
    for (const entry of entries) {
      const documentId = documentIdAt(entry.address);
      const parent = parentOfDocument(system, documentId);
      expect(parent?.kind).toBe("organisation");
      const token = await system.tokenFor(userOf(entry.persona));
      const reply = await documentDoors.tab(system, token, "organisation", parent?.recordId ?? "");
      if (reply.status === 404) { expect(entry.result).toBe("not_found"); continue; }
      const rows = (reply.body as { rows: Array<{ id: string; driveId: string; itemId: string }> }).rows;
      const row = rows.find((candidate) => candidate.id === documentId);
      if (entry.result === "not_found") { expect(row).toBeUndefined(); continue; }
      expect(`/documents/${row?.driveId}/${row?.itemId}`).toBe(entry.address);
      compared += 1;
    }
    expect(compared).toBeGreaterThan(0);
  }, 120_000);
});
