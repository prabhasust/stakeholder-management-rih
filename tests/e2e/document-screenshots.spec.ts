// F-024 T097 (TS-29, P21; FR-026, SC-012): the review pictures, taken from the started system in simulated mode (the same
// start definition as `npm run start:local`). Every document screen, dialog and named state of
// contracts/document-screens-ui.md in the light set at 1440 × 900, 1024 × 768 and 390 × 844; UI-01 and UI-02 also in dark
// and contrast. Run with DOCUMENT_SHOTS=take; without it every test here is skipped, so a normal run writes nothing.
// Synthetic data only.
//
// How a named state is reached: from the pack where a pack case shows it (archived, file missing, label not applied,
// restricted, more than 500), with a mock fault where the contract names one (error, M-02, M-23), and by replacing a reply in
// the browser where neither can show it: the tab still loading (its reply held back), `state: moving` (M-19; the held-move
// read is deferred, FR-020), and the refusals M-08 to M-11 (the backend's own words for that reason, as T067 does).
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { expect, test, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import { recordPathOf } from "../../apps/web/src/features/register/register-paths";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { problemOfDocumentRefusal, type DocumentRefusal } from "../../services/bff/src/api/document-problems";
import { keyTabs, laidDocument, uploadCase, userOf, UPLOAD_FOLDER, type KeyUpload } from "../support/document-doors";
import { waitUntilLoaded } from "./design-screens";
import { moveTo, resetRecords, setRecordsFault, signInAsSeeded } from "./framework-support";

const folder = "specs/024-documents-and-correspondence/evidence/screens";
const SIZES = [[1440, 900], [1024, 768], [390, 844]] as const;
const ALSO_DARK_AND_CONTRAST = ["UI-01 interaction section", "UI-02 page"];

test.skip(process.env.DOCUMENT_SHOTS !== "take", "Set DOCUMENT_SHOTS=take to take the review pictures.");
test.describe.configure({ mode: "serial" });
test.setTimeout(150_000);

type MockFault = "none" | "down";

/** Sets the fault mode of the documents or labels mock run, as T067 does. */
async function setMockFault(request: APIRequestContext, run: "DOCUMENTS" | "LABELS", mode: MockFault): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/${process.env[`SRIH_E2E_${run}_RUN_ID`]}/fault`, {
    headers: { authorization: `Bearer ${process.env[`SRIH_E2E_${run}_CREDENTIAL`]}` },
    data: { mode },
  });
  expect(reply.status()).toBe(204);
}

test.afterEach(async ({ request }) => {
  await setRecordsFault(request, "none");
  await setMockFault(request, "DOCUMENTS", "none");
  await setMockFault(request, "LABELS", "none");
  await resetRecords(request);
});

const nameOf = (id: string) => id.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
const pictureOf = (id: string, set: string, width: number) => `${folder}/${nameOf(id)}-${set}-${width}.png`;

// ---- where each picture starts ------------------------------------------------------------------------------------

/** DOC-PERSON-ROLES: Network, General, stored with an interaction, with links, people, topics, labels and history. */
const SUBJECT = "DOC-PERSON-ROLES";

const pagePathOf = (caseId: string) => {
  const document = laidDocument(caseId);
  return `/documents/${encodeURIComponent(String(document.driveId))}/${encodeURIComponent(String(document.driveItemId))}`;
};
const interactionPathOf = (caseId: string) => `/interactions/${laidDocument(caseId).parent.id}`;

/** The first key tab of a record kind with no filter, answered 200, that also passes `extra`. */
function keyTabPath(kind: string, extra: (documentCount: number, caseId: string) => boolean): { persona: string; path: string } {
  const found = keyTabs().find((entry) => entry.record.table === kind && entry.expected.status === 200
    && Object.keys(entry.filter).length === 0 && extra(entry.expected.documentIds?.length ?? 0, entry.caseId));
  if (!found) throw new Error(`The document answer key has no plain ${kind} tab for this picture.`);
  const path = kind === "commitment" ? `/my-commitments/${found.record.recordId}` : recordPathOf(kind as "person" | "organisation", found.record.recordId);
  return { persona: found.persona, path };
}

const documentsTab = (page: Page): Locator => page.getByTestId("documents-tab");
const documentPage = (page: Page): Locator => page.getByTestId("document-page");

async function tabShown(page: Page): Promise<Locator> {
  await expect(documentsTab(page)).toBeVisible();
  await expect(documentsTab(page).getByTestId("documents-loading")).toHaveCount(0);
  return documentsTab(page);
}
async function pageShown(page: Page): Promise<Locator> {
  await expect(documentPage(page)).toBeVisible();
  return documentPage(page);
}
async function dialogFrom(page: Page, ready: (page: Page) => Promise<Locator>, button: string, testId: string): Promise<Locator> {
  await (await ready(page)).getByRole("button", { name: button, exact: true }).click();
  const dialog = page.getByTestId(testId);
  await expect(dialog).toBeVisible();
  return dialog;
}

// ---- the upload form ----------------------------------------------------------------------------------------------

const letter = (): KeyUpload => uploadCase("UPL-TXT-OK");
const fileOf = (entry: KeyUpload, name = entry.input.file) => ({ name, mimeType: "application/octet-stream", buffer: readFileSync(`${UPLOAD_FOLDER}/${entry.input.file}`) });

async function uploadForm(page: Page): Promise<Locator> {
  const form = await dialogFrom(page, tabShown, "Upload", "upload-form");
  await expect(form.getByLabel("Document type")).toBeEnabled();
  return form;
}
async function fillForm(form: Locator, entry: KeyUpload, options: { fileName?: string; title?: string } = {}): Promise<void> {
  await form.getByLabel("File").setInputFiles(fileOf(entry, options.fileName));
  if (options.title !== undefined) await form.getByLabel("Title").fill(options.title);
  await form.getByLabel("Document type").selectOption(entry.input.documentType);
  await form.getByLabel("Document date").fill(entry.input.documentDate);
}
const submit = (form: Locator) => form.getByRole("button", { name: "Upload", exact: true }).click();

/** A real refusal of the backend for one key upload case, shown next to its field. */
async function realRefusal(page: Page, caseId: string, words: string, options: { fileName?: string; title?: string } = {}): Promise<void> {
  const entry = uploadCase(caseId);
  const form = await uploadForm(page);
  await fillForm(form, entry, { fileName: options.fileName, title: options.title ?? entry.input.title });
  await submit(form);
  await expect(form.getByTestId("field-error")).toContainText(words);
}

/** A refusal the screen cannot reach, replayed with the backend's own problem for that reason (as T067). */
async function replayedRefusal(page: Page, reason: DocumentRefusal, field: string): Promise<void> {
  const problem = problemOfDocumentRefusal(reason, { field });
  await page.route("**/api/v1/documents", (route) => route.fulfill({
    status: 400, contentType: "application/problem+json",
    body: JSON.stringify({ type: "urn:srih:problem:bad_request", title: "The request could not be understood.", status: 400, ...problem, requestId: "00000000-0000-4000-8000-000000000000" }),
  }));
  const form = await uploadForm(page);
  await fillForm(form, letter(), { title: letter().input.title });
  await submit(form);
  await expect(form.getByTestId("field-error")).toContainText(String(problem.detail));
}

// ---- the pictures -------------------------------------------------------------------------------------------------

interface Picture {
  id: string;
  persona: string;
  path: () => string;
  /**
   * What the picture holds: the whole page, only the part `show` gives (the Documents section of a long record page), or
   * the window as seen with a dialog open.
   */
  frame: "page" | "part" | "dialog";
  /** Brings the screen to the state the picture shows and gives the part it is about. */
  show: (page: Page, request: APIRequestContext) => Promise<Locator>;
  /** The tab is held loading on purpose, so the picture does not wait for the skeleton to go. */
  staysLoading?: boolean;
}

const SCREENS: readonly Picture[] = [
  { id: "UI-01 interaction section", frame: "part", persona: "lead", path: () => interactionPathOf(SUBJECT), show: tabShown },
  { id: "UI-01 person tab", frame: "page", persona: "lead", path: () => keyTabPath("person", (count) => count > 0).path,
    show: async (page) => { await page.getByRole("tab", { name: "Documents" }).click(); return tabShown(page); } },
  { id: "UI-02 page", frame: "page", persona: "lead", path: () => pagePathOf(SUBJECT), show: pageShown },
  { id: "UI-03 upload form empty", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT), show: uploadForm },
  { id: "UI-04 change details", frame: "dialog", persona: "lead", path: () => pagePathOf(SUBJECT), show: (page) => dialogFrom(page, pageShown, "Change details", "change-details-dialog") },
  { id: "UI-05 A link a record", frame: "dialog", persona: "lead", path: () => pagePathOf(SUBJECT), show: (page) => dialogFrom(page, pageShown, "Link a record", "link-record-dialog") },
  { id: "UI-05 B link a document", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT), show: (page) => dialogFrom(page, tabShown, "Link a document", "link-document-dialog") },
  { id: "UI-05 C link a person", frame: "dialog", persona: "lead", path: () => pagePathOf(SUBJECT), show: (page) => dialogFrom(page, pageShown, "Link a person", "link-person-dialog") },
  { id: "UI-06 hand over", frame: "dialog", persona: "lead", path: () => pagePathOf(SUBJECT), show: (page) => dialogFrom(page, pageShown, "Hand over", "owner-picker") },
  { id: "UI-07 soft delete", frame: "dialog", persona: "lead", path: () => pagePathOf(SUBJECT), show: (page) => dialogFrom(page, pageShown, "Soft delete", "removal-dialog") },
  { id: "UI-07 archive", frame: "dialog", persona: "steward", path: () => pagePathOf(SUBJECT), show: (page) => dialogFrom(page, pageShown, "Archive", "removal-dialog") },
];

const STATES: readonly Picture[] = [
  // UI-01
  { id: "UI-01 loading", frame: "part", persona: "lead", path: () => "/", staysLoading: true,
    show: async (page) => {
      // The tab's reply is never answered, so the skeleton stays for the picture.
      await page.route("**/api/v1/record-documents/**", () => undefined);
      await moveTo(page, interactionPathOf(SUBJECT));
      await expect(documentsTab(page).getByTestId("documents-loading")).toBeVisible();
      return documentsTab(page);
    } },
  { id: "UI-01 empty", frame: "part", persona: "lead", path: () => keyTabPath("organisation", (count) => count === 0).path,
    show: async (page) => {
      await page.getByRole("tab", { name: "Documents" }).click();
      const tab = await tabShown(page);
      await expect(tab).toContainText("No documents yet.");
      return tab;
    } },
  { id: "UI-01 no match", frame: "part", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page) => {
      const tab = await tabShown(page);
      await tab.getByLabel("Search titles", { exact: true }).fill("zz-no-title-has-this");
      await expect(tab).toContainText("No documents match these filters.");
      return tab;
    } },
  { id: "UI-01 incomplete", frame: "part", persona: "lead", path: () => keyTabPath("commitment", (_count, caseId) => caseId === "DOC-CAP-501").path,
    show: async (page) => {
      const tab = await tabShown(page);
      await expect(tab).toContainText("Showing the first 500 documents.");
      return tab;
    } },
  { id: "UI-01 error", frame: "part", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page, request) => {
      const tab = await tabShown(page);
      await setRecordsFault(request, "down");
      await tab.getByLabel("Search titles", { exact: true }).fill("letter");
      await expect(tab.getByRole("button", { name: "Try again" })).toBeVisible({ timeout: 30_000 });
      return tab;
    } },
  // UI-02
  { id: "UI-02 label not applied", frame: "page", persona: "lead", path: () => pagePathOf("DOC-LABEL-MISSING"),
    show: async (page) => {
      const view = await pageShown(page);
      await expect(view.getByTestId("document-labels")).toContainText("Label not applied");
      return view;
    } },
  { id: "UI-02 archived", frame: "page", persona: "lead", path: () => pagePathOf("DOC-ARCHIVED"), show: pageShown },
  { id: "UI-02 moving M-19", frame: "page", persona: "lead", path: () => "/",
    show: async (page) => {
      const document = laidDocument(SUBJECT);
      await page.route("**/api/v1/documents/*/*", (route) => (route.request().method() !== "GET" ? route.fallback()
        : route.fulfill({ status: 200, contentType: "application/json", json: { id: document.id, state: "moving" } })));
      await moveTo(page, pagePathOf(SUBJECT));
      const view = await pageShown(page);
      await expect(view.getByRole("link", { name: "Back" })).toBeVisible();
      return view;
    } },
  { id: "UI-02 file missing M-22", frame: "page", persona: "lead", path: () => pagePathOf("DOC-FILE-MISSING"),
    show: async (page) => {
      const view = await pageShown(page);
      await expect(view.getByRole("status").filter({ hasText: "This file can't be found." })).toBeVisible();
      return view;
    } },
  { id: "UI-02 executive", frame: "page", persona: "execFull", path: () => pagePathOf("DOC-LABEL-MISSING"),
    show: async (page) => {
      const view = await pageShown(page);
      await expect(view.getByRole("button", { name: "Open" })).toBeVisible();
      return view;
    } },
  { id: "UI-02 restricted", frame: "page", persona: "lead", path: () => pagePathOf("DOC-HANDED-OVER"), show: pageShown },
  // UI-03
  { id: "UI-03 filled", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page) => {
      const form = await uploadForm(page);
      await fillForm(form, letter(), { title: letter().input.title });
      return form;
    } },
  { id: "UI-03 M-03 empty file", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page) => { await realRefusal(page, "UPL-EMPTY", "This file is empty."); return page.getByTestId("upload-form"); } },
  { id: "UI-03 M-04 too large", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page) => { await realRefusal(page, "UPL-OVER-4MB", "This file is bigger than 4 MB."); return page.getByTestId("upload-form"); } },
  { id: "UI-03 M-05 type not allowed", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page) => { await realRefusal(page, "UPL-TYPE-NOT-ALLOWED", "The hub doesn't accept this type of file."); return page.getByTestId("upload-form"); } },
  { id: "UI-03 M-06 name refused", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page) => { await realRefusal(page, "UPL-NAME-REFUSED", "The file name has a character", { fileName: "summary: draft?.txt" }); return page.getByTestId("upload-form"); } },
  { id: "UI-03 M-07 required missing", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page) => { await realRefusal(page, "UPL-MISSING-TITLE", "Fill in title.", { title: "" }); return page.getByTestId("upload-form"); } },
  { id: "UI-03 M-08 not on list", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page) => { await replayedRefusal(page, "not_on_list", "documentType"); return page.getByTestId("upload-form"); } },
  { id: "UI-03 M-09 retired value", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page) => { await replayedRefusal(page, "retired_value", "topics"); return page.getByTestId("upload-form"); } },
  { id: "UI-03 M-10 no retention label", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page) => { await replayedRefusal(page, "no_retention_label", "parentTable"); return page.getByTestId("upload-form"); } },
  { id: "UI-03 M-11 no document settings", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page) => { await replayedRefusal(page, "no_document_settings", "documentType"); return page.getByTestId("upload-form"); } },
  { id: "UI-03 M-23 store unavailable", frame: "dialog", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page, request) => {
      const form = await uploadForm(page);
      await fillForm(form, letter(), { title: letter().input.title });
      await setMockFault(request, "DOCUMENTS", "down");
      await submit(form);
      await expect(form.getByRole("alert")).toContainText("The document was not stored.", { timeout: 90_000 });
      return form;
    } },
  { id: "UI-02 M-02 stored label not applied", frame: "page", persona: "lead", path: () => interactionPathOf(SUBJECT),
    show: async (page, request) => {
      const entry = uploadCase("UPL-PPTX-OK");
      const form = await uploadForm(page);
      await fillForm(form, entry, { title: entry.input.title });
      await setMockFault(request, "LABELS", "down");
      await submit(form);
      // The page reads the labels too, which takes the label connector some seconds to give up on while the mock is down.
      await expect(page.getByTestId("document-arrival")).toContainText("Stored, but the label was not applied.", { timeout: 90_000 });
      return documentPage(page);
    } },
  // UI-05 A refused with M-13: a Retail-facing document cannot be linked to a Network issue.
  { id: "UI-05 A M-13 different access level", frame: "dialog", persona: "lead", path: () => pagePathOf("DOC-MULTI"),
    show: async (page) => {
      const dialog = await dialogFrom(page, pageShown, "Link a record", "link-record-dialog");
      await dialog.getByLabel("Kind of record").selectOption({ label: "Issue" });
      await dialog.getByLabel("Search issues").fill("Synthetic issue NET-G");
      await dialog.getByRole("button", { name: "Search" }).click();
      await dialog.getByRole("option", { name: /Synthetic issue NET-G/ }).first().click();
      await dialog.getByRole("button", { name: "Link record" }).click();
      await expect(dialog.getByRole("alert")).toContainText(String(problemOfDocumentRefusal("different_access_level").detail));
      return dialog;
    } },
];

/** The app draws dark and contrast only inside a Teams tab (F-010 FR-028), so the picture applies the same values. */
async function wearValueSet(page: Page, set: "dark" | "contrast"): Promise<void> {
  const values: Record<string, string> = {};
  const collector = { style: { setProperty: (name: string, value: string) => { values[name] = value; } } };
  applyTokens(set, {}, collector as unknown as HTMLElement);
  await page.evaluate((properties) => {
    for (const [name, value] of Object.entries(properties)) document.documentElement.style.setProperty(name, value);
  }, values);
}

async function shoot(page: Page, picture: Picture, shown: Locator, path: string): Promise<void> {
  if (!picture.staysLoading) await waitUntilLoaded(page);
  await page.waitForTimeout(800);
  await page.mouse.move(0, 0);
  if (picture.frame === "part") await shown.first().screenshot({ path, animations: "disabled" });
  else await page.screenshot({ path, animations: "disabled", fullPage: picture.frame === "page" });
}

test.beforeAll(() => mkdirSync(folder, { recursive: true }));

for (const [width, height] of SIZES) {
  for (const picture of [...SCREENS, ...STATES]) {
    const sets = ALSO_DARK_AND_CONTRAST.includes(picture.id) ? ["light", "dark", "contrast"] as const : ["light"] as const;
    for (const set of sets) {
      test(`${picture.id} in ${set} at ${width}`, async ({ page, request }) => {
        await page.setViewportSize({ width, height });
        await signInAsSeeded(page, userOf(picture.persona));
        await moveTo(page, picture.path());
        const shown = await picture.show(page, request);
        if (set !== "light") await wearValueSet(page, set);
        await shoot(page, picture, shown, pictureOf(picture.id, set, width));
      });
    }
  }
}

test("every screen and named state has its pictures", () => {
  const wanted = SIZES.flatMap(([width]) => [
    ...[...SCREENS, ...STATES].map((picture) => pictureOf(picture.id, "light", width)),
    ...ALSO_DARK_AND_CONTRAST.flatMap((id) => [pictureOf(id, "dark", width), pictureOf(id, "contrast", width)]),
  ]);
  expect(wanted.length).toBe(117);
  expect(wanted.filter((path) => !existsSync(path))).toEqual([]);
});
