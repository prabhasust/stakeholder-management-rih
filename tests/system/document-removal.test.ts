// F-024 T088 (TS-22; FR-019, FR-021, SC-008, BRU-010, NFR-DAT-03, NFR-DAT-05): soft delete and archive through
// `removeDocument`, through the started system. DEC-F024-05: both are the one store action (state archived with the
// kind), nothing is deleted and no door brings a document back in this build.
// - No document door deletes: the contract has no DELETE, and a removal sends no delete to the documents mock.
// - The S&E Lead soft deletes and the Data Steward archives; each other persona, and each of the two asking for the
//   other kind, gets 403 and nothing changes.
// - After either, the links, labels and history still read, the file is still in the documents mock (the page still
//   offers Open, which it does only when the store has the file), the document is out of its parent's default list and
//   in the list with includeRemoved, and any further change gives document_removed (M-18).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { parse } from "yaml";
import { problemOfDocumentRefusal } from "../../services/bff/src/api/document-problems";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  DOCUMENT_CONTRACT, documentContractErrors, documentDoors, documentLayout, laidDocument, requireAddress, userOf, type DocumentAddress,
} from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

/** Network, General, stored with an interaction, with linked people and labels applied: the lead and the steward see it. */
const CASE = "DOC-PERSON-ROLES";
const document = () => laidDocument(CASE);
const address = (): DocumentAddress => requireAddress(system, document().id);
const tokenOf = (persona: string) => system.tokenFor(userOf(persona));
/** Who may do which kind (BRU-010). */
const REMOVER_OF = { "soft-deleted": "lead", archived: "steward" } as const;
/** The documents mock operations that would take a file away. */
const FILE_REMOVALS = /delete|move/i;

interface PageView {
  version: string; state: string; actions: Record<string, boolean>;
  labels: { labelState: string; sensitivityLabel: string | null };
  linkedRecordsCount: number; linkedPeopleCount: number;
}

async function pageAs(persona: string): Promise<PageView> {
  const reply = await documentDoors.get(system, await tokenOf(persona), address());
  expect(reply.status, `${persona}: ${reply.text.slice(0, 200)}`).toBe(200);
  return reply.body;
}

async function remove(persona: string, kind: string): Promise<DoorReply> {
  const { version } = await pageAs(persona);
  return documentDoors.change(system, await tokenOf(persona), address(), "POST", "/removal", { kind }, { version });
}

/** The document ids listed on its parent's tab, as the lead sees it. */
async function parentTabIds(includeRemoved: boolean): Promise<string[]> {
  const { parent } = document();
  const reply = await documentDoors.tab(system, await tokenOf("lead"), parent.kind, parent.id, { pageSize: 100, ...(includeRemoved ? { includeRemoved: true } : {}) });
  expect(reply.status, reply.text.slice(0, 200)).toBe(200);
  return reply.body.rows.map((row: { id: string }) => row.id);
}

describe("TS-22 no door deletes (FR-019, NFR-DAT-03)", () => {
  it("fr_019 the contract has no DELETE operation", () => {
    const contract = parse(readFileSync(DOCUMENT_CONTRACT, "utf8")) as { paths: Record<string, Record<string, unknown>> };
    expect(Object.values(contract.paths).filter((operations) => "delete" in operations)).toEqual([]);
  });
});

describe("TS-22 soft delete and archive (FR-019, BRU-010, SC-008)", () => {
  for (const kind of ["soft-deleted", "archived"] as const) {
    it(`fr_019 ${REMOVER_OF[kind]} ${kind === "archived" ? "archives" : "soft deletes"}; links, labels, history and the file stay`, async () => {
      const persona = REMOVER_OF[kind];
      const before = await pageAs(persona);
      expect(before.state).toBe("active");
      expect(await parentTabIds(false)).toContain(document().id);

      const reply = await remove(persona, kind);
      expect(reply.status, reply.text.slice(0, 300)).toBe(200);
      expect(documentContractErrors("DocumentView", reply.body)).toEqual([]);
      expect(system.documents.requestLog().filter((entry) => entry.requestId === reply.requestId && FILE_REMOVALS.test(entry.operation))).toEqual([]);

      const after = await pageAs(persona);
      expect(after.state).toBe(kind);
      expect(after.linkedRecordsCount).toBe(before.linkedRecordsCount);
      expect(after.linkedPeopleCount).toBe(before.linkedPeopleCount);
      expect(after.labels).toEqual(before.labels);
      expect(after.actions.open, "the store still has the file").toBe(true);
      const history = await documentDoors.history(system, await tokenOf(persona), address());
      expect(history.status, history.text.slice(0, 200)).toBe(200);
      expect(history.body.entries[0].action).toBe(kind);
      expect(history.body.entries.map((entry: { action: string }) => entry.action)).toContain("uploaded");

      expect(await parentTabIds(false)).not.toContain(document().id);
      expect(await parentTabIds(true)).toContain(document().id);

      const changed = await documentDoors.change(system, await tokenOf(persona), address(), "PATCH", "", { title: "After removal" }, { version: after.version });
      const problem = problemOfDocumentRefusal("document_removed");
      expect(changed.status, changed.text.slice(0, 200)).toBe(400);
      expect(changed.body.detail).toBe(problem.detail);
      const again = await documentDoors.change(system, await tokenOf(persona), address(), "POST", "/removal", { kind }, { version: after.version });
      expect(again.status, again.text.slice(0, 200)).toBe(400);
      expect(again.body.detail).toBe(problem.detail);
    });
  }

  it("fr_019 the lead may not archive and the steward may not soft delete; nothing changes", async () => {
    for (const [persona, kind] of [["lead", "archived"], ["steward", "soft-deleted"]] as const) {
      const before = JSON.stringify(system.records.readRows("srih_documents"));
      const reply = await remove(persona, kind);
      expect(reply.status, `${persona} ${kind}: ${reply.text.slice(0, 200)}`).toBe(403);
      expect(JSON.stringify(system.records.readRows("srih_documents"))).toBe(before);
    }
  });

  it("fr_019 every other persona gets 403 for either kind; nothing changes", async () => {
    const others = Object.keys(documentLayout().userIds).filter((persona) => persona !== "lead" && persona !== "steward");
    expect(others.length).toBeGreaterThanOrEqual(5);
    for (const persona of others) {
      for (const kind of ["soft-deleted", "archived"]) {
        const before = JSON.stringify(system.records.readRows("srih_documents"));
        const page = await documentDoors.get(system, await tokenOf(persona), address());
        const version = page.status === 200 ? page.body.version : "1";
        const reply = await documentDoors.change(system, await tokenOf(persona), address(), "POST", "/removal", { kind }, { version });
        // A user who may not open the document gets the one 404; one who may open it gets 403.
        expect([403, 404], `${persona} ${kind}: ${reply.text.slice(0, 200)}`).toContain(reply.status);
        if (page.status === 200) expect(reply.status, `${persona} ${kind}`).toBe(403);
        expect(JSON.stringify(system.records.readRows("srih_documents"))).toBe(before);
      }
    }
  });
});
