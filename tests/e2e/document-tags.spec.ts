// F-024 T081 (UI-04; FR-007, FR-018, FR-024, NFR-002): the "Change details" dialog in the browser.
// - The dialog offers the active document types, plus the type the document holds marked "(retired)" when it is no
//   longer in use; the held topics show as chips, a retired one marked "(retired)"; only active topics can be added.
// - Save sends only the fields that changed, with If-Match set to the version the page was read at.
// - M-08 and M-09 are refusals the dialog cannot cause (it offers list values only), and M-18 cannot be asked for (a
//   removed document offers no "Change details"); so the change reply is replaced in the browser with the backend's own
//   refusal for that reason, to prove where the dialog shows it and that it keeps the input.
// - A change saved first elsewhere on the same version gives F-013 conflict words (a real 412), and the input is kept.
// - Under each fault mode of the records mock the dialog shows its message and keeps the input; in duplicate mode the
//   change is saved once.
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

/** F-013's words for a stale If-Match (412), used unchanged. */
const CONFLICT_WORDS = "Someone changed this first. Nothing was changed.";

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

async function openChangeDialog(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Change details" }).click();
  const dialog = page.getByTestId("change-details-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Document type")).toBeEnabled();
  return dialog;
}

/** Replaces the change reply in the browser with the backend's own refusal for a reason the screen cannot reach. */
async function replayRefusal(page: Page, reason: DocumentRefusal, field: string): Promise<void> {
  const problem = problemOfDocumentRefusal(reason, { field });
  await page.route("**/api/v1/documents/*/*", (route) => (route.request().method() !== "PATCH" ? route.fallback() : route.fulfill({
    status: 400, contentType: "application/problem+json",
    body: JSON.stringify({ type: "urn:srih:problem:bad_request", title: "The request could not be understood.", status: 400, ...problem, requestId: "00000000-0000-4000-8000-000000000000" }),
  })));
}

test.describe("UI-04 what the dialog offers", () => {
  test("fr_007 active types plus the held retired type, marked (retired)", async ({ page }) => {
    await openDocument(page, "DOC-TYPE-RETIRED");
    const dialog = await openChangeDialog(page);
    const type = dialog.getByLabel("Document type");
    await expect(type).toHaveValue("internal-memo");
    const options = await type.locator("option").allTextContents();
    expect(options.filter((option) => option.includes("(retired)"))).toEqual(["Internal memo (retired)"]);
    expect(options).toContain("Formal letter");
    await expect(dialog.getByLabel("Title")).toHaveValue(laidDocument("DOC-TYPE-RETIRED").title);
  });

  test("fr_007 held topics are chips, the retired one marked; only active topics can be added", async ({ page }) => {
    await openDocument(page, "DOC-TOPICS-MIXED");
    const dialog = await openChangeDialog(page);
    const topics = dialog.getByTestId("change-topics");
    await expect(topics.getByRole("button", { name: /^Remove / })).toHaveCount(3);
    await expect(topics.getByText(/\(retired\)/)).toHaveCount(1);
    // Every topic offered to add is in use: the only retired one is the one the document already holds.
    await expect(topics.getByRole("button", { name: /^Add .*\(retired\)/ })).toHaveCount(0);
  });
});

test.describe("UI-04 saving", () => {
  test("fr_018 save sends only the changed field with If-Match, and the page shows the change", async ({ page }) => {
    const view = await openDocument(page, "DOC-TYPE-BRIEFING-NOTE");
    const dialog = await openChangeDialog(page);
    await dialog.getByLabel("Title").fill("Briefing note with a changed title");
    const [request] = await Promise.all([
      page.waitForRequest((sent) => sent.method() === "PATCH" && sent.url().includes("/api/v1/documents/")),
      dialog.getByRole("button", { name: "Save" }).click(),
    ]);
    expect(request.postDataJSON()).toEqual({ title: "Briefing note with a changed title" });
    expect(request.headers()["if-match"]).toMatch(/^\S+$/);
    await expect(dialog).toHaveCount(0);
    await expect(view.getByTestId("document-details")).toContainText("Briefing note with a changed title");
  });

  test("fr_018 a change saved first elsewhere gives the conflict words, and the input is kept", async ({ page }) => {
    await openDocument(page, "DOC-TYPE-BRIEFING-NOTE");
    const dialog = await openChangeDialog(page);
    // Just before the dialog's save reaches the backend, another change on the same version is saved first (as a second
    // tab would), so the backend itself answers the dialog's change with 412.
    await page.route("**/api/v1/documents/*/*", async (route) => {
      if (route.request().method() !== "PATCH") return route.fallback();
      const first = await route.fetch({
        postData: JSON.stringify({ title: "Changed elsewhere first" }),
        headers: { ...route.request().headers(), "idempotency-key": randomUUID() },
      });
      expect(first.status()).toBe(200);
      await route.continue();
    });
    await dialog.getByLabel("Title").fill("Changed in this tab");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog.getByRole("alert")).toContainText(CONFLICT_WORDS);
    await expect(dialog.getByLabel("Title")).toHaveValue("Changed in this tab");
  });
});

test.describe("UI-04 refusals the dialog shows", () => {
  const cases: Array<{ reason: DocumentRefusal; field: string; label: string }> = [
    { reason: "not_on_list", field: "documentType", label: "Document type" },
    { reason: "retired_value", field: "documentType", label: "Document type" },
    { reason: "retired_value", field: "topics", label: "" },
    { reason: "document_removed", field: "state", label: "" },
  ];
  for (const refusal of cases) {
    test(`fr_024 ${refusal.reason} on ${refusal.field} is shown in the dialog and the input is kept`, async ({ page }) => {
      await openDocument(page, "DOC-TYPE-BRIEFING-NOTE");
      const dialog = await openChangeDialog(page);
      await dialog.getByLabel("Title").fill("Kept title");
      await replayRefusal(page, refusal.reason, refusal.field);
      await dialog.getByRole("button", { name: "Save" }).click();
      const words = String(problemOfDocumentRefusal(refusal.reason, { field: refusal.field }).detail);
      // A field's refusal is shown beside that field; topics beside the topics block; any other above the buttons.
      const where = refusal.label !== "" ? dialog.getByTestId("form-field").filter({ has: page.getByLabel(refusal.label) })
        : refusal.field === "topics" ? dialog.getByTestId("change-topics") : dialog.getByRole("alert");
      await expect(where).toContainText(words);
      await expect(dialog.getByLabel("Title")).toHaveValue("Kept title");
    });
  }
});

test.describe("UI-04 the records store faulted while saving", () => {
  for (const mode of ["down", "slow", "throttled", "bad_data"] as const satisfies readonly RecordsFault[]) {
    test(`fr_024 ${mode}: the dialog shows its message and keeps the input`, async ({ page, request }) => {
      await openDocument(page, "DOC-TYPE-BRIEFING-NOTE");
      const dialog = await openChangeDialog(page);
      await dialog.getByLabel("Title").fill(`Kept while ${mode}`);
      await setRecordsFault(request, mode);
      await dialog.getByRole("button", { name: "Save" }).click();
      await expect(dialog.getByRole("alert")).toBeVisible({ timeout: 90_000 });
      await expect(dialog.getByLabel("Title")).toHaveValue(`Kept while ${mode}`);
    });
  }

  test("fr_024 duplicate: the change is saved once", async ({ page, request }) => {
    const view = await openDocument(page, "DOC-TYPE-BRIEFING-NOTE");
    const dialog = await openChangeDialog(page);
    await dialog.getByLabel("Title").fill("Saved once while duplicate");
    await setRecordsFault(request, "duplicate");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toHaveCount(0, { timeout: 60_000 });
    await setRecordsFault(request, "none");
    await page.reload();
    await expect(view.getByTestId("document-details")).toContainText("Saved once while duplicate");
  });
});
