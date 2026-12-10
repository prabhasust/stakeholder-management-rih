// F-024 T089 (TS-23; FR-021, FR-022, SC-008, FS-ACC-08, NFR-DAT-01): a document's history, through the started system.
// - Each write kind writes its history row in the same change set as the change: upload, change, link, unlink, person
//   link and unlink, hand-over, soft delete and archive. "Same change set" is one applyChangeSet call to the records
//   mock under the request's id. The label retry's row is proved by T059 (tests/system/document-labels.test.ts).
// - A change set the store fails writes neither the change nor its history row.
// - The history door answers newest first, and its total counts only the entries it gives.
// - An entry naming a record or person the user may not open is left out and not counted. No seeded document has a
//   linked record or person hidden from a user who may open the document (links need the same access level), so this
//   is proved on the backend's filter itself, `historyEntriesShown`.
// - RS-27 (history rows are never changed or deleted) is proved at the store by TS-27 in
//   tests/contract/record-store-f024.contract.test.ts; here no document door changes an existing row.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { RegisterStorePort } from "../../connectors/record-store/port";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { serveDocumentDoor } from "../../services/bff/src/api/document-door-registry";
import { createIdempotentReplies } from "../../services/bff/src/api/idempotent-replies";
import { historyEntriesShown } from "../../services/bff/src/documents/document-history";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  documentContractErrors, documentDoors, documentLayout, laidDocument, requireAddress, uploadBodyOf, uploadCase, userOf, type DocumentAddress,
} from "../support/document-doors";

vi.setConfig({ testTimeout: 180_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const CASE = "DOC-PERSON-ROLES";
const document = () => laidDocument(CASE);
const address = (): DocumentAddress => requireAddress(system, document().id);
const tokenOf = (persona: string) => system.tokenFor(userOf(persona));

interface HistoryEntry { action: string; on: string }

async function historyAs(persona: string, at: DocumentAddress = address()): Promise<{ entries: HistoryEntry[]; total: number }> {
  const reply = await documentDoors.history(system, await tokenOf(persona), at);
  expect(reply.status, reply.text.slice(0, 200)).toBe(200);
  expect(documentContractErrors("DocumentHistoryPage", reply.body)).toEqual([]);
  return reply.body;
}

async function versionAs(persona: string): Promise<string> {
  return (await documentDoors.get(system, await tokenOf(persona), address())).body.version;
}

/** The change sets the records mock applied for one request. */
const changeSetsOf = (reply: DoorReply) => system.records.requestLog()
  .filter((entry) => entry.requestIdentifier === reply.requestId && entry.outcome.startsWith("applyChangeSet:2"));

/** Checks one write: it succeeded, its row is the newest entry, and the change and the row were one change set. */
async function expectWrittenWithRow(reply: DoorReply, action: string, persona = "lead", at: DocumentAddress = address()) {
  expect(reply.status, `${action}: ${reply.text.slice(0, 300)}`).toBeLessThan(300);
  expect(changeSetsOf(reply), `${action}: one change set`).toHaveLength(1);
  expect((await historyAs(persona, at)).entries[0].action, action).toBe(action);
}

describe("TS-23 each write writes its history row in its change set (FR-021, SC-008)", () => {
  it("fr_021 change, link, unlink, person link and unlink, hand-over and soft delete", async () => {
    await expectWrittenWithRow(await documentDoors.change(system, await tokenOf("lead"), address(), "PATCH", "", { title: "History test title" }, { version: await versionAs("lead") }), "changed");

    const added = await documentDoors.change(system, await tokenOf("lead"), address(), "POST", "/record-links", sameLevelRisk());
    await expectWrittenWithRow(added, "linked");
    const link = (added.body.linkedRecords as Array<{ isParent: boolean; linkId: string; version: string }>).find((entry) => !entry.isParent)!;
    await expectWrittenWithRow(await documentDoors.change(system, await tokenOf("lead"), address(), "POST", `/record-links/${link.linkId}/end`, undefined, { version: link.version }), "unlinked");

    const person = document().personLinks[0];
    expect(person).toBeDefined();
    const page = (await documentDoors.get(system, await tokenOf("lead"), address())).body as { linkedPeople: Array<{ linkId: string; version: string }> };
    const ended = page.linkedPeople[0];
    await expectWrittenWithRow(await documentDoors.change(system, await tokenOf("lead"), address(), "POST", `/people/${ended.linkId}/end`, undefined, { version: ended.version }), "person-unlinked");
    await expectWrittenWithRow(await documentDoors.change(system, await tokenOf("lead"), address(), "POST", "/people", { personId: person.personId, roleId: person.roleId }), "person-linked");

    await expectWrittenWithRow(await documentDoors.change(system, await tokenOf("lead"), address(), "PUT", "/responsible-person", { responsiblePerson: userOf("engagerOwner") }, { version: await versionAs("lead") }), "responsible-changed");
    await expectWrittenWithRow(await documentDoors.change(system, await tokenOf("lead"), address(), "POST", "/removal", { kind: "soft-deleted" }, { version: await versionAs("lead") }), "soft-deleted");
  });

  it("fr_021 an archive by the Data Steward", async () => {
    await expectWrittenWithRow(await documentDoors.change(system, await tokenOf("steward"), address(), "POST", "/removal", { kind: "archived" }, { version: await versionAs("steward") }), "archived", "steward");
  });

  it("fr_021 an upload", async () => {
    const reply = await documentDoors.upload(system, await tokenOf("lead"), uploadBodyOf(uploadCase("UPL-TXT-OK"), { title: `History upload ${randomUUID().slice(0, 6)}` }));
    expect(reply.status, reply.text.slice(0, 300)).toBe(201);
    const uploaded = { driveId: reply.body.document.driveId, itemId: reply.body.document.itemId };
    await expectWrittenWithRow(reply, "uploaded", "lead", uploaded);
  });

  it("fr_021 newest first, and the total counts the entries given", async () => {
    await documentDoors.change(system, await tokenOf("lead"), address(), "PATCH", "", { title: "First change" }, { version: await versionAs("lead") });
    await documentDoors.change(system, await tokenOf("lead"), address(), "PATCH", "", { documentDate: "2026-09-30" }, { version: await versionAs("lead") });
    const { entries, total } = await historyAs("lead");
    expect(entries.length).toBeGreaterThanOrEqual(3);
    expect(total).toBe(entries.length);
    const times = entries.map((entry) => Date.parse(entry.on));
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });
});

describe("TS-23 a failed change set writes neither (FR-021, NFR-DAT-01)", () => {
  it("fr_021 the records mock down while the change set is written: no change and no history row", async () => {
    const before = JSON.stringify(["srih_documents", "srih_documenthistories"].map((set) => system.records.readRows(set)));
    const { access } = system.backendParts();
    const store = access.registerStore as RegisterStorePort;
    const faulted: RegisterStorePort = Object.create(store, {
      applyChangeSet: {
        value: async (...args: Parameters<RegisterStorePort["applyChangeSet"]>) => {
          system.records.setFault("down");
          try { return await store.applyChangeSet(...args); } finally { system.records.setFault("none"); }
        },
      },
    });
    const services = {
      access: { ...access, registerStore: faulted }, cursorKey: undefined, settingsReader: createAccessSettingsReader(),
      diagnostics: createAccessDiagnostics(() => undefined), replies: { kept: createIdempotentReplies(), inFlight: new Map() },
    } as Parameters<typeof serveDocumentDoor>[0];
    const lead = seededUsers().find((user) => user.hubUserId === userOf("lead"))!;
    const outcome = await serveDocumentDoor(services, {
      claims: { oid: lead.hubUserId, groups: lead.groupIds } as never, requestId: randomUUID(),
      route: { operation: "changeDocument", ...address() }, query: new URLSearchParams(),
      body: { title: "Never written" }, headers: { idempotencyKey: randomUUID(), ifMatch: await versionAs("lead") },
    });
    expect(outcome.kind).toBe("problem");
    expect(JSON.stringify(["srih_documents", "srih_documenthistories"].map((set) => system.records.readRows(set)))).toBe(before);
  });
});

describe("TS-23 an entry naming a hidden record or person (FR-022, FS-ACC-08)", () => {
  it("fr_022 is left out and not counted", () => {
    const shownRecord = randomUUID();
    const hiddenRecord = randomUUID();
    const entries = [
      { action: "linked", linkedTable: "srih_risk", linkedRecord: shownRecord },
      { action: "linked", linkedTable: "srih_risk", linkedRecord: hiddenRecord },
      { action: "person-linked", linkedTable: "contact", linkedRecord: hiddenRecord },
      { action: "changed", linkedTable: null, linkedRecord: null },
    ];
    const shown = historyEntriesShown(entries, (recordId) => recordId === shownRecord);
    expect(shown.map((entry) => entry.linkedRecord)).toEqual([shownRecord, null]);
  });
});

/** A risk at the document's own scope and level, from the pack's layout: a record it may be linked to. */
function sameLevelRisk(): { table: string; recordId: string } {
  const { scope, sensitivity } = document();
  return { table: "risk", recordId: documentLayout().recordAt({ kind: "risk", scope, level: sensitivity }).id };
}
