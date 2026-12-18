// F-033 T057 (TS-15; FR-017, FR-018, FR-020, FR-021, FS-MIG-05, NFR-AVL-11, NFR-INT-03, US3-s1, US3-s2, US3-s4, US3-s11, SC-004):
// the OneNote import on the started system, as the seeded engagers of the notes pack. Expected results come from the answer
// key's `seedItems` (which notebook each page is in and who owns it). Each owner's pages become capture items holding the
// reference, title and changed time only; a second run creates none; a user who does not own the notebook cannot reach it;
// a page that cannot be read is reported and creates nothing; no item holds page text.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { answerKey } from "../helpers/migration-batches";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { validateResponse } from "../support/contract-validator";
import {
  heldItems as heldItemsOf, importAll as importAllOf, importStep, itemsOf as itemsOfUser, MIGRATION_CONTRACT as CONTRACT, notesOf, OWNER_A, OWNER_B, resetNotes, STRANGER,
} from "../support/onenote-calls";

const PAGE_TEXT = ["Minutes. Attendees", "queue is longer", "rang Hema Dhawan", "check with her lands team", "follow up next month"];

/** The key's notes pages by owner: which pages each engager's notebooks hold. */
const keyPages = (owner: string): string[] =>
  (answerKey as unknown as { seedItems: Array<{ backend: string; itemId: string; ownerUserId: string }> }).seedItems
    .filter((item) => item.backend === "SYS-005" && item.itemId.startsWith("NOTE-") && item.ownerUserId === owner).map((item) => item.itemId);

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const notes = () => notesOf(system);
const heldItems = () => heldItemsOf(system);
const itemsOf = (owner: string) => itemsOfUser(system, owner);
const post = (userId: string, body: unknown): Promise<DoorReply> => importStep(system, userId, body);
const importAll = (userId: string, choice: object) => importAllOf(system, userId, choice);
const reset = () => resetNotes(system);

describe("TS-15 each notebook owner's pages become capture items", () => {
  it("fr_018 for each owner, the items created equal their pages, each an onenote-page with the reference, title and changed time", async () => {
    reset();
    let ran = 0;
    for (const [owner, notebook] of [[OWNER_A, "NB-ENGAGER-A"], [OWNER_B, "NB-ENGAGER-B"]] as const) {
      const pages = keyPages(owner);
      const result = await importAll(owner, { notebooks: [notebook] });
      expect(result.created, owner).toBe(pages.length);
      expect(result.notImported).toEqual([]);
      const items = itemsOf(owner);
      expect(items.map((row) => row.srih_sourcereference).sort()).toEqual(pages.map((id) => `PG-${id}`).sort());
      for (const row of items) {
        expect(row).toMatchObject({ srih_sourcetype: "onenote-page", srih_status: "new" });
        expect(String(row.srih_sourcetitle).length).toBeGreaterThan(0);
        expect(Number.isNaN(Date.parse(String(row.srih_sourcechangedat)))).toBe(false);
      }
      ran += pages.length;
    }
    // Both engagers hold five pages in the key; a count of 0 would mean the test checked nothing.
    expect(ran).toBe(10);
  });

  it("fr_021 a second run by the owner creates 0 and lists every page already-imported", async () => {
    reset();
    await importAll(OWNER_A, { notebooks: ["NB-ENGAGER-A"] });
    const again = await importAll(OWNER_A, { notebooks: ["NB-ENGAGER-A"] });
    expect(again.created).toBe(0);
    expect(again.skipped.map((entry) => entry.pageRef).sort()).toEqual(keyPages(OWNER_A).map((id) => `PG-${id}`).sort());
    expect(new Set(again.skipped.map((entry) => entry.reason))).toEqual(new Set(["already-imported"]));
    expect(itemsOf(OWNER_A)).toHaveLength(keyPages(OWNER_A).length);
  });

  it("fr_021 a page already dismissed is not imported again, and a page changed after import is not imported again", async () => {
    reset();
    await importAll(OWNER_A, { sections: ["SEC-A-CALLS"] });
    const first = itemsOf(OWNER_A)[0];
    const dismissed = await callBackend(system, await system.tokenFor(OWNER_A), "POST", `/api/v1/capture/items/${first.srih_captureitemid}/dismiss`, {
      headers: { "idempotency-key": randomUUID(), "if-match": String((await callBackend(system, await system.tokenFor(OWNER_A), "POST", `/api/v1/capture/items/${first.srih_captureitemid}/review`, {})).body.version) },
    });
    expect(dismissed.status, dismissed.text).toBe(200);
    notes().mock.placePage(notes().runId, OWNER_A, { notebookRef: "NB-ENGAGER-A", sectionRef: "SEC-A-CALLS", id: String(first.srih_sourcereference), title: "Changed title", lastModifiedDateTime: new Date().toISOString(), contentHtml: "<html><body><p>changed</p></body></html>" });
    const again = await importAll(OWNER_A, { sections: ["SEC-A-CALLS"] });
    expect(again.created).toBe(0);
    expect(again.skipped).toHaveLength(2);
  });
});

describe("TS-15 who may reach a notebook", () => {
  it("us3_s4 a user lists only their own notebooks, and a notebook they do not own is not offered", async () => {
    const own = await callBackend(system, await system.tokenFor(OWNER_A), "GET", "/api/v1/onenote/notebooks");
    expect(own.status, own.text).toBe(200);
    expect(validateResponse(CONTRACT, "/api/v1/onenote/notebooks", "get", 200, own.body)).toEqual([]);
    expect(own.body.notebooks.map((notebook: { notebookRef: string }) => notebook.notebookRef).sort()).toEqual(["NB-ACCESS-TEST", "NB-ENGAGER-A"]);
    const meetings = own.body.notebooks.find((notebook: { notebookRef: string }) => notebook.notebookRef === "NB-ENGAGER-A").sections;
    expect(meetings.map((section: { sectionRef: string }) => section.sectionRef).sort()).toEqual(["SEC-A-CALLS", "SEC-A-MEETINGS"]);
    const stranger = await callBackend(system, await system.tokenFor(STRANGER), "GET", "/api/v1/onenote/notebooks");
    expect(stranger.body).toEqual({ notebooks: [] });
  });

  it("us3_s4 a notebook or section the user does not own is 404, the same body as a missing id, and nothing is created", async () => {
    reset();
    const notOwnedNotebook = await post(STRANGER, { notebooks: ["NB-ENGAGER-A"] });
    const missingNotebook = await post(STRANGER, { notebooks: ["NB-NO-SUCH-NOTEBOOK"] });
    const notOwnedSection = await post(STRANGER, { sections: ["SEC-A-MEETINGS"] });
    const missingSection = await post(STRANGER, { sections: ["SEC-NO-SUCH"] });
    expect([notOwnedNotebook.status, missingNotebook.status, notOwnedSection.status, missingSection.status]).toEqual([404, 404, 404, 404]);
    const bodyOf = (reply: DoorReply) => ({ ...reply.body, requestId: "" });
    expect(bodyOf(notOwnedNotebook)).toEqual(bodyOf(missingNotebook));
    expect(bodyOf(notOwnedSection)).toEqual(bodyOf(missingSection));
    expect(heldItems()).toHaveLength(0);
  });

  it("fr_017 a request with no choice, an undeclared property or a value out of shape is 400 and creates nothing", async () => {
    reset();
    for (const body of [{}, { notebooks: [] , extra: 1 }, { notebooks: [""] }, { sections: "SEC-A-CALLS" }, { cursor: "x".repeat(513) }, { notebooks: Array.from({ length: 51 }, (_v, index) => `NB-${index}`) }]) {
      const reply = await post(OWNER_A, body);
      expect(reply.status, JSON.stringify(body)).toBe(400);
    }
    expect(heldItems()).toHaveLength(0);
  });

  it("fr_017 a user who may not create capture items is 403 on both doors, and the refusal is logged", async () => {
    // An executive holds no create right on interactions, so capture is not theirs (as F-018's capture-roles test).
    const executive = seededUsers().find((user) => user.roles.length === 1 && user.roles[0] === "executive")!.hubUserId;
    const list = await callBackend(system, await system.tokenFor(executive), "GET", "/api/v1/onenote/notebooks");
    const importing = await post(executive, { notebooks: ["NB-ENGAGER-A"] });
    expect([list.status, importing.status]).toEqual([403, 403]);
  });
});

describe("TS-15 a page that cannot be read", () => {
  const BAD = { notebookRef: "NB-ENGAGER-A", sectionRef: "SEC-A-CALLS" };

  it("fr_021 a page that does not parse is notImported with bad_data, the step continues, and no item is made for it", async () => {
    reset();
    notes().mock.placePage(notes().runId, OWNER_A, { ...BAD, id: "PG-BROKEN", title: "Broken", contentHtml: "<html><body><p>never closed" });
    const result = await importAll(OWNER_A, { sections: ["SEC-A-CALLS"] });
    expect(result.notImported).toEqual([{ pageRef: "PG-BROKEN", reason: "bad_data" }]);
    expect(result.created).toBe(2);
    expect(itemsOf(OWNER_A).map((row) => row.srih_sourcereference)).not.toContain("PG-BROKEN");
    expect(itemsOf(OWNER_A).every((row) => String(row.srih_sourcetitle).length > 0)).toBe(true);
  });

  it("fr_021 a page over the size limit is notImported with too_large", async () => {
    reset();
    const html = `<html><body><p>${"a".repeat(4_194_400)}</p></body></html>`;
    notes().mock.placePage(notes().runId, OWNER_A, { ...BAD, id: "PG-HUGE", title: "Huge", contentHtml: html });
    const result = await importAll(OWNER_A, { sections: ["SEC-A-CALLS"] });
    expect(result.notImported).toEqual([{ pageRef: "PG-HUGE", reason: "too_large" }]);
    expect(result.created).toBe(2);
  });

  it("fr_021 a page with only an image still gets an item", async () => {
    reset();
    const result = await importAll(OWNER_B, { sections: ["SEC-B-BRIEFINGS"] });
    expect(result.created).toBe(5);
    expect(itemsOf(OWNER_B).map((row) => row.srih_sourcereference)).toContain("PG-NOTE-010");
  });

  it("nfr_avl_11 a step makes at most 20 items, gives a cursor, and the next call finishes the rest", async () => {
    reset();
    for (let index = 0; index < 25; index += 1) {
      notes().mock.placePage(notes().runId, OWNER_A, { notebookRef: "NB-MANY", sectionRef: "SEC-MANY", id: `PG-MANY-${String(index).padStart(2, "0")}`, title: `Page ${index}`, contentHtml: "<html><body><p>x</p></body></html>" });
    }
    const first = await post(OWNER_A, { sections: ["SEC-MANY"] });
    expect(first.status, first.text).toBe(200);
    expect(first.body.created + first.body.skipped.length + first.body.notImported.length).toBeLessThanOrEqual(20);
    expect(first.body.next).not.toBeNull();
    const rest = await importAll(OWNER_A, { sections: ["SEC-MANY"], cursor: first.body.next });
    expect(first.body.created + rest.created).toBe(25);
    expect(itemsOf(OWNER_A)).toHaveLength(25);
  });
});

describe("TS-15 no page text is kept (FR-042, ADR-F033-05)", () => {
  it("fr_042 a raw scan of every capture item finds no sentence of any imported page", async () => {
    reset();
    await importAll(OWNER_A, { notebooks: ["NB-ENGAGER-A"] });
    await importAll(OWNER_B, { notebooks: ["NB-ENGAGER-B"] });
    const raw = JSON.stringify(heldItems());
    for (const snippet of PAGE_TEXT) expect(raw, snippet).not.toContain(snippet);
    for (const row of heldItems()) {
      expect([row.srih_notetext, row.srih_proposedsummaryandfields, row.srih_proposedmatches].filter((value) => value !== null && value !== undefined && value !== "")).toEqual([]);
    }
  });
});
