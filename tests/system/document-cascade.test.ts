// F-024 T090 (TS-24; FR-020, FS-ACC-07, SC-004): a document whose parent changes level, through the started system.
//
// What runs today (owner decision of 10 Dec 2026 on FR-020: no moving state for the pilot):
// - The hub has no way to start a move. Its scope-change door refuses every caller until F-049 builds it, and nothing
//   about the document changes.
// - The access part. The parent's level is changed at the store with CON-08's own bound action, called below HTTP as
//   F-049 will call it, so the records mock holds a move for the document (RS-16). The hub then follows the store: a
//   user the new level excludes no longer gets the page, nor the document on another record's Documents tab, nor in its
//   count. A user who may see both levels still gets the page.
// - A linked person's level change holds no move: the document stays where it is for the same user.
//
// What cannot run until F-049 builds the scope-change door (recorded as todo, T090 stays unticked): the page answering
// `state: moving` only (M-19), and after the move completes the new sensitivity and labels on the page. The hub cannot
// read held moves (RS-16: no route lists them), so `state: moving` needs a change request on F-005 and F-006.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { CallContext } from "../../connectors/record-store/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import type { TableName } from "../../packages/canonical-model/types";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentDoors, laidDocument, personas, requireAddress, userOf } from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

/** Network, General, stored with an interaction, with linked people. */
const CASE = "DOC-PERSON-ROLES";
const document = () => laidDocument(CASE);
const address = () => requireAddress(system, document().id);
const tokenOf = (persona: string) => system.tokenFor(userOf(persona));

const seededEntries = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
const entryOf = (hubUserId: string) => seededEntries.find((entry) => entry.hubUserId === hubUserId) as SeededHubUserEntry;

/** The moves the records mock holds (RS-16), read past the access rules: a test's view of the store. */
const heldMoves = () => system.records.readRows("srih_incompletemoves");

/** The entity set of each parent kind this file changes. */
const ENTITY_SET_OF: Readonly<Record<string, string>> = { interaction: "srih_interactions", person: "contacts" };

/**
 * Changes a record's sensitivity at the store with CON-08's bound action, as the lead, below HTTP: the way F-049's door
 * will call it. The store holds a move for each document stored with the record.
 */
async function changeLevelAtStore(kind: "interaction" | "person", id: string, sensitivity: "general" | "sensitive" | "restricted") {
  const { access } = system.backendParts();
  const lead = entryOf(userOf("lead"));
  const token = access.storeTokenFor({ oid: lead.hubUserId, groups: lead.groupIds } as never);
  if (token === undefined || access.scopeChanges === undefined) throw new Error("The started system has no store token or scope-change port.");
  const version = system.records.readVersion(ENTITY_SET_OF[kind], id);
  if (version === undefined) throw new Error(`The records mock has no ${kind} ${id}.`);
  const context: CallContext = { identity: { kind: "signed-in", reference: lead.hubUserId }, userToken: token, requestContext: createRequestContext() };
  return access.scopeChanges.changeScopeAndSensitivity(context, kind as TableName, id, version, { scope: "network", sensitivity }, { requestId: randomUUID() });
}

/** The personas who may open the document today and are cleared to General only in Network: the new level excludes them. */
function generalOnlyOpeners(): string[] {
  return Object.keys(personas()).filter((persona) => {
    const entry = entryOf(userOf(persona));
    return entry.scopes.includes("network") && entry.clearance.network === "general";
  });
}

/** The ids on a person's Documents tab as the persona sees it, and its total; undefined when the tab is not theirs to see. */
async function personTab(persona: string, personId: string): Promise<{ ids: string[]; total: number } | undefined> {
  const reply = await documentDoors.tab(system, await tokenOf(persona), "person", personId, { pageSize: 100 });
  if (reply.status === 404) return undefined;
  expect(reply.status, reply.text.slice(0, 200)).toBe(200);
  return { ids: reply.body.rows.map((row: { id: string }) => row.id), total: reply.body.total };
}

describe("TS-24 no move can be started from the hub until F-049 (FR-020, owner decision 10 Dec)", () => {
  it("fr_020 the scope-change door refuses the lead and the document is unchanged", async () => {
    const before = JSON.stringify(system.records.readRows("srih_documents"));
    const parent = document().parent;
    const reply = await callBackend(system, await tokenOf("lead"), "POST", `/api/v1/records/interaction/${parent.id}/scope-change`, {
      body: { scope: "network", sensitivity: "sensitive", version: system.records.readVersion("srih_interactions", parent.id) },
      headers: { "idempotency-key": randomUUID() },
    });
    expect(reply.status, reply.text.slice(0, 200)).toBe(403);
    expect(JSON.stringify(system.records.readRows("srih_documents"))).toBe(before);
    expect(system.documents.requestLog().filter((entry) => entry.requestId === reply.requestId)).toEqual([]);
  });
});

describe("TS-24 access follows the store while a move is held (FR-020, FS-ACC-07, SC-004)", () => {
  it("fr_020 a user the parent's new level excludes loses the page, the tab row and the count; the lead keeps the page", async () => {
    const excluded = generalOnlyOpeners();
    const person = document().personLinks[0];
    expect(person, "the document has a linked person").toBeDefined();
    const seeing: string[] = [];
    for (const persona of excluded) {
      const page = await documentDoors.get(system, await tokenOf(persona), address());
      const tab = await personTab(persona, person.personId);
      if (page.status === 200 && tab?.ids.includes(document().id)) seeing.push(persona);
    }
    expect(seeing.length, "a General-only persona sees the document before").toBeGreaterThan(0);
    const changed = await changeLevelAtStore("interaction", document().parent.id, "sensitive");
    expect(changed.status, JSON.stringify(changed)).toBe("success");
    expect(heldMoves().filter((row) => row.srih_documentid === document().id), "the store holds a move for the document").toHaveLength(1);

    for (const persona of seeing) {
      const page = await documentDoors.get(system, await tokenOf(persona), address());
      expect(page.status, `${persona}: ${page.text.slice(0, 200)}`).toBe(404);
      expect(page.text, persona).not.toContain(document().title);
      const tab = await personTab(persona, person.personId);
      expect(tab?.ids ?? [], persona).not.toContain(document().id);
      // Every document stored with the parent moves with it, so the count is checked against the rows shown.
      if (tab) expect(tab.total, persona).toBe(tab.ids.length);
    }
    const asLead = await documentDoors.get(system, await tokenOf("lead"), address());
    expect(asLead.status, asLead.text.slice(0, 200)).toBe(200);
  });

  it("fs_acc_07 a linked person's level change holds no move: the document stays for the same user", async () => {
    const seeing = [];
    for (const persona of generalOnlyOpeners()) {
      if ((await documentDoors.get(system, await tokenOf(persona), address())).status === 200) seeing.push(persona);
    }
    expect(seeing.length).toBeGreaterThan(0);
    const changed = await changeLevelAtStore("person", document().personLinks[0].personId, "sensitive");
    expect(changed.status, JSON.stringify(changed)).toBe("success");
    // The person may have documents of their own that move; this document, stored with an interaction, does not.
    expect(heldMoves().filter((row) => row.srih_documentid === document().id)).toEqual([]);
    for (const persona of seeing) {
      const page = await documentDoors.get(system, await tokenOf(persona), address());
      expect(page.status, `${persona}: ${page.text.slice(0, 200)}`).toBe(200);
      expect(page.body.sensitivity, persona).toBe(document().sensitivity);
    }
  });
});

describe("TS-24 the moving state and the completed move (needs F-049's scope-change door)", () => {
  it.todo("fr_020 the page answers state: moving only (M-19) while the move is held, and the document leaves every list and count");
  it.todo("fr_020 after the move completes the page shows the new sensitivity and labels");
});
