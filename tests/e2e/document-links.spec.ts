// F-024 T074 (UI-05 A, B and C; FR-009, FR-010, FR-024, NFR-002): the link dialogs in the browser.
// - A "Link a record" on the document page: choose a kind, search the records the user may open, link. The linked
//   record shows with "End link"; the parent ("Stored with") has none, so M-16 cannot be asked for from the screen.
// - B "Link a document" on a record's Documents tab: choose where the document is stored (a kind and a record), then one
//   of that record's documents; the document is then listed on this record's tab.
// - C "Link a person": search people, then a role of the person's side only (active roles only).
// - M-13 and M-15 are real refusals of the backend. M-12 and M-14 cannot be reached from the screen (the searches list
//   only what the user may open, and only roles of the matching side are offered), so the link reply is replaced in the
//   browser with the backend's own refusal for that reason, to prove where the dialog shows it and that it keeps the input.
// - The dialogs keep focus inside while open and give it back to the button that opened them.
// - Under each fault mode of the records mock the dialog shows its message and keeps the input; in duplicate mode the
//   link is made once.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { problemOfDocumentRefusal, type DocumentRefusal } from "../../services/bff/src/api/document-problems";
import { laidDocument, userOf } from "../support/document-doors";
import { moveTo, resetRecords, setRecordsFault, signInAsSeeded, type RecordsFault } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });
test.setTimeout(120_000);
test.afterEach(async ({ request }) => {
  await setRecordsFault(request, "none");
  await resetRecords(request);
});

/** DOC-PERSON-ROLES: Network, General, stored with an interaction, linked to no further record. */
const roles = () => laidDocument("DOC-PERSON-ROLES");
/** DOC-MULTI: Retail-facing, General, already linked to one record of each further kind. */
const multi = () => laidDocument("DOC-MULTI");
const pagePathOf = (caseId: string) => {
  const document = laidDocument(caseId);
  return `/documents/${encodeURIComponent(String(document.driveId))}/${encodeURIComponent(String(document.driveItemId))}`;
};

async function openDocument(page: Page, caseId: string): Promise<Locator> {
  await signInAsSeeded(page, userOf("lead"));
  await moveTo(page, pagePathOf(caseId));
  const view = page.getByTestId("document-page");
  await expect(view).toBeVisible();
  return view;
}

/** Opens "Link a record", chooses the kind and searches for the words, then chooses the first match. */
async function chooseRecord(page: Page, kind: string, words: string): Promise<Locator> {
  await page.getByRole("button", { name: "Link a record" }).click();
  const dialog = page.getByTestId("link-record-dialog");
  await dialog.getByLabel("Kind of record").selectOption({ label: kind });
  await dialog.getByLabel(`Search ${kind.toLowerCase()}s`).fill(words);
  await dialog.getByRole("button", { name: "Search" }).click();
  await dialog.getByRole("option", { name: new RegExp(words) }).first().click();
  return dialog;
}

const linkedRecords = (page: Page) => page.getByTestId("document-linked-records");
const linkedPeople = (page: Page) => page.getByTestId("document-linked-people");

test.describe("UI-05 A Link a record", () => {
  test("fr_009 a risk is linked and its link ends; the parent has no End link", async ({ page }) => {
    await openDocument(page, "DOC-PERSON-ROLES");
    await expect(linkedRecords(page).getByTestId("linked-record").filter({ hasText: "Stored with" }).getByRole("button", { name: /End link/ })).toHaveCount(0);
    const dialog = await chooseRecord(page, "Risk", "Synthetic risk NET-G");
    await dialog.getByRole("button", { name: "Link record" }).click();
    await expect(dialog).toHaveCount(0);
    const row = linkedRecords(page).getByTestId("linked-record").filter({ hasText: "Synthetic risk NET-G" });
    await expect(row).toHaveCount(1);
    await row.getByRole("button", { name: /End link/ }).click();
    await expect(linkedRecords(page).getByTestId("linked-record").filter({ hasText: "Synthetic risk NET-G" })).toHaveCount(0);
  });

  test("fr_009 M-13 and M-15 are shown in the dialog and the choice is kept", async ({ page }) => {
    await openDocument(page, "DOC-MULTI");
    let dialog = await chooseRecord(page, "Issue", "Synthetic issue NET-G");
    await dialog.getByRole("button", { name: "Link record" }).click();
    await expect(dialog.getByRole("alert")).toContainText(String(problemOfDocumentRefusal("different_access_level").detail));
    await expect(dialog.getByRole("option", { name: /\(chosen\)/ })).toHaveCount(1);
    await expect(dialog.getByRole("alert")).not.toContainText(/scope/i);
    await dialog.getByRole("button", { name: "Cancel" }).click();

    dialog = await chooseRecord(page, "Issue", "Synthetic issue RET-G");
    await dialog.getByRole("button", { name: "Link record" }).click();
    await expect(dialog.getByRole("alert")).toContainText(String(problemOfDocumentRefusal("already_linked").detail));
    await expect(dialog.getByRole("option", { name: /\(chosen\)/ })).toHaveCount(1);
  });

  test("fr_012 M-12: the backend's record_not_found is shown and the choice is kept", async ({ page }) => {
    await replayRefusal(page, "/record-links", "record_not_found", "recordId");
    await openDocument(page, "DOC-PERSON-ROLES");
    const dialog = await chooseRecord(page, "Risk", "Synthetic risk NET-G");
    await dialog.getByRole("button", { name: "Link record" }).click();
    await expect(dialog.getByRole("alert")).toContainText(String(problemOfDocumentRefusal("record_not_found").detail));
    await expect(dialog.getByRole("option", { name: /\(chosen\)/ })).toHaveCount(1);
  });

  test("nfr_ux focus stays in the dialog and returns to Link a record on close", async ({ page }) => {
    await openDocument(page, "DOC-PERSON-ROLES");
    const opener = page.getByRole("button", { name: "Link a record" });
    await opener.click();
    const dialog = page.getByTestId("link-record-dialog");
    // The shared card is the browser's own modal dialog: the page behind is inert, so Tab never reaches a page control.
    // After the last control the browser may move focus to its own toolbar, where the document has no focused element.
    let insideOnce = false;
    for (let press = 0; press < 12; press += 1) {
      await page.keyboard.press("Tab");
      const where = await dialog.evaluate((box) => (box.contains(document.activeElement) ? "inside" : document.activeElement === document.body || document.activeElement === null ? "browser" : "page"));
      expect(where).not.toBe("page");
      insideOnce ||= where === "inside";
    }
    expect(insideOnce).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
});

test.describe("UI-05 C Link a person", () => {
  test("fr_010 a person in a role of their side is linked and the link ends", async ({ page }) => {
    await openDocument(page, "DOC-PERSON-ROLES");
    await page.getByRole("button", { name: "Link a person" }).click();
    const dialog = page.getByTestId("link-person-dialog");
    await dialog.getByLabel("Search people").fill("ContactNETG");
    await dialog.getByRole("button", { name: "Search" }).click();
    await dialog.getByRole("option", { name: /ContactNETG/ }).first().click();
    const offered = await dialog.getByLabel("Role").locator("option").allTextContents();
    expect(offered).toContain("Owner");
    expect(offered).not.toContain("Distributor");
    expect(offered).not.toContain("Former Liaison");
    await dialog.getByLabel("Role").selectOption({ label: "Owner" });
    await dialog.getByRole("button", { name: "Link person" }).click();
    await expect(dialog).toHaveCount(0);
    const row = linkedPeople(page).getByTestId("linked-person").filter({ hasText: "Owner" });
    await expect(row).toHaveCount(1);
    await row.getByRole("button", { name: /End link/ }).click();
    await expect(linkedPeople(page).getByTestId("linked-person").filter({ hasText: "Owner" })).toHaveCount(0);
  });

  test("fs_dm_04 M-14: the backend's wrong_side_role is shown and the choice is kept", async ({ page }) => {
    await replayRefusal(page, "/people", "wrong_side_role", "roleId");
    await openDocument(page, "DOC-PERSON-ROLES");
    await page.getByRole("button", { name: "Link a person" }).click();
    const dialog = page.getByTestId("link-person-dialog");
    await dialog.getByLabel("Search people").fill("ContactNETG");
    await dialog.getByRole("button", { name: "Search" }).click();
    await dialog.getByRole("option", { name: /ContactNETG/ }).first().click();
    await dialog.getByLabel("Role").selectOption({ label: "Owner" });
    await dialog.getByRole("button", { name: "Link person" }).click();
    await expect(dialog.getByRole("alert")).toContainText(String(problemOfDocumentRefusal("wrong_side_role").detail));
    await expect(dialog.getByLabel("Role")).toHaveValue(/./);
  });
});

test.describe("UI-05 B Link a document from a record's Documents tab", () => {
  test("fr_009 a document stored with an interaction is linked to a risk and listed on the risk's tab", async ({ page }) => {
    await signInAsSeeded(page, userOf("lead"));
    await moveTo(page, "/risks/5eed0009-0000-4000-8000-000000000001");
    const tab = page.getByTestId("documents-tab");
    await expect(tab.getByTestId("documents-loading")).toHaveCount(0);
    await tab.getByRole("button", { name: "Link a document" }).click();
    const dialog = page.getByTestId("link-document-dialog");
    await dialog.getByLabel("Kind of record").selectOption({ label: "Interaction" });
    await dialog.getByLabel("Search interactions").fill("Synthetic meeting NET-G");
    await dialog.getByRole("button", { name: "Search" }).click();
    await dialog.getByRole("option", { name: /Synthetic meeting NET-G/ }).first().click();
    await dialog.getByLabel("Document").selectOption({ label: roles().title });
    await dialog.getByRole("button", { name: "Link document" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(tab.getByText(roles().title, { exact: true })).toHaveCount(1);
  });
});

test.describe("UI-05 the records store faulted while linking", () => {
  for (const mode of ["down", "slow", "throttled", "bad_data"] as const satisfies readonly RecordsFault[]) {
    test(`fr_024 ${mode}: the dialog shows its message and keeps the choice`, async ({ page, request }) => {
      await openDocument(page, "DOC-PERSON-ROLES");
      const dialog = await chooseRecord(page, "Risk", "Synthetic risk NET-G");
      await setRecordsFault(request, mode);
      await dialog.getByRole("button", { name: "Link record" }).click();
      await expect(dialog.getByRole("alert")).toBeVisible({ timeout: 90_000 });
      await expect(dialog.getByRole("option", { name: /\(chosen\)/ })).toHaveCount(1);
      await expect(dialog.getByLabel("Kind of record")).toHaveValue("risk");
    });
  }

  test("sim_mck_05 duplicate: the link is made once", async ({ page, request }) => {
    await openDocument(page, "DOC-PERSON-ROLES");
    const dialog = await chooseRecord(page, "Risk", "Synthetic risk NET-G");
    await setRecordsFault(request, "duplicate");
    await dialog.getByRole("button", { name: "Link record" }).click();
    await expect(dialog).toHaveCount(0, { timeout: 60_000 });
    await setRecordsFault(request, "none");
    await page.reload();
    await expect(linkedRecords(page).getByTestId("linked-record").filter({ hasText: "Synthetic risk NET-G" })).toHaveCount(1);
  });
});

/** Replaces the link reply in the browser with the backend's own refusal for a reason the screen cannot reach. */
async function replayRefusal(page: Page, tail: string, reason: DocumentRefusal, field: string): Promise<void> {
  const problem = problemOfDocumentRefusal(reason, { field });
  await page.route(`**/api/v1/documents/*/*${tail}`, (route) => (route.request().method() !== "POST" ? route.fallback() : route.fulfill({
    status: 400, contentType: "application/problem+json",
    body: JSON.stringify({ type: "urn:srih:problem:bad_request", title: "The request could not be understood.", status: 400, ...problem, requestId: "00000000-0000-4000-8000-000000000000" }),
  })));
}

// DOC-MULTI's links are named here so a change of the pack shows up as a failing case, not a silent skip.
test("fr_009 the pack still holds DOC-MULTI with links of every further kind", () => {
  expect(multi().recordLinks.map((link) => link.kind).sort()).toEqual(["commitment", "interaction", "issue", "organisation", "position", "risk"]);
});
