// F-024 T071 (TS-14; FR-010, FR-011, SC-005, FS-DM-01, FS-DM-04, FS-DM-05, BRU-009): linking people to a document with
// one role each, through the started system. Every document, person, role and user comes from the answer key and layout.
// - An external person links in two stakeholder roles; an internal person links in the client role. The seed has one
//   active client role (Distributor), so the client side is checked with that one (recorded in implementation-notes).
// - A role of the other side gives wrong_side_role; a retired role gives retired_value for a new link, and the link
//   that already holds one (DOC-ROLE-RETIRED) shows it as retired on the page.
// - DOC-PERSON-OTHER-LEVEL gives different_access_level; DOC-PERSON-HIDDEN gives record_not_found, the same reply as a
//   random id; the same person in the same role again gives already_linked.
// - Ending a person link takes it off the page and writes a `person-unlinked` history row; a link of another document
//   gives the one 404. No file is moved, copied or relabelled.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { problemOfDocumentRefusal, type DocumentRefusal } from "../../services/bff/src/api/document-problems";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentContractErrors, documentDoors, keyAttempts, laidDocument, requireAddress, userOf, type DocumentAddress } from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
// Each test starts from the seed, so one test's links do not change the next one's.
beforeEach(() => { system.records.reset(); });

const FILE_CHANGES = new Set(["copyItem", "moveItem", "uploadSmallFile", "deleteItem", "updateListItemFields"]);
/** The seed's roles used here: four stakeholder roles, the one active client role and the retired one. */
const ROLE = {
  owner: "5eed000b-0000-4000-8000-000000000001", customerDeveloper: "5eed000b-0000-4000-8000-000000000004",
  distributor: "5eed000b-0000-4000-8000-000000000005",
};

const roles = () => laidDocument("DOC-PERSON-ROLES");
const tokenOf = (persona: string) => system.tokenFor(userOf(persona));
const addressOf = (documentId: string) => requireAddress(system, documentId);

const addPerson = async (persona: string, address: DocumentAddress, personId: string, roleId: string) =>
  documentDoors.change(system, await tokenOf(persona), address, "POST", "/people", { personId, roleId });
const endPerson = async (address: DocumentAddress, linkId: string, version = "1") =>
  documentDoors.change(system, await tokenOf("lead"), address, "POST", `/people/${linkId}/end`, undefined, { version });

interface ShownPerson { linkId: string; version: string; person: { recordId: string }; role: { id: string; name: string; retired: boolean } }
async function peopleOf(address: DocumentAddress): Promise<ShownPerson[]> {
  const reply = await documentDoors.get(system, await tokenOf("lead"), address);
  expect(reply.status, reply.text.slice(0, 200)).toBe(200);
  return reply.body.linkedPeople;
}

function expectRefusal(reply: DoorReply, reason: DocumentRefusal, field: string, label: string): void {
  const problem = problemOfDocumentRefusal(reason, { field });
  expect(reply.status, `${label}: ${reply.text.slice(0, 300)}`).toBe(400);
  expect(reply.body.field, label).toBe(problem.field);
  expect(reply.body.detail, label).toBe(problem.detail);
  expect(reply.text.toLowerCase(), `${label}: no "scope" word`).not.toContain("scope");
}

function expectNoFileChange(replies: DoorReply[]): void {
  const ids = new Set(replies.map((reply) => reply.requestId));
  expect(system.documents.requestLog().filter((entry) => ids.has(entry.requestId) && FILE_CHANGES.has(entry.operation))).toEqual([]);
}

const historyRows = (documentId: string, action: string) => system.records.readRows("srih_documenthistories")
  .filter((row) => row._srih_document_value === documentId && row.srih_action === action);

describe("TS-14 people linked in roles of each side (FR-010, FS-DM-04)", () => {
  it("fr_010 an external person in two stakeholder roles, and an internal person in the client role, link with 201", async () => {
    const document = roles();
    const address = addressOf(document.id);
    const external = document.personLinks.find((link) => link.role === "Regulator")!.personId;
    const internal = document.personLinks.find((link) => link.role === "Distributor")!;
    const replies: DoorReply[] = [];
    for (const roleId of [ROLE.owner, ROLE.customerDeveloper]) {
      const reply = await addPerson("lead", address, external, roleId);
      expect(reply.status, reply.text.slice(0, 300)).toBe(201);
      expect(documentContractErrors("DocumentView", reply.body)).toEqual([]);
      replies.push(reply);
    }
    // The internal person already holds the client role here, so that link is ended and made again.
    const held = (await peopleOf(address)).find((entry) => entry.linkId === internal.id)!;
    replies.push(await endPerson(address, internal.id, held.version));
    const again = await addPerson("lead", address, internal.personId, ROLE.distributor);
    expect(again.status, again.text.slice(0, 300)).toBe(201);
    replies.push(again);
    const shown = await peopleOf(address);
    for (const [personId, roleId] of [[external, ROLE.owner], [external, ROLE.customerDeveloper], [internal.personId, ROLE.distributor]]) {
      expect(shown.some((entry) => entry.person.recordId === personId && entry.role.id === roleId), `${personId} ${roleId}`).toBe(true);
    }
    expect(historyRows(document.id, "person-linked").length).toBeGreaterThanOrEqual(3);
    expectNoFileChange(replies);
  });

  it("fr_010 the key's person-link attempts give its result, reason and field", async () => {
    for (const attempt of keyAttempts().filter((entry) => entry.operation === "addDocumentPersonLink")) {
      const input = attempt.input as { personId: string; roleId: string };
      const reply = await addPerson(attempt.persona, addressOf(attempt.documentId!), input.personId, input.roleId);
      const label = `${attempt.caseId} ${input.personId} ${input.roleId}`;
      if (attempt.expected.result === "allowed") expect(reply.status, `${label}: ${reply.text.slice(0, 300)}`).toBe(201);
      else expectRefusal(reply, attempt.expected.refusal as DocumentRefusal, String(attempt.expected.field), label);
      expectNoFileChange([reply]);
    }
  });

  it("fr_012 a hidden person and a random id give the same reply (M-12)", async () => {
    const hidden = keyAttempts().find((entry) => entry.caseId === "DOC-PERSON-HIDDEN")!;
    const address = addressOf(hidden.documentId!);
    const input = hidden.input as { personId: string; roleId: string };
    const seen = await addPerson(hidden.persona, address, input.personId, input.roleId);
    const random = await addPerson(hidden.persona, address, "5eed0002-0000-4000-8000-0000000fffff", input.roleId);
    expect(seen.status).toBe(400);
    expect({ ...seen.body, requestId: undefined }).toEqual({ ...random.body, requestId: undefined });
  });

  it("fs_dm_05 a link that already holds a retired role shows it as retired", async () => {
    const document = laidDocument("DOC-ROLE-RETIRED");
    const shown = await peopleOf(addressOf(document.id));
    const link = shown.find((entry) => entry.linkId === document.personLinks[0].id)!;
    expect(link.role.retired).toBe(true);
    expect(link.role.name.length).toBeGreaterThan(0);
  });
});

describe("TS-14 ending a person link (FR-010)", () => {
  it("fr_010 an ended link leaves the page and writes a person-unlinked history row", async () => {
    const document = roles();
    const address = addressOf(document.id);
    const ending = keyAttempts().find((entry) => entry.operation === "endDocumentPersonLink")!;
    const linkId = (ending.input as { linkId: string }).linkId;
    const held = (await peopleOf(address)).find((entry) => entry.linkId === linkId)!;
    const reply = await endPerson(address, linkId, held.version);
    expect(reply.status, reply.text.slice(0, 300)).toBe(200);
    expect(documentContractErrors("DocumentView", reply.body)).toEqual([]);
    expect((await peopleOf(address)).some((entry) => entry.linkId === linkId)).toBe(false);
    expect(historyRows(document.id, "person-unlinked")).toHaveLength(1);
    expectNoFileChange([reply]);
  });

  it("fr_010 a person link of another document, and a random link id, give the one 404", async () => {
    const address = addressOf(laidDocument("DOC-MULTI").id);
    const elsewhere = await endPerson(address, roles().personLinks[0].id);
    const random = await endPerson(address, "5eed0004-0000-4000-8000-0000000fffff");
    expect(elsewhere.status).toBe(404);
    expect({ ...elsewhere.body, requestId: undefined }).toEqual({ ...random.body, requestId: undefined });
  });
});
