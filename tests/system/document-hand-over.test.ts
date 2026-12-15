// F-024 T087 (TS-21 hand-over part; FR-018, FS-DM-08, SC-008): handing a document over to another responsible person
// through `changeDocumentResponsiblePerson`, through the started system.
// - DOC-HANDED-OVER (Network, Sensitive; the lead is responsible) is handed to each key user in turn. It is allowed when
//   that user may open the document and may update it once responsible; otherwise it is responsible_cannot_hold and the
//   earlier person is kept. Who may is worked out with the answer key's own copy of the access rules
//   (data/synthetic/access-answer-key.ts), not the backend's.
// - An Executive-only and an Approver-only user, and a user who may not open the document, are refused.
// - DOC-HANDED-OVER's history equals the key's (newest first), read through the history door.
// - The earlier person's own edit right follows F-006 afterwards: an Engager who handed the document on may no longer
//   change it.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { userMayAct, userSeesRecord } from "../../data/synthetic/access-answer-key";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { problemOfDocumentRefusal } from "../../services/bff/src/api/document-problems";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentDoors, documentLayout, keyPages, laidDocument, requireAddress, userOf, type DocumentAddress } from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const CASE = "DOC-HANDED-OVER";
const seededEntries = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
const entryOf = (hubUserId: string) => seededEntries.find((entry) => entry.hubUserId === hubUserId) as SeededHubUserEntry;

/** By the key's copy of the rules: the user may open the document and may update it once responsible for it. */
function mayHold(persona: string): boolean {
  const document = laidDocument(CASE);
  const user = entryOf(userOf(persona));
  return userSeesRecord(user, "srih_documents", document.scope, document.sensitivity) && userMayAct(user, "edit", "srih_documents", true);
}

const tokenOf = (persona: string) => system.tokenFor(userOf(persona));
const address = (): DocumentAddress => requireAddress(system, laidDocument(CASE).id);

async function pageAs(persona: string): Promise<{ version: string; highlights: { responsiblePerson: { id: string } } }> {
  const reply = await documentDoors.get(system, await tokenOf(persona), address());
  expect(reply.status, `${persona}: ${reply.text.slice(0, 200)}`).toBe(200);
  return reply.body;
}

async function handOver(byPersona: string, toHubUserId: string): Promise<DoorReply> {
  const { version } = await pageAs(byPersona);
  return documentDoors.change(system, await tokenOf(byPersona), address(), "PUT", "/responsible-person", { responsiblePerson: toHubUserId }, { version });
}

const handOverRows = () => system.records.readRows("srih_documenthistories")
  .filter((row) => row._srih_document_value === laidDocument(CASE).id && row.srih_action === "responsible-changed");

describe("TS-21 handing a document over (FR-018, FS-DM-08)", () => {
  it("fr_018 the key users who may hold it are allowed; the others are refused and the earlier person kept", async () => {
    const personas = Object.keys(documentLayout().userIds).filter((persona) => persona !== "lead");
    expect(personas).toEqual(expect.arrayContaining(["execFull", "approver", "retailEngager", "engagerOwner"]));
    const allowed = personas.filter(mayHold);
    expect(allowed.length).toBeGreaterThan(0);
    expect(personas.length - allowed.length).toBeGreaterThan(0);
    for (const persona of personas) {
      system.records.reset();
      const before = handOverRows().length;
      const reply = await handOver("lead", userOf(persona));
      const after = await pageAs("lead");
      if (mayHold(persona)) {
        expect(reply.status, `${persona}: ${reply.text.slice(0, 300)}`).toBe(200);
        expect(after.highlights.responsiblePerson.id, persona).toBe(userOf(persona));
        const rows = handOverRows();
        expect(rows.length, persona).toBe(before + 1);
        const newest = rows.find((row) => row.srih_tovalue === userOf(persona));
        expect(newest, persona).toMatchObject({ srih_field: "responsiblePerson", srih_fromvalue: userOf("lead") });
      } else {
        const problem = problemOfDocumentRefusal("responsible_cannot_hold");
        expect(reply.status, `${persona}: ${reply.text.slice(0, 300)}`).toBe(400);
        expect(reply.body.field, persona).toBe(problem.field);
        expect(reply.body.detail, persona).toBe(problem.detail);
        expect(after.highlights.responsiblePerson.id, persona).toBe(userOf("lead"));
        expect(handOverRows().length, persona).toBe(before);
      }
    }
  });

  it.each([["execFull"], ["approver"], ["retailEngager"]])("fr_018 %s may not hold it", (persona) => {
    expect(mayHold(persona)).toBe(false);
  });

  it("fr_021 the history equals the key, newest first", async () => {
    const expected = keyPages().find((entry) => entry.caseId === CASE && entry.persona === "lead")?.expected.historyActions;
    expect(expected).toEqual(["responsible-changed", "uploaded"]);
    const reply = await documentDoors.history(system, await tokenOf("lead"), address());
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    expect(reply.body.entries.map((entry: { action: string }) => entry.action)).toEqual(expected);
  });

  it("fr_018 an Engager who hands the document on may no longer change it", async () => {
    expect(mayHold("engagerOwner")).toBe(true);
    expect((await handOver("lead", userOf("engagerOwner"))).status).toBe(200);
    const asOwner = await pageAs("engagerOwner");
    const changed = await documentDoors.change(system, await tokenOf("engagerOwner"), address(), "PATCH", "", { title: "Changed by its new owner" }, { version: asOwner.version });
    expect(changed.status, changed.text.slice(0, 200)).toBe(200);
    expect((await handOver("engagerOwner", userOf("lead"))).status).toBe(200);
    const later = await pageAs("engagerOwner");
    const refused = await documentDoors.change(system, await tokenOf("engagerOwner"), address(), "PATCH", "", { title: "No longer theirs" }, { version: later.version });
    expect(refused.status, refused.text.slice(0, 200)).toBe(403);
  });
});
