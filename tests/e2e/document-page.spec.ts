// F-024 T051 (UI-02; FR-014, FR-015, FR-016, FR-023, FR-024, NFR-002, SC-003): the document page in the browser. Every
// document, user and expected value comes from the document answer key.
// - The header: the title, the document icon and the word "Document", the sensitivity badge when restricted, exactly one
//   primary action "Open" and a secondary "Download".
// - Exactly four highlights, in order; the sections with counts equal to the entries shown; the labels, or "Label not
//   applied".
// - A file the store no longer has shows M-22 inline, and nothing else on the page changes.
// - An Executive sees Open and no action that changes the document.
// - Each incoming link of T045 lands on the page; a hidden one lands on the same not-found page as a random address.
// Not asserted here: `state: moving` (M-19), deferred with the held-move read (owner decision 10 Dec, FR-020), and "Stored
// with: Not shown", which no pack case gives (every key page shows its parent).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { documentLayout, keyIncomingLinks, keyPages, userOf, type KeyPage } from "../support/document-doors";
import { moveTo, resetRecords, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });
test.afterEach(async ({ request }) => { await resetRecords(request); });

const HIGHLIGHTS = ["Document type", "Document date", "Stored with", "Responsible person"];
const CHANGING_ACTIONS = ["Change details", "Link a record", "Link a person", "Hand over", "Soft delete", "Archive"];

/** The records seed rows of the pack, for a document's page address and title (the earlier files included). */
function seededDocuments(): Array<Record<string, unknown>> {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm: Record<string, unknown> }> };
  return seed.records.map((record) => record.mockSeedForm).filter((form) => form["@srih.entitySet"] === "srih_documents");
}
function seededDocument(documentId: string): { path: string; title: string } {
  const row = seededDocuments().find((form) => form.srih_documentid === documentId);
  if (!row) throw new Error(`The records seed has no document ${documentId}.`);
  return { path: `/documents/${String(row.srih_driveid)}/${String(row.srih_driveitemid)}`, title: String(row.srih_title) };
}

/** The key's page entry of one case for one user; fails when the key has none. */
function pageCase(caseId: string, persona: string): KeyPage {
  const found = keyPages().find((entry) => entry.caseId === caseId && entry.persona === persona);
  if (!found) throw new Error(`The document answer key has no page ${caseId} for ${persona}.`);
  return found;
}

const documentPage = (page: Page): Locator => page.getByTestId("document-page");

async function openPage(page: Page, entry: KeyPage): Promise<Locator> {
  await signInAsSeeded(page, userOf(entry.persona));
  await moveTo(page, seededDocument(entry.documentId).path);
  await expect(documentPage(page)).toBeVisible();
  return documentPage(page);
}

const CASES: ReadonlyArray<[string, string]> = [
  ["DOC-MULTI", "lead"], ["DOC-PERSON-ROLES", "engagerOwner"], ["DOC-LABEL-MISSING", "engagerGeneral"], ["DOC-MINLET-NETWORK", "lead"],
];

test.describe("UI-02 the document page equals the answer key", () => {
  for (const [caseId, persona] of CASES) {
    test(`fr_014 ${caseId} for ${persona}: header, four highlights, labels and counts`, async ({ page }) => {
      const entry = pageCase(caseId, persona);
      const expected = entry.expected;
      const shown = await openPage(page, entry);
      const header = shown.getByTestId("work-highlights");
      await expect(header).toContainText(seededDocument(entry.documentId).title);
      await expect(header.locator(".kind-chip")).toHaveText("Document");
      await expect(header.locator("[data-button='primary']")).toHaveCount(1);
      await expect(header.locator("[data-button='primary']")).toHaveText("Open");
      await expect(header.getByRole("button", { name: "Download" })).toBeVisible();
      const laid = documentLayout().documents.find((document) => document.id === entry.documentId);
      if (laid?.sensitivity === "restricted") await expect(header).toContainText("Ministerial – restricted");

      await expect(shown.getByTestId("highlight-fact").locator("dt")).toHaveText(HIGHLIGHTS);

      const labels = shown.getByTestId("document-labels");
      if (expected.labelState === "not_applied") await expect(labels).toContainText("Label not applied");
      else await expect(labels).toContainText(String(expected.retentionLabel));

      const linkedRecords = (expected.storedWithShown ? 1 : 0) + (expected.linkedRecordIds?.length ?? 0);
      await expect(shown.getByRole("heading", { name: `Linked records (${linkedRecords})` })).toBeVisible();
      await expect(shown.getByTestId("linked-record")).toHaveCount(linkedRecords);
      await expect(shown.getByTestId("linked-record").filter({ hasText: "Stored with" })).toHaveCount(expected.storedWithShown ? 1 : 0);
      const people = expected.linkedPeople?.length ?? 0;
      await expect(shown.getByRole("heading", { name: `Linked people (${people})` })).toBeVisible();
      await expect(shown.getByTestId("linked-person")).toHaveCount(people);
      if (expected.linkedPeople?.some((link) => link.retired)) await expect(shown.getByTestId("linked-person").filter({ hasText: "(retired)" })).not.toHaveCount(0);
    });
  }

  test("fr_015 a file the store no longer has shows M-22 inline and offers no Open", async ({ page }) => {
    const entry = pageCase("DOC-FILE-MISSING", "lead");
    const shown = await openPage(page, entry);
    await expect(shown.getByRole("status").filter({ hasText: "This file can't be found." })).toContainText("Ask the responsible person");
    await expect(shown.getByRole("button", { name: "Open" })).toHaveCount(0);
    await expect(shown.getByTestId("highlight-fact").locator("dt")).toHaveText(HIGHLIGHTS);
  });

  test("fr_016 an Executive sees Open and no action that changes the document", async ({ page }) => {
    const entry = keyPages().find((candidate) => candidate.persona === "execFull" && candidate.expected.status === 200
      && candidate.expected.actions?.includes("open"));
    expect(entry, "the key has a page an Executive may open").toBeDefined();
    const shown = await openPage(page, entry!);
    await expect(shown.getByRole("button", { name: "Open" })).toBeVisible();
    for (const name of CHANGING_ACTIONS) await expect(shown.getByRole("button", { name })).toHaveCount(0);
    await expect(shown.getByRole("link", { name: "Edit in Microsoft 365" })).toHaveCount(0);
  });
});

test.describe("UI-02 each incoming link lands on the page (FR-017)", () => {
  // One entry for each address and result: the page for a user who may open it, the not-found page for any other.
  const entries = [...new Map(keyIncomingLinks().map((entry) => [`${entry.address} ${entry.result}`, entry])).values()];

  for (const entry of entries) {
    test(`fr_017 ${entry.caseId} ${entry.from} as ${entry.persona} gives ${entry.result}`, async ({ page }) => {
      await signInAsSeeded(page, userOf(entry.persona));
      await moveTo(page, entry.address);
      if (entry.result === "page") {
        await expect(documentPage(page)).toBeVisible();
        return;
      }
      const main = page.getByRole("main");
      await expect(main).toContainText(/can't find/i);
      const hiddenText = await main.innerText();
      await moveTo(page, `/documents/b!${randomUUID()}/${randomUUID()}`);
      await expect(main).toContainText(/can't find/i);
      expect(await main.innerText()).toBe(hiddenText);
    });
  }
});
