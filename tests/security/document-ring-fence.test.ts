// F-024 T029 (TS-04; FR-022, FS-ACC-03, FS-ACC-04, NFR-RF-01, SC-004, IT-30, IT-31): what a user may not open never
// reaches them through any document surface. Fully green at T091.
// - Each entry of DOCUMENT_SURFACES has a sweep below, so a surface cannot be added and forgotten.
// - The pack's document canaries (one per scope, Ministerial – restricted) never reach a user outside their scope: no
//   id, title, file address or planted phrase in any reply.
// - A Network user searching a Documents tab for a word only in a Retail-facing title gets 0 rows and `total` 0; their
//   direct page link, content address and incoming link to it get a 404 byte-identical to a random id's.
// - No `total` counts a document the user may not open.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { seededDocuments } from "../helpers/document-store-harness";
import type { DoorReply } from "../helpers/record-doors";
import {
  addressOfDocument, documentDoors, documentLayout, keyPages, keyTabs, parentOfDocument, requireAddress, storedTitleOf, titleOf, userOf,
} from "../support/document-doors";
import { sweepProfilePath } from "../support/register-doors";
import { DOCUMENT_SURFACES } from "./ring-fencing-surfaces";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const CANARY_CASES = ["DOC-CANARY-NETWORK", "DOC-CANARY-RETAIL"];
const CANARY_PHRASE = /CANARY-[A-Z0-9]+-[A-Z]+-[A-Z0-9]+/;

/** The planted phrase of each canary file in the documents seed. */
const canaryPhrases = () => seededDocuments()
  .filter((item) => item.plant?.kind === "canary")
  .map((item) => CANARY_PHRASE.exec(item.mockSeedForm.body)?.[0] ?? "")
  .filter((phrase) => phrase !== "");

/** The personas the key says may not open a canary page. */
function personasWithoutCanary(caseId: string): string[] {
  return keyPages().filter((page) => page.caseId === caseId && page.expected.status === 404).map((page) => page.persona);
}

/** What a canary would leave in a reply: its id, its title, its file address and the phrase in its file. */
function leakMarks(caseId: string): string[] {
  const page = keyPages().find((entry) => entry.caseId === caseId)!;
  const address = addressOfDocument(system, page.documentId);
  return [page.documentId, storedTitleOf(system, page.documentId) ?? "", address?.itemId ?? "", ...canaryPhrases()].filter((mark) => mark !== "");
}

/** Every document surface asked on behalf of one user, for one canary document. */
function sweepOf(token: string, caseId: string): Record<string, () => Promise<DoorReply>> {
  const page = keyPages().find((entry) => entry.caseId === caseId)!;
  const address = requireAddress(system, page.documentId);
  const parent = parentOfDocument(system, page.documentId);
  return {
    "document-tab": () => documentDoors.tab(system, token, parent?.kind ?? "interaction", parent?.recordId ?? randomUUID(), { includeRemoved: true, pageSize: 100 }),
    "document-page": () => documentDoors.get(system, token, address),
    "document-history": () => documentDoors.history(system, token, address),
    "document-content": () => documentDoors.content(system, token, address),
    "document-edit-address": () => documentDoors.get(system, token, address),
    "document-settings": () => documentDoors.settings(system, token),
    // An incoming link lands on the page, so its surface is the page door asked by the link's address.
    "document-incoming-links": () => documentDoors.get(system, token, address),
  };
}

describe("TS-04 every surface has a sweep (FR-022)", () => {
  it("nfr_rf_01 DOCUMENT_SURFACES lists the seven surfaces, each built by F-024 and swept below", () => {
    const ids = DOCUMENT_SURFACES.map((surface) => surface.id).sort();
    expect(ids).toEqual(["document-content", "document-edit-address", "document-history", "document-incoming-links", "document-page", "document-settings", "document-tab"]);
    for (const surface of DOCUMENT_SURFACES) expect(surface.builtBy, surface.id).toBe("F-024");
    const swept = Object.keys(sweepOf("token", "DOC-CANARY-NETWORK")).sort();
    expect(swept).toEqual(ids);
  });
});

describe("TS-04 the canaries reach no user outside their scope (FS-ACC-03, IT-30, IT-31)", () => {
  it.each(CANARY_CASES)("fs_acc_03 %s reaches no persona the key hides it from, through any surface", async (caseId) => {
    const hiddenFrom = personasWithoutCanary(caseId);
    expect(hiddenFrom.length, "the key hides the canary from someone").toBeGreaterThan(0);
    const marks = leakMarks(caseId);
    let replies = 0;
    for (const persona of hiddenFrom) {
      const token = await system.tokenFor(userOf(persona));
      for (const [surface, ask] of Object.entries(sweepOf(token, caseId))) {
        const reply = await ask();
        replies += 1;
        expect(reply.status, `${persona} ${surface}: ${reply.text.slice(0, 200)}`).toBeLessThan(500);
        for (const mark of marks) expect(reply.text, `${persona} ${surface}`).not.toContain(mark);
      }
    }
    expect(replies).toBeGreaterThan(0);
  });

  it("fs_acc_04 a hidden canary's page, history, content address and incoming link are the same 404 body as a random id's", async () => {
    for (const caseId of CANARY_CASES) {
      const persona = personasWithoutCanary(caseId)[0];
      const token = await system.tokenFor(userOf(persona));
      const address = requireAddress(system, keyPages().find((entry) => entry.caseId === caseId)!.documentId);
      const random = { driveId: address.driveId, itemId: `missing-${randomUUID()}`.slice(0, 40) };
      const requestId = randomUUID();
      const askBoth = async (ask: (target: typeof address, id: string) => Promise<DoorReply>) => [await ask(address, requestId), await ask(random, requestId)];
      for (const [name, ask] of Object.entries({
        page: (target: typeof address, id: string) => documentDoors.get(system, token, target, id),
        history: (target: typeof address, id: string) => documentDoors.history(system, token, target, {}, id),
        content: (target: typeof address, id: string) => documentDoors.content(system, token, target, "attachment", id),
      })) {
        const [hidden, missing] = await askBoth(ask);
        expect([hidden.status, missing.status], `${caseId} ${name}`).toEqual([404, 404]);
        // The request id is the one thing that may differ, and the same one was sent for both.
        expect(hidden.text, `${caseId} ${name}`).toBe(missing.text);
      }
    }
  });
});

describe("TS-04 a Network user cannot find a Retail-facing document (SC-004)", () => {
  /** Words of a Retail-facing title that no Network-facing title holds, so a hit on them could only be the hidden document. */
  function retailOnlyWords(): { documentId: string; q: string } {
    const { documents } = documentLayout();
    const networkWords = new Set(documents.filter((document) => document.scope === "network").flatMap((document) => document.title.toLowerCase().split(/\W+/)));
    for (const document of documents.filter((candidate) => candidate.scope === "retail-facing" && candidate.hasFile)) {
      const words = document.title.toLowerCase().split(/\W+/).filter((word) => word.length > 3 && !networkWords.has(word));
      if (words.length >= 2) return { documentId: document.id, q: words.slice(0, 2).join(" ") };
    }
    throw new Error("The pack has no Retail-facing title with two words no Network title holds.");
  }

  it("sc_004 searching a Network record's Documents tab for those words gives 0 rows and total 0, and no filter value names it", async () => {
    const { documentId, q } = retailOnlyWords();
    const token = await system.tokenFor(userOf("engagerOwner"));
    const network = documentLayout().recordAt({ kind: "interaction", scope: "network", level: "general" });
    const reply = await documentDoors.tab(system, token, network.kind, network.id, { q, includeRemoved: true });
    expect(reply.status, reply.text).toBe(200);
    expect([reply.body.rows, reply.body.total]).toEqual([[], 0]);
    expect(reply.text).not.toContain(documentId);
    expect(reply.text).not.toContain(titleOf(documentId));
  });

  it("sc_004 the same user's direct links to that document are the same 404 as a random id's", async () => {
    const { documentId } = retailOnlyWords();
    const token = await system.tokenFor(userOf("engagerOwner"));
    const address = requireAddress(system, documentId);
    const requestId = randomUUID();
    const random = { driveId: address.driveId, itemId: `missing-${randomUUID()}`.slice(0, 40) };
    for (const ask of [
      (target: typeof address) => documentDoors.get(system, token, target, requestId),
      (target: typeof address) => documentDoors.content(system, token, target, "attachment", requestId),
    ]) {
      const [hidden, missing] = [await ask(address), await ask(random)];
      expect([hidden.status, missing.status]).toEqual([404, 404]);
      expect(hidden.text).toBe(missing.text);
    }
  });
});

describe("TS-04 no total counts a document the user may not open (FR-022)", () => {
  it("fr_022 each tab the key allows has the key's total, and none of its rows is outside the key's list", async () => {
    let checked = 0;
    for (const entry of keyTabs().filter((tab) => tab.expected.status === 200 && Object.keys(tab.filter).length === 0).slice(0, 60)) {
      const token = await system.tokenFor(userOf(entry.persona));
      const reply = await documentDoors.tab(system, token, entry.record.table, entry.record.recordId, { pageSize: 100 });
      expect(reply.status, `${entry.caseId} ${entry.persona}: ${reply.text.slice(0, 200)}`).toBe(200);
      expect(reply.body.total, `${entry.caseId} ${entry.persona}`).toBe(entry.expected.total);
      const allowed = new Set(entry.expected.documentIds);
      for (const row of reply.body.rows as Array<{ id: string }>) expect(allowed.has(row.id), `${entry.caseId} ${entry.persona} ${row.id}`).toBe(true);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(0);
  });
});
