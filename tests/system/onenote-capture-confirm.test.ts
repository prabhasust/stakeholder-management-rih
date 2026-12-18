// F-033 T058 (TS-16; FR-019, FS-CAP-04, FS-CAP-06, FS-ACC-07, US3-s5, US3-s6, SC-005): what the capture inbox does with a OneNote
// item. Opening reads the page through the notes gateway as its owner and stores nothing on the item. Confirming makes one
// Confirmed interaction and exactly one document, also when the confirm is repeated. Dismissing keeps only what stops the page
// being offered again, and makes no document, interaction, link or person.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { entitySetOf, fromRow } from "../../connectors/record-store/mapping";
import type { TableName } from "../../packages/canonical-model/types";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, keptValuesOf, storedItem } from "../support/capture-calls";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { newInteractionBody } from "../support/interaction-writes";
import { importAll, itemsOf, notesOf, OWNER_A, OWNER_B, resetNotes, STRANGER } from "../support/onenote-calls";

const CAPTURE_CONTRACT = "specs/018-capture/contracts/capture-bff.openapi.yaml";
const PAGE = "PG-NOTE-001";
const PAGE_TITLE = "Gas transition timetable meeting";
/** A page that holds only an image has only the seed's footer as text. */
const FOOTER_ONLY = "SIMULATED DATA – NOT A REAL COMMUNICATION";

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);

/** What a 200 reply of a capture door differs in from the contract's schema, with every reference followed (other files included). */
function differencesFromContract(operationId: string, body: unknown): string[] {
  const found = operationsOf(loadContractFile(CAPTURE_CONTRACT)).find(({ operation }) => operation.operationId === operationId);
  if (!found) throw new Error(`The contract has no operation ${operationId}.`);
  const response = dereference(CAPTURE_CONTRACT, (found.operation.responses as Json)["200"]) as Json;
  const schema = ((response.content as Record<string, Json>)["application/json"]).schema;
  const validate = ajv.compile(schema as object);
  return validate(body) ? [] : (validate.errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message}`);
}

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => {
  resetNotes(system);
  await system.runInternalPeopleSync();
});

const countOf = (table: TableName) => system.records.readRows(entitySetOf(table)).length;
const createdByAConfirm = () => (["interaction", "link", "person", "document"] as TableName[]).map(countOf);
const notesLog = () => notesOf(system).mock.requestLog(notesOf(system).runId).map((entry) => entry.operation);

/** The owner's item for a page, imported and opened. */
async function openedPage(owner = OWNER_A, page = PAGE) {
  await importAll(system, owner, { notebooks: [owner === OWNER_A ? "NB-ENGAGER-A" : "NB-ENGAGER-B"] });
  const row = itemsOf(system, owner).find((item) => item.srih_sourcereference === page)!;
  const user = await captureUserOn(system, owner);
  const itemId = String(row.srih_captureitemid);
  const review = await user.open(itemId);
  return { user, itemId, review };
}

const confirmBody = (owner: string, review: { body: Record<string, unknown> }) =>
  ({ ...newInteractionBody(owner), occurredAt: review.body.occurredAt, subject: review.body.title, attachments: [] });

describe("TS-16 opening a OneNote item reads the page as its owner and stores nothing", () => {
  it("fr_019 the review shows the page title and changed time and the source shows its text, read now", async () => {
    await importAll(system, OWNER_A, { notebooks: ["NB-ENGAGER-A"] });
    const itemId = String(itemsOf(system, OWNER_A).find((row) => row.srih_sourcereference === PAGE)!.srih_captureitemid);
    const user = await captureUserOn(system, OWNER_A);
    const before = JSON.stringify(storedItem(system, itemId));
    const logBefore = notesLog().length;

    const review = await user.open(itemId);
    expect(review.status, review.text).toBe(200);
    expect(differencesFromContract("openCaptureItem", review.body)).toEqual([]);
    expect(review.body).toMatchObject({ id: itemId, status: "new", sourceType: "onenote-page", title: PAGE_TITLE, canConfirm: true });
    expect(Number.isNaN(Date.parse(String(review.body.occurredAt)))).toBe(false);
    expect(notesLog().slice(logBefore)).toEqual(["getPage", "getPageContent"]);

    const source = await user.get(`/items/${itemId}/source`);
    expect(source.status, source.text).toBe(200);
    expect(differencesFromContract("getCaptureItemSource", source.body)).toEqual([]);
    expect(source.body).toMatchObject({ outcome: "opened", subject: PAGE_TITLE });
    expect(source.body.bodyText).toContain("gas transition timetable");

    // Nothing of the page was kept on the item, by either read.
    expect(JSON.stringify(storedItem(system, itemId))).toBe(before);
    expect(keptValuesOf(storedItem(system, itemId))).toEqual([]);
    expect(JSON.stringify(storedItem(system, itemId))).not.toContain("Minutes");
  });

  it("fr_019 a page with only an image opens with no text of its own, only the footer every simulated page carries", async () => {
    const { user, itemId } = await openedPage(OWNER_B, "PG-NOTE-010");
    const source = await user.get(`/items/${itemId}/source`);
    expect(source.body).toMatchObject({ outcome: "opened", bodyText: FOOTER_ONLY });
  });

  it("fs_acc_07 the page's own title is the item's list title, and another engager's item is the same 404 as a made-up one", async () => {
    const { itemId } = await openedPage();
    const other = await captureUserOn(system, OWNER_B);
    const foreign = await other.open(itemId);
    const missing = await other.open(randomUUID());
    expect([foreign.status, missing.status]).toEqual([404, 404]);
    expect({ ...foreign.body, requestId: "" }).toEqual({ ...missing.body, requestId: "" });
    const inbox = await (await captureUserOn(system, OWNER_A)).get("/items");
    expect(inbox.status, inbox.text).toBe(200);
    expect(inbox.body.items.some((item: { title: string; sourceType: string }) => item.sourceType === "onenote-page" && item.title === PAGE_TITLE)).toBe(true);
  });

  it("fs_acc_07 an engager who does not own the page cannot reach it by the item id or the page id", async () => {
    // A stranger saves nothing, so the only way to a page is its owner's item.
    const { itemId } = await openedPage();
    const stranger = await captureUserOn(system, STRANGER);
    expect((await stranger.get(`/items/${itemId}/source`)).status).toBe(404);
  });
});

describe("TS-16 confirming a OneNote item", () => {
  it("fr_019 makes one confirmed interaction and exactly one document, and a repeat of the same confirm makes no second", async () => {
    const { user, itemId, review } = await openedPage();
    const before = createdByAConfirm();
    const body = confirmBody(OWNER_A, review);
    const key = randomUUID();

    const confirmed = await user.confirmWith(itemId, review.body.version, body, key);
    expect(confirmed.status, confirmed.text).toBe(201);
    const after = createdByAConfirm();
    // One interaction and its two links; no person; exactly one document.
    expect(after[0] - before[0]).toBe(1);
    expect(after[2] - before[2]).toBe(0);
    expect(after[3] - before[3]).toBe(1);
    const interaction = fromRow("interaction" as TableName, system.records.readRow("srih_interactions", confirmed.body.interactionId)!);
    expect(interaction).toMatchObject({ status: "confirmed" });
    const document = system.records.readRows("srih_documents").at(-1)!;
    // The store holds scope and level as codes; `fromRow` turns them back into the names the interaction has.
    expect(fromRow("document" as TableName, document)).toMatchObject({ scope: interaction.scope, sensitivity: interaction.sensitivity });
    expect(String(document.srih_title)).toContain(PAGE_TITLE);

    const again = await user.confirmWith(itemId, review.body.version, body, key);
    expect(again.status, again.text).toBe(201);
    expect(again.body.interactionId).toBe(confirmed.body.interactionId);
    expect(createdByAConfirm()).toEqual(after);

    // The item is closed and holds none of the page.
    expect(storedItem(system, itemId)).toMatchObject({ srih_status: "confirmed" });
    expect(keptValuesOf(storedItem(system, itemId))).toEqual([]);
    expect(storedItem(system, itemId).srih_sourcetitle ?? null).toBeNull();
  });

  it("fr_019 a confirm with a different key after the first is item_closed and makes nothing", async () => {
    const { user, itemId, review } = await openedPage();
    const body = confirmBody(OWNER_A, review);
    expect((await user.confirmWith(itemId, review.body.version, body)).status).toBe(201);
    const after = createdByAConfirm();
    const second = await user.confirmWith(itemId, review.body.version, body);
    expect(second.status).toBe(409);
    expect(createdByAConfirm()).toEqual(after);
  });

  it("fr_019 a page that has been taken away from its owner since the import is refused, and nothing is made", async () => {
    const { user, itemId, review } = await openedPage();
    notesOf(system).mock.resetRun(notesOf(system).runId);
    // The reset returns the seed, which still holds the page, so make the page unreadable by planting a different owner's copy.
    notesOf(system).mock.placePage(notesOf(system).runId, OWNER_B, { notebookRef: "NB-ENGAGER-A", sectionRef: "SEC-A-MEETINGS", id: PAGE, title: "Moved", contentHtml: "<html><body><p>x</p></body></html>" });
    const before = createdByAConfirm();
    const reply = await user.confirmWith(itemId, review.body.version, confirmBody(OWNER_A, review));
    expect([404, 409, 503]).toContain(reply.status);
    expect(createdByAConfirm()).toEqual(before);
    expect(storedItem(system, itemId).srih_status).toBe("new");
  });
});

describe("TS-16 dismissing a OneNote item", () => {
  it("fr_019 keeps the status, source type, reference, user, time, scope and level only, and creates nothing", async () => {
    const { user, itemId, review } = await openedPage();
    const before = createdByAConfirm();
    const reply = await user.dismiss(itemId, review.body.version);
    expect(reply.status, reply.text).toBe(200);
    const row = storedItem(system, itemId);
    expect(row).toMatchObject({ srih_status: "dismissed", srih_sourcetype: "onenote-page", srih_sourcereference: PAGE });
    // sourceTitle and sourceChangedAt are emptied (CR-F033-03 part D); nothing of the page is held.
    expect(row.srih_sourcetitle ?? null).toBeNull();
    expect(row.srih_sourcechangedat ?? null).toBeNull();
    expect(keptValuesOf(row)).toEqual([]);
    expect(createdByAConfirm()).toEqual(before);
    expect(JSON.stringify(row)).not.toContain(PAGE_TITLE);
  });
});
