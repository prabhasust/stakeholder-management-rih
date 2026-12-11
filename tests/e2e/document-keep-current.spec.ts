// F-024 T092 (UI-06, UI-07 and the History section of UI-02; FR-018, FR-019, FR-020, FR-021, FR-024, NFR-002): keeping a
// document current in the browser.
// - "Hand over" opens F-014's hub-user picker. Choosing a person who may hold the document hands it over; choosing one
//   who may not shows M-17, keeps the choice and keeps the earlier person.
// - "Soft delete" (S&E Lead) and "Archive" (Data Steward) each ask first, with the words "This keeps the document's
//   links, labels and history. The file stays in the document store." Afterwards the page says M-18 and offers no change.
// - M-18 in a dialog is real: the document is removed elsewhere while the dialog is open. M-19 cannot be caused: the hub
//   builds no moving state for the pilot (owner decision of 10 Dec on FR-020), so the dialog reply and the page read are
//   replaced in the browser with the backend's own refusal body and the contract's moving view.
// - History: newest first; each entry says what changed, who, when, and the earlier and new values.
// - Under each fault mode of the records mock each dialog shows its message and keeps its input; in duplicate mode the
//   change is made once.
import { randomUUID } from "node:crypto";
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

/** Network, Sensitive; the lead is responsible for it. */
const HANDED_OVER = "DOC-HANDED-OVER";
/** Network, General, with links and labels: the lead may soft delete it and the steward may archive it. */
const REMOVABLE = "DOC-PERSON-ROLES";
/** The internal person paired with a Network hub user who may hold a Network document (data/synthetic hub records). */
const MAY_HOLD = "Synth InternalNET";
/** The internal person paired with a Retail-facing hub user, who may not open a Network document. */
const MAY_NOT_HOLD = "Synth InternalRET";
const KEEPS_WORDS = "This keeps the document's links, labels and history. The file stays in the document store.";
const M17 = "That person can't be responsible for this document. Choose someone who can open and update it.";
const M18 = "This document is archived, so it can't be changed.";
const M19 = "This document is being moved. Try again in a few minutes.";

const pagePathOf = (caseId: string) => {
  const document = laidDocument(caseId);
  return `/documents/${encodeURIComponent(String(document.driveId))}/${encodeURIComponent(String(document.driveItemId))}`;
};

async function openDocument(page: Page, persona: string, caseId: string): Promise<Locator> {
  await signInAsSeeded(page, userOf(persona));
  await moveTo(page, pagePathOf(caseId));
  const view = page.getByTestId("document-page");
  // The first page of a run also loads the page code, which can take longer than the usual 5 s.
  await expect(view).toBeVisible({ timeout: 30_000 });
  return view;
}

const responsibleFact = (view: Locator) => view.getByTestId("highlight-fact").filter({ hasText: "Responsible person" });
const historyEntries = (view: Locator) => view.getByTestId("document-history").getByTestId("history-entry");

/** Opens the hand-over picker and chooses a person; the picker is returned with the choice made. */
async function chooseIn(page: Page, name: string): Promise<Locator> {
  await page.getByRole("button", { name: "Hand over" }).click();
  const picker = page.getByTestId("owner-picker");
  await picker.getByRole("option").first().waitFor();
  await picker.getByRole("option", { name: new RegExp(name) }).click();
  return picker;
}

async function openRemoval(page: Page, action: "Soft delete" | "Archive"): Promise<Locator> {
  await page.getByRole("button", { name: action, exact: true }).click();
  const dialog = page.getByTestId("removal-dialog");
  await expect(dialog).toBeVisible();
  return dialog;
}

/** Just before the dialog's write reaches the backend, the lead soft deletes the document elsewhere (as a second tab would). */
async function removeElsewhereFirst(page: Page, write: RegExp): Promise<void> {
  await page.route(write, async (route) => {
    const removalAddress = route.request().url().replace(/\/(responsible-person|removal)$/, "/removal");
    const first = await route.fetch({
      url: removalAddress, method: "POST", postData: JSON.stringify({ kind: "soft-deleted" }),
      headers: { ...route.request().headers(), "content-type": "application/json", "idempotency-key": randomUUID() },
    });
    expect(first.status()).toBe(200);
    await route.continue();
  });
}

/** Replaces a write reply in the browser with the backend's own refusal for a reason the screen cannot reach. */
async function replayRefusal(page: Page, write: RegExp, reason: DocumentRefusal): Promise<void> {
  const problem = problemOfDocumentRefusal(reason);
  await page.route(write, (route) => route.fulfill({
    status: 400, contentType: "application/problem+json",
    body: JSON.stringify({ type: "urn:srih:problem:bad_request", title: "The request could not be understood.", status: 400, ...problem, requestId: "00000000-0000-4000-8000-000000000000" }),
  }));
}

const HAND_OVER_WRITE = /\/api\/v1\/documents\/[^/]+\/[^/]+\/responsible-person$/;
const REMOVAL_WRITE = /\/api\/v1\/documents\/[^/]+\/[^/]+\/removal$/;

test.describe("UI-06 hand over", () => {
  test("fr_018 choosing a person who may hold it hands the document over", async ({ page }) => {
    const view = await openDocument(page, "lead", HANDED_OVER);
    const picker = await chooseIn(page, MAY_HOLD);
    await picker.getByRole("button", { name: "Save", exact: true }).click();
    await expect(picker).toHaveCount(0);
    await expect(responsibleFact(view)).toContainText(MAY_HOLD);
  });

  test("fr_018 a person who may not hold it gets M-17; the choice and the earlier person are kept", async ({ page }) => {
    const view = await openDocument(page, "lead", HANDED_OVER);
    const before = await responsibleFact(view).textContent();
    const picker = await chooseIn(page, MAY_NOT_HOLD);
    await picker.getByRole("button", { name: "Save", exact: true }).click();
    await expect(picker.getByRole("alert")).toContainText(M17);
    await expect(picker.getByRole("option", { name: new RegExp(MAY_NOT_HOLD) })).toHaveAttribute("aria-selected", "true");
    await picker.getByRole("button", { name: "Cancel" }).click();
    await expect(responsibleFact(view)).toHaveText(before!);
  });

  test("fr_019 a document removed elsewhere while the picker is open gives M-18", async ({ page }) => {
    await openDocument(page, "lead", HANDED_OVER);
    const picker = await chooseIn(page, MAY_HOLD);
    await removeElsewhereFirst(page, HAND_OVER_WRITE);
    await picker.getByRole("button", { name: "Save", exact: true }).click();
    await expect(picker.getByRole("alert")).toContainText(M18);
    await expect(picker.getByRole("option", { name: new RegExp(MAY_HOLD) })).toHaveAttribute("aria-selected", "true");
  });

  test("fr_020 a document being moved gives M-19 in the picker", async ({ page }) => {
    await openDocument(page, "lead", HANDED_OVER);
    const picker = await chooseIn(page, MAY_HOLD);
    await replayRefusal(page, HAND_OVER_WRITE, "document_moving");
    await picker.getByRole("button", { name: "Save", exact: true }).click();
    await expect(picker.getByRole("alert")).toContainText(M19);
  });
});

test.describe("UI-07 soft delete and archive", () => {
  for (const { persona, action, other } of [
    { persona: "lead", action: "Soft delete", other: "Archive" },
    { persona: "steward", action: "Archive", other: "Soft delete" },
  ] as const) {
    test(`fr_019 ${persona}: ${action} asks first, keeps everything, and the page then says M-18`, async ({ page }) => {
      const view = await openDocument(page, persona, REMOVABLE);
      await expect(view.getByRole("button", { name: other, exact: true })).toHaveCount(0);
      const dialog = await openRemoval(page, action);
      await expect(dialog).toContainText(KEEPS_WORDS);
      await dialog.getByRole("button", { name: action, exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(view).toContainText(M18);
      for (const name of ["Change details", "Hand over", "Soft delete", "Archive", "Link a record"]) {
        await expect(view.getByRole("button", { name, exact: true })).toHaveCount(0);
      }
      await expect(historyEntries(view).first()).toContainText(action === "Archive" ? "Archived" : "Soft deleted");
    });
  }

  test("fr_019 a document removed elsewhere while the dialog is open gives M-18 in the dialog", async ({ page }) => {
    await openDocument(page, "lead", REMOVABLE);
    const dialog = await openRemoval(page, "Soft delete");
    await removeElsewhereFirst(page, REMOVAL_WRITE);
    await dialog.getByRole("button", { name: "Soft delete", exact: true }).click();
    await expect(dialog.getByRole("alert")).toContainText(M18);
  });

  test("fr_020 a document being moved gives M-19 in the dialog", async ({ page }) => {
    await openDocument(page, "lead", REMOVABLE);
    const dialog = await openRemoval(page, "Soft delete");
    await replayRefusal(page, REMOVAL_WRITE, "document_moving");
    await dialog.getByRole("button", { name: "Soft delete", exact: true }).click();
    await expect(dialog.getByRole("alert")).toContainText(M19);
  });

  test("fr_020 a page being moved shows only M-19 and a way back", async ({ page }) => {
    const document = laidDocument(REMOVABLE);
    await page.route("**/api/v1/documents/*/*", (route) => (route.request().method() !== "GET" ? route.fallback()
      : route.fulfill({ status: 200, contentType: "application/json", json: { id: document.id, state: "moving" } })));
    const view = await openDocument(page, "lead", REMOVABLE);
    await expect(view).toContainText(M19);
    await expect(view.getByRole("link", { name: "Back" })).toBeVisible();
    await expect(view.getByRole("button")).toHaveCount(0);
  });
});

test.describe("UI-02 History section", () => {
  test("fr_021 newest first, with what changed, who, when, and the earlier and new values", async ({ page }) => {
    const view = await openDocument(page, "lead", HANDED_OVER);
    const leadName = (await responsibleFact(view).textContent())!.replace("Responsible person", "").trim();
    const oldTitle = laidDocument(HANDED_OVER).title;
    await page.getByRole("button", { name: "Change details" }).click();
    const change = page.getByTestId("change-details-dialog");
    await change.getByLabel("Title").fill("History title");
    await change.getByRole("button", { name: "Save" }).click();
    await expect(change).toHaveCount(0);
    const picker = await chooseIn(page, MAY_HOLD);
    await picker.getByRole("button", { name: "Save", exact: true }).click();
    await expect(picker).toHaveCount(0);

    const handOver = historyEntries(view).nth(0);
    await expect(handOver).toContainText("Responsible person changed");
    await expect(handOver).toContainText(`Earlier: ${leadName}`);
    await expect(handOver).toContainText(`New: ${MAY_HOLD}`);
    await expect(handOver).toContainText(leadName);
    // When, as a date in words (Canberra time).
    await expect(handOver).toContainText(/\d{1,2} [A-Z][a-z]{2} \d{4}/);
    const titleChange = historyEntries(view).nth(1);
    await expect(titleChange).toContainText("Title changed");
    await expect(titleChange).toContainText(`Earlier: ${oldTitle}`);
    await expect(titleChange).toContainText("New: History title");
  });
});

test.describe("UI-06 and UI-07 the records store faulted while saving", () => {
  for (const mode of ["down", "slow", "throttled", "bad_data"] as const satisfies readonly RecordsFault[]) {
    test(`fr_024 ${mode}: the hand-over picker shows its message and keeps the choice`, async ({ page, request }) => {
      await openDocument(page, "lead", HANDED_OVER);
      const picker = await chooseIn(page, MAY_HOLD);
      await setRecordsFault(request, mode);
      await picker.getByRole("button", { name: "Save", exact: true }).click();
      await expect(picker.getByRole("alert")).toBeVisible({ timeout: 90_000 });
      await expect(picker.getByRole("option", { name: new RegExp(MAY_HOLD) })).toHaveAttribute("aria-selected", "true");
    });

    test(`fr_024 ${mode}: the removal dialog shows its message and stays open`, async ({ page, request }) => {
      await openDocument(page, "lead", REMOVABLE);
      const dialog = await openRemoval(page, "Soft delete");
      await setRecordsFault(request, mode);
      await dialog.getByRole("button", { name: "Soft delete", exact: true }).click();
      await expect(dialog.getByRole("alert")).toBeVisible({ timeout: 90_000 });
      await expect(dialog.getByRole("button", { name: "Soft delete", exact: true })).toBeVisible();
    });
  }

  test("fr_024 duplicate: the document is handed over once", async ({ page, request }) => {
    const view = await openDocument(page, "lead", HANDED_OVER);
    // The seeded history has entries; it is counted once it has been read.
    await expect(historyEntries(view).first()).toBeVisible();
    const before = await historyEntries(view).count();
    const picker = await chooseIn(page, MAY_HOLD);
    await setRecordsFault(request, "duplicate");
    await picker.getByRole("button", { name: "Save", exact: true }).click();
    await expect(picker).toHaveCount(0, { timeout: 60_000 });
    await setRecordsFault(request, "none");
    await page.reload();
    await expect(responsibleFact(view)).toContainText(MAY_HOLD);
    await expect(historyEntries(view)).toHaveCount(before + 1);
  });

  test("fr_024 duplicate: the document is soft deleted once", async ({ page, request }) => {
    const view = await openDocument(page, "lead", REMOVABLE);
    const dialog = await openRemoval(page, "Soft delete");
    await setRecordsFault(request, "duplicate");
    await dialog.getByRole("button", { name: "Soft delete", exact: true }).click();
    await expect(dialog).toHaveCount(0, { timeout: 60_000 });
    await setRecordsFault(request, "none");
    await page.reload();
    await expect(view).toContainText(M18);
    await expect(historyEntries(view).filter({ hasText: "Soft deleted" })).toHaveCount(1);
  });
});
