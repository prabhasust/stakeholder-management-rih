// F-024 T067 (UI-03; FR-001, FR-004, FR-005, FR-007, FR-024, NFR-002, SC-001): the upload form in the browser, opened
// by the Documents tab's "Upload" action on an interaction the key lets the lead upload to.
// - The form offers a file (a native file picker, reached by keyboard, also under 768 px), a title filled from the file
//   name and editable, active document types only, a document date and active topics as removable chips, and says
//   "Up to 4 MB. Allowed: …" with the active file types.
// - On 201 the document page opens with M-01, M-02 or M-26.
// - Each refusal M-03 to M-11 is shown next to its field and the input is kept. M-03 to M-07 are real refusals of the
//   backend; M-08 to M-11 need a list or setting changed under the form, so the upload reply is replaced in the browser
//   with the backend's own refusal for that reason (the words and fields come from the backend's problem map).
// - Under each fault mode of the documents mock the form shows its message and keeps the file and the input; in
//   duplicate mode the upload is saved once.
// - One column under 768 px.
import { readFileSync } from "node:fs";
import { expect, test, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import { problemOfDocumentRefusal, type DocumentRefusal } from "../../services/bff/src/api/document-problems";
import { uploadCase, userOf, UPLOAD_FOLDER, type KeyUpload } from "../support/document-doors";
import { moveTo, resetRecords, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });
test.setTimeout(120_000);

type Fault = "none" | "down" | "slow" | "throttled" | "bad_data" | "duplicate";

async function setFault(request: APIRequestContext, run: "DOCUMENTS" | "LABELS", mode: Fault): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/${process.env[`SRIH_E2E_${run}_RUN_ID`]}/fault`, {
    headers: { authorization: `Bearer ${process.env[`SRIH_E2E_${run}_CREDENTIAL`]}` },
    data: { mode },
  });
  expect(reply.status()).toBe(204);
}
const setDocumentsFault = (request: APIRequestContext, mode: Fault) => setFault(request, "DOCUMENTS", mode);

test.afterEach(async ({ request }) => {
  await setDocumentsFault(request, "none");
  await setFault(request, "LABELS", "none");
  await resetRecords(request);
});

/** The key's upload parent: an interaction the lead may upload to. */
const letter = (): KeyUpload => uploadCase("UPL-TXT-OK");
const fileOf = (entry: KeyUpload, name = entry.input.file) => ({ name, mimeType: "application/octet-stream", buffer: readFileSync(`${UPLOAD_FOLDER}/${entry.input.file}`) });

/** Signs in as the lead (unless already signed in), opens the parent interaction and the upload form from its Documents section. */
async function openUploadForm(page: Page, signIn = true): Promise<Locator> {
  if (signIn) await signInAsSeeded(page, userOf("lead"));
  await moveTo(page, `/interactions/${letter().parent.recordId}`);
  const tab = page.getByTestId("documents-tab");
  await expect(tab.getByTestId("documents-loading")).toHaveCount(0);
  await tab.getByRole("button", { name: "Upload" }).click();
  const form = page.getByTestId("upload-form");
  await expect(form).toBeVisible();
  await expect(form.getByLabel("Document type")).toBeEnabled();
  return form;
}

/** Chooses a file and fills the other fields the way a user would; the title is left as the form filled it unless given. */
async function fillForm(form: Locator, entry: KeyUpload, options: { fileName?: string; title?: string } = {}): Promise<void> {
  await form.getByLabel("File").setInputFiles(fileOf(entry, options.fileName));
  if (options.title !== undefined) await form.getByLabel("Title").fill(options.title);
  await form.getByLabel("Document type").selectOption(entry.input.documentType);
  await form.getByLabel("Document date").fill(entry.input.documentDate);
}

const submit = (form: Locator) => form.getByRole("button", { name: "Upload", exact: true }).click();

test.describe("UI-03 what the form offers", () => {
  test("fr_001 a file picker, a title from the file name, active types and topics, and the size and type words", async ({ page }) => {
    const form = await openUploadForm(page);
    const picker = form.getByLabel("File");
    await expect(picker).toHaveAttribute("type", "file");
    await picker.focus();
    await expect(picker).toBeFocused();
    await picker.setInputFiles(fileOf(letter()));
    await expect(form.getByLabel("Title")).toHaveValue("UPL-TXT-OK");
    await form.getByLabel("Title").fill("A title the user chose");
    await expect(form.getByLabel("Title")).toHaveValue("A title the user chose");
    const types = await form.getByLabel("Document type").locator("option").allTextContents();
    expect(types).toContain("Formal letter");
    expect(types).not.toContain("Internal memo");
    await expect(form).toContainText("Up to 4 MB. Allowed: Word document, Excel workbook, PowerPoint presentation, PDF document, Plain text.");
    const topics = form.getByTestId("upload-topics");
    const add = topics.getByRole("button", { name: /^Add / }).first();
    const topicName = String(await add.getAttribute("aria-label") ?? await add.textContent()).replace(/^(Add |\+ )/, "");
    await add.click();
    await expect(topics.getByRole("button", { name: `Remove ${topicName}` })).toBeVisible();
    await topics.getByRole("button", { name: `Remove ${topicName}` }).click();
    await expect(topics.getByRole("button", { name: `Remove ${topicName}` })).toHaveCount(0);
  });

  test("fr_001 under 768 px the form is one column and the file box is the native picker", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const form = await openUploadForm(page);
    await expect(form.getByLabel("File")).toHaveAttribute("type", "file");
    const title = await form.getByLabel("Title").boundingBox();
    const type = await form.getByLabel("Document type").boundingBox();
    expect(title && type && Math.abs(title.x - type.x)).toBeLessThan(2);
    expect(title && type && type.y > title.y).toBe(true);
  });
});

test.describe("UI-03 a stored upload opens its page", () => {
  test("fr_001 stored: the document page opens with M-01; the same file again opens it with M-26", async ({ page }) => {
    let form = await openUploadForm(page);
    await fillForm(form, letter(), { title: letter().input.title });
    await submit(form);
    await expect(page).toHaveURL(/\/documents\//);
    await expect(page.getByTestId("document-arrival")).toContainText("Document uploaded and labelled.");
    await expect(page.getByTestId("document-page")).toContainText(letter().input.title);

    form = await openUploadForm(page, false);
    await fillForm(form, letter(), { title: letter().input.title });
    await submit(form);
    await expect(page).toHaveURL(/\/documents\//);
    await expect(page.getByTestId("document-arrival")).toContainText("This file is already in the hub for this record.");
  });
});

test.describe("UI-03 a file stored without its labels", () => {
  test("fr_003 stored_label_not_applied: the document page opens with M-02", async ({ page, request }) => {
    const entry = uploadCase("UPL-PPTX-OK");
    const form = await openUploadForm(page);
    await fillForm(form, entry, { title: entry.input.title });
    await setFault(request, "LABELS", "down");
    await submit(form);
    await expect(page).toHaveURL(/\/documents\//, { timeout: 60_000 });
    // The page reads the labels too, which takes the label connector some seconds to give up on while the mock is down.
    await expect(page.getByTestId("document-arrival")).toContainText("Stored, but the label was not applied.", { timeout: 60_000 });
  });
});

test.describe("UI-03 refusals are shown at their field and the input is kept", () => {
  const REAL: ReadonlyArray<{ caseId: string; field: string; fileName?: string; title?: string; words: string }> = [
    { caseId: "UPL-EMPTY", field: "File", words: "This file is empty." },
    { caseId: "UPL-OVER-4MB", field: "File", words: "This file is bigger than 4 MB." },
    { caseId: "UPL-TYPE-NOT-ALLOWED", field: "File", words: "The hub doesn't accept this type of file." },
    { caseId: "UPL-NAME-REFUSED", field: "File", fileName: "summary: draft?.txt", words: "The file name has a character" },
    { caseId: "UPL-MISSING-TITLE", field: "Title", title: "", words: "Fill in title." },
  ];
  for (const refusal of REAL) {
    test(`fr_004 ${refusal.caseId}: "${refusal.words}" next to ${refusal.field}`, async ({ page }) => {
      const entry = uploadCase(refusal.caseId);
      const form = await openUploadForm(page);
      await fillForm(form, entry, { fileName: refusal.fileName, title: refusal.title ?? entry.input.title });
      await submit(form);
      const field = form.getByTestId("form-field").filter({ has: page.getByLabel(refusal.field) });
      await expect(field.getByTestId("field-error")).toContainText(refusal.words);
      await expect(form.getByLabel("Document type")).toHaveValue(entry.input.documentType);
      await expect(form.getByLabel("Document date")).toHaveValue(entry.input.documentDate);
      await expect(page).not.toHaveURL(/\/documents\//);
    });
  }

  const REPLAYED: ReadonlyArray<{ reason: DocumentRefusal; field: string; label: string }> = [
    { reason: "not_on_list", field: "documentType", label: "Document type" },
    { reason: "retired_value", field: "topics", label: "" },
    { reason: "no_retention_label", field: "parentTable", label: "File" },
    { reason: "no_document_settings", field: "documentType", label: "Document type" },
  ];
  for (const refusal of REPLAYED) {
    test(`fr_007 ${refusal.reason}: the backend's words next to ${refusal.label}`, async ({ page }) => {
      const problem = problemOfDocumentRefusal(refusal.reason, { field: refusal.field });
      await page.route("**/api/v1/documents", (route) => route.fulfill({
        status: 400, contentType: "application/problem+json",
        body: JSON.stringify({ type: "urn:srih:problem:bad_request", title: "The request could not be understood.", status: 400, ...problem, requestId: "00000000-0000-4000-8000-000000000000" }),
      }));
      const form = await openUploadForm(page);
      await fillForm(form, letter(), { title: "Kept title" });
      await submit(form);
      // The topics are chosen with buttons and chips, so their refusal is under the topics block rather than one control.
      const field = refusal.label === "" ? form.getByTestId("upload-topics") : form.getByTestId("form-field").filter({ has: page.getByLabel(refusal.label) });
      await expect(field.getByTestId("field-error")).toContainText(String(problem.detail));
      await expect(form.getByLabel("Title")).toHaveValue("Kept title");
    });
  }
});

test.describe("UI-03 the document store faulted", () => {
  for (const mode of ["down", "slow", "throttled", "bad_data"] as const) {
    test(`fr_005 ${mode}: M-23 is shown and the file and input are kept`, async ({ page, request }) => {
      const form = await openUploadForm(page);
      await fillForm(form, letter(), { title: `Kept while ${mode}` });
      await setDocumentsFault(request, mode);
      await submit(form);
      await expect(form.getByRole("alert")).toContainText("The document was not stored.", { timeout: 90_000 });
      await expect(form.getByLabel("Title")).toHaveValue(`Kept while ${mode}`);
      expect(await form.getByLabel("File").evaluate((input: HTMLInputElement) => input.files?.[0]?.name)).toBe(letter().input.file);
    });
  }

  test("sim_mck_05 duplicate: the upload is saved once", async ({ page, request }) => {
    const form = await openUploadForm(page);
    await fillForm(form, letter(), { title: "Saved once while duplicate" });
    await setDocumentsFault(request, "duplicate");
    await submit(form);
    await expect(page).toHaveURL(/\/documents\//);
    await setDocumentsFault(request, "none");
    await moveTo(page, `/interactions/${letter().parent.recordId}`);
    const tab = page.getByTestId("documents-tab");
    await expect(tab.getByText("Saved once while duplicate", { exact: true })).toHaveCount(1);
  });
});
