// F-024 T098 (FR-026, FR-023; design/design-system.md §8, §9, §12.1, §12.4): browser checks for the defects the picture
// review found (evidence/defects.md). Each check failed before its fix.
// - D1 The document page's header holds only Open and Download (and "Edit in Microsoft 365"); the changing actions sit in
//   an action bar below it (contracts/document-screens-ui.md UI-02 "Action bar"), so the four facts keep one row.
// - D2 Details and Labels show each name and its value side by side, as the other record pages do.
// - D3 A Documents tab row shows the title over a muted second line (the §8 list row), not both on one line.
// - D4 The date filters put their label above the box, as the other filters do.
// - D5 The Labels section offers "Try the label again" to a user who may update (UI-02 Labels), and says M-25 when the
//   label still is not applied.
// - D6 The link dialogs have a heading for a title and end with Cancel then the main action (§12.4).
// - D7 A tab with no documents shows the designed empty note inside the card.
// - D8 On a phone a tab row gives its title the width of the row, not a narrow column beside the marks.
// - D9 On a phone a linked person's role chip and "End link" keep their words on one line.
// - D10 The page's own messages (a missing file, an archived document, the words after an upload) sit in the shared
//   callout, as the other screens set a note apart (design-system.md 12.5), not as a bare line between the cards.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { recordPathOf } from "../../apps/web/src/features/register/register-paths";
import { keyTabs, laidDocument, userOf } from "../support/document-doors";
import { moveTo, resetRecords, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });
test.afterEach(async ({ request }) => { await resetRecords(request); });

const pagePathOf = (caseId: string) => {
  const document = laidDocument(caseId);
  return `/documents/${encodeURIComponent(String(document.driveId))}/${encodeURIComponent(String(document.driveItemId))}`;
};
const interactionPathOf = (caseId: string) => `/interactions/${laidDocument(caseId).parent.id}`;

async function openAs(page: Page, persona: string, path: string): Promise<void> {
  await signInAsSeeded(page, userOf(persona));
  await moveTo(page, path);
}
async function documentPage(page: Page): Promise<Locator> {
  const view = page.getByTestId("document-page");
  await expect(view.getByTestId("work-highlights")).toBeVisible();
  return view;
}
async function documentsTab(page: Page): Promise<Locator> {
  const tab = page.getByTestId("documents-tab");
  await expect(tab).toBeVisible();
  await expect(tab.getByTestId("documents-loading")).toHaveCount(0);
  return tab;
}

/** The top edge of an element on the screen, in pixels. */
const topOf = async (locator: Locator) => (await locator.boundingBox())!.y;
const bottomOf = async (locator: Locator) => { const box = (await locator.boundingBox())!; return box.y + box.height; };

test("D1 the header holds Open and Download only, the changing actions sit below it, and the facts keep one row", async ({ page }) => {
  await openAs(page, "lead", pagePathOf("DOC-PERSON-ROLES"));
  const view = await documentPage(page);
  const header = view.getByTestId("work-highlights");
  await expect(header.getByRole("button")).toHaveText(["Open", "Download"]);
  const bar = view.getByTestId("document-actions");
  for (const name of ["Change details", "Link a record", "Link a person", "Hand over", "Soft delete"]) {
    await expect(bar.getByRole("button", { name, exact: true })).toBeVisible();
  }
  const tops = await Promise.all((await header.getByTestId("highlight-fact").all()).map(topOf));
  expect(new Set(tops).size, "the four facts share one row").toBe(1);
  // The bar keeps the same space from the header card that the cards keep from each other.
  const gapAbove = await topOf(bar) - await bottomOf(header);
  const gapBelow = await topOf(view.getByTestId("document-details")) - await bottomOf(bar);
  expect(gapAbove, "space between the header and the action bar").toBeGreaterThanOrEqual(gapBelow - 1);
});

test("D2 Details and Labels show each name beside its value", async ({ page }) => {
  await openAs(page, "lead", pagePathOf("DOC-PERSON-ROLES"));
  const view = await documentPage(page);
  for (const section of ["document-details", "document-labels"]) {
    const list = view.getByTestId(section).locator("dl");
    const name = list.locator("dt").first();
    const value = list.locator("dd").first();
    expect(Math.abs(await topOf(name) - await topOf(value)), `${section}: name and value on one line`).toBeLessThanOrEqual(4);
  }
});

test("D3 a tab row shows its title over the muted second line", async ({ page }) => {
  await openAs(page, "lead", interactionPathOf("DOC-PERSON-ROLES"));
  const row = (await documentsTab(page)).getByTestId("document-row").first();
  expect(await topOf(row.locator(".list-row-secondary"))).toBeGreaterThanOrEqual(await bottomOf(row.locator(".list-row-title")) - 1);
});

test("D4 the date filters put their label above the box", async ({ page }) => {
  await openAs(page, "lead", interactionPathOf("DOC-PERSON-ROLES"));
  const tab = await documentsTab(page);
  for (const label of ["Document date from", "Document date to"]) {
    const box = tab.getByLabel(label, { exact: true });
    const words = tab.locator("label").filter({ hasText: label });
    expect(await topOf(box), `${label}: the box is under its label`).toBeGreaterThanOrEqual(await bottomOf(words) - 1);
  }
});

test.describe("D5 Try the label again", () => {
  test("a user who may update sees it, and is told when the label still is not applied", async ({ page }) => {
    await openAs(page, "lead", pagePathOf("DOC-LABEL-MISSING"));
    const labels = (await documentPage(page)).getByTestId("document-labels");
    await labels.getByRole("button", { name: "Try the label again" }).click();
    // In simulation the labels mock holds no row for this file, so the retry answers label_not_applied (implementation-notes, DOCM-001).
    await expect(labels.getByRole("alert")).toContainText("The label still wasn't applied. Try again later.");
  });

  test("a user who may only read does not see it", async ({ page }) => {
    await openAs(page, "engagerGeneral", pagePathOf("DOC-LABEL-MISSING"));
    const labels = (await documentPage(page)).getByTestId("document-labels");
    await expect(labels).toContainText("Label not applied");
    await expect(labels.getByRole("button", { name: "Try the label again" })).toHaveCount(0);
  });
});

test("D6 each link dialog has a heading and ends with Cancel then the main action", async ({ page }) => {
  const dialogs: ReadonlyArray<{ path: string; opener: string; testId: string; confirm: string }> = [
    { path: pagePathOf("DOC-PERSON-ROLES"), opener: "Link a record", testId: "link-record-dialog", confirm: "Link record" },
    { path: pagePathOf("DOC-PERSON-ROLES"), opener: "Link a person", testId: "link-person-dialog", confirm: "Link person" },
    { path: interactionPathOf("DOC-PERSON-ROLES"), opener: "Link a document", testId: "link-document-dialog", confirm: "Link document" },
  ];
  await signInAsSeeded(page, userOf("lead"));
  for (const dialog of dialogs) {
    await moveTo(page, dialog.path);
    await page.getByRole("button", { name: dialog.opener, exact: true }).click();
    const shown = page.getByTestId(dialog.testId);
    await expect(shown.getByRole("heading", { name: dialog.opener })).toBeVisible();
    const buttons = await shown.getByRole("button").allInnerTexts();
    expect(buttons.slice(-2), dialog.opener).toEqual(["Cancel", dialog.confirm]);
    await shown.getByRole("button", { name: "Cancel" }).click();
    await expect(shown).toHaveCount(0);
  }
});

test("D10 the page says a missing file or an archived document in a callout, not a bare line", async ({ page }) => {
  await openAs(page, "lead", pagePathOf("DOC-FILE-MISSING"));
  const missing = (await documentPage(page)).getByRole("note").filter({ hasText: "This file can't be found." });
  await expect(missing).toHaveClass(/callout-amber/);
  await moveTo(page, pagePathOf("DOC-ARCHIVED"));
  const archived = (await documentPage(page)).getByRole("note").filter({ hasText: "This document is archived" });
  await expect(archived).toHaveClass(/callout-info/);
});

test("D7 a tab with no documents shows the designed empty note", async ({ page }) => {
  const empty = keyTabs().find((entry) => entry.record.table === "organisation" && entry.expected.status === 200
    && Object.keys(entry.filter).length === 0 && (entry.expected.documentIds?.length ?? 0) === 0);
  expect(empty, "the key has an organisation with no documents").toBeDefined();
  await openAs(page, empty!.persona, recordPathOf("organisation", empty!.record.recordId));
  await page.getByRole("tab", { name: "Documents" }).click();
  const tab = await documentsTab(page);
  await expect(tab.locator(".empty-note")).toContainText("No documents yet.");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("D8 a tab row gives its title the width of the row", async ({ page }) => {
    await openAs(page, "lead", interactionPathOf("DOC-PERSON-ROLES"));
    const row = (await documentsTab(page)).getByTestId("document-row").first();
    const rowWidth = (await row.boundingBox())!.width;
    const titleWidth = (await row.locator(".list-row-text").boundingBox())!.width;
    expect(titleWidth, "the title takes most of the row").toBeGreaterThanOrEqual(rowWidth * 0.9);
  });

  test("D9 a linked person's role chip and End link keep their words on one line", async ({ page }) => {
    await openAs(page, "lead", pagePathOf("DOC-PERSON-ROLES"));
    const view = await documentPage(page);
    const oneLine = (await view.getByRole("button", { name: "Download", exact: true }).boundingBox())!.height;
    const people = view.getByTestId("linked-person");
    for (const person of await people.all()) {
      expect((await person.getByRole("button", { name: /End link/ }).boundingBox())!.height, "End link is one line").toBeLessThanOrEqual(oneLine + 1);
    }
    const chipHeights = await Promise.all((await people.locator(".chip").all()).map(async (chip) => (await chip.boundingBox())!.height));
    expect(new Set(chipHeights).size, "every role chip is one line").toBe(1);
  });
});
