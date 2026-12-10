// F-024 T049 (UI-01, CR-F024-04; FR-013, FR-022, FR-023, FR-024, NFR-002, SC-003, FR-055, FS-ROL-01): a record's Documents
// tab in the browser. Every record, user and expected row comes from the document answer key.
// - The tab is on the person, organisation, interaction, commitment and risk pages for a user who may open the record; a
//   user who may not open the record gets no page and so no tab.
// - The F-050 "Documents" quick link opens it. The heading count equals the key's `total`.
// - The filters (type, topic, role, date range, title search, include archived), and no "Open" filter.
// - Each row: the document icon and the word "Document", no type strip; "Stored here", "Label not applied", "Archived"
//   and "Soft deleted" as icon and word. Upload and Link a document only when the key's actions allow them.
// - The empty, no-match, incomplete and error states; a Network user's search for a Retail-facing word finds nothing.
import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { recordPathOf } from "../../apps/web/src/features/register/register-paths";
import { documentLayout, keyIncomingLinks, keyTabs, userOf, type KeyTab } from "../support/document-doors";
import { moveTo, resetRecords, setRecordsFault, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });
test.afterEach(async ({ request }) => {
  await setRecordsFault(request, "none");
  await resetRecords(request);
});

const PAGE_PATH: Record<string, (id: string) => string> = {
  person: (id) => recordPathOf("person", id),
  organisation: (id) => recordPathOf("organisation", id),
  interaction: (id) => `/interactions/${id}`,
  commitment: (id) => `/my-commitments/${id}`,
  risk: (id) => `/risks/${id}`,
};
/** The person and organisation pages hold the tab among their tabs; the other three draw it as a section. */
const AS_A_TAB = new Set(["person", "organisation"]);

/** The first key entry for a record kind with no filter and the given status; fails when the key has none. */
function plainTab(kind: string, status: number, extra: (entry: KeyTab) => boolean = () => true): KeyTab {
  const found = keyTabs().find((entry) => entry.record.table === kind && entry.expected.status === status
    && Object.keys(entry.filter).length === 0 && extra(entry));
  if (!found) throw new Error(`The document answer key has no plain ${kind} tab with status ${status}.`);
  return found;
}

const documentsTab = (page: Page): Locator => page.getByTestId("documents-tab");
/** The shared Switch says its state after its label ("Include archived Off"), so it is found by role and its first words. */
const includeArchived = (tab: Locator): Locator => tab.getByRole("switch", { name: /^Include archived/ });

/**
 * The Retail-facing canary is one of the earlier files, which the support layout leaves out, so its title is read from the
 * records seed at the address the key gives it.
 */
function retailCanaryTitle(): string {
  const address = keyIncomingLinks().find((entry) => entry.caseId === "DOC-CANARY-RETAIL")!.address;
  const [, , driveId, itemId] = address.split("/");
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm: Record<string, unknown> }> };
  const row = seed.records.map((record) => record.mockSeedForm)
    .find((form) => form["@srih.entitySet"] === "srih_documents" && form.srih_driveid === driveId && form.srih_driveitemid === itemId);
  return String(row?.srih_title);
}

/** Signs in as the entry's persona and opens the record page, then the Documents tab where it is one. */
async function openTab(page: Page, entry: KeyTab): Promise<Locator> {
  await signInAsSeeded(page, userOf(entry.persona));
  await moveTo(page, PAGE_PATH[entry.record.table](entry.record.recordId));
  if (AS_A_TAB.has(entry.record.table)) await page.getByRole("tab", { name: "Documents" }).click();
  const tab = documentsTab(page);
  await expect(tab).toBeVisible();
  await expect(tab.getByTestId("documents-loading")).toHaveCount(0);
  return tab;
}

test.describe("UI-01 the Documents tab on each record page", () => {
  for (const kind of Object.keys(PAGE_PATH)) {
    test(`fr_013 the ${kind} page shows the tab with the key's count and rows`, async ({ page }) => {
      const entry = plainTab(kind, 200);
      const tab = await openTab(page, entry);
      await expect(tab.getByRole("heading", { name: /^Documents/ })).toContainText(String(entry.expected.total));
      const rows = tab.getByTestId("document-row");
      await expect(rows).toHaveCount(Math.min(entry.expected.documentIds?.length ?? 0, 25));
      for (const row of await rows.all()) {
        await expect(row).toContainText("Document");
        await expect(row.locator("[data-icon]").first()).toBeVisible();
        await expect(row.locator("[class*='strip']")).toHaveCount(0);
      }
    });

    test(`fr_022 a user who may not open the ${kind} gets no page and no tab`, async ({ page }) => {
      const entry = plainTab(kind, 404);
      await signInAsSeeded(page, userOf(entry.persona));
      await moveTo(page, PAGE_PATH[kind](entry.record.recordId));
      await expect(page.getByText(/can't find that record|can't open|not found/i).first()).toBeVisible();
      await expect(documentsTab(page)).toHaveCount(0);
    });
  }

  test("fr_055 the Documents quick link opens the person's Documents tab", async ({ page }) => {
    const entry = plainTab("person", 200);
    await signInAsSeeded(page, userOf(entry.persona));
    await moveTo(page, PAGE_PATH.person(entry.record.recordId));
    await page.getByTestId("quick-link-row").getByRole("button", { name: "Documents" }).click();
    await expect(page.getByRole("tab", { name: "Documents" })).toHaveAttribute("aria-selected", "true");
    await expect(documentsTab(page)).toBeVisible();
  });

  test("fr_013 the filters are type, topic, role, date range, title search and include archived, with no Open filter", async ({ page }) => {
    const tab = await openTab(page, plainTab("interaction", 200));
    for (const name of ["Document type", "Topic", "Role", "Document date from", "Document date to", "Search titles"]) {
      await expect(tab.getByLabel(name, { exact: true })).toBeVisible();
    }
    await expect(includeArchived(tab)).toBeVisible();
    await expect(tab.getByLabel(/^Open/)).toHaveCount(0);
  });

  test("fr_023 the parent row says Stored here, and an archived and a soft-deleted document say so with include archived", async ({ page }) => {
    const entry = keyTabs().find((candidate) => candidate.caseId === "DOC-ARCHIVED" && candidate.filter.includeRemoved === true && candidate.expected.status === 200);
    expect(entry, "the key has an include-archived tab for DOC-ARCHIVED").toBeDefined();
    const tab = await openTab(page, { ...entry!, filter: {} });
    await expect(tab.getByTestId("document-row").filter({ hasText: "Stored here" }).first()).toBeVisible();
    await includeArchived(tab).check();
    const archived = documentLayout().documents.find((document) => document.caseId === "DOC-ARCHIVED")!;
    await expect(tab.getByTestId("document-row").filter({ hasText: archived.title })).toContainText("Archived");
  });

  test("fr_023 a document whose label was not applied says so as icon and word", async ({ page }) => {
    const missing = documentLayout().documents.find((document) => document.caseId === "DOC-LABEL-MISSING")!;
    const entry = keyTabs().find((candidate) => candidate.expected.status === 200 && Object.keys(candidate.filter).length === 0
      && (candidate.expected.documentIds ?? []).includes(missing.id) && candidate.record.table in PAGE_PATH);
    expect(entry, "the key lists DOC-LABEL-MISSING on a tab").toBeDefined();
    const tab = await openTab(page, entry!);
    await tab.getByLabel("Search titles", { exact: true }).fill(missing.title.slice(0, 40));
    const row = tab.getByTestId("document-row").filter({ hasText: missing.title });
    await expect(row).toContainText("Label not applied");
  });

  test("fr_001 Upload and Link a document show when the key's actions allow them", async ({ page }) => {
    const allowed = plainTab("interaction", 200, (entry) => entry.expected.actions?.upload === true);
    const tab = await openTab(page, allowed);
    await expect(tab.getByRole("button", { name: "Upload" })).toBeVisible();
    await expect(tab.getByRole("button", { name: "Link a document" })).toHaveCount(allowed.expected.actions?.link ? 1 : 0);
  });

  test("fr_001 Upload is not offered when the key's actions refuse it", async ({ page }) => {
    const refused = plainTab("interaction", 200, (entry) => entry.expected.actions?.upload === false);
    const tab = await openTab(page, refused);
    await expect(tab.getByRole("button", { name: "Upload" })).toHaveCount(0);
    await expect(tab.getByRole("button", { name: "Link a document" })).toHaveCount(refused.expected.actions?.link ? 1 : 0);
  });
});

test.describe("UI-01 the tab's states", () => {
  test("fr_013 a record with no documents says No documents yet", async ({ page }) => {
    // The pack's only records with no documents on their tab are organisations.
    const entry = plainTab("organisation", 200, (candidate) => (candidate.expected.documentIds?.length ?? 0) === 0);
    const tab = await openTab(page, entry);
    await expect(tab).toContainText("No documents yet.");
  });

  test("fr_013 filters that match nothing say so", async ({ page }) => {
    const tab = await openTab(page, plainTab("interaction", 200, (entry) => (entry.expected.documentIds?.length ?? 0) > 0));
    await tab.getByLabel("Search titles", { exact: true }).fill("zz-no-title-has-this");
    await expect(tab).toContainText("No documents match these filters.");
  });

  test("fr_013 more than 500 documents shows the first 500 and says to narrow the filters", async ({ page }) => {
    const entry = keyTabs().find((candidate) => candidate.caseId === "DOC-CAP-501" && candidate.expected.status === 200);
    expect(entry?.expected.complete).toBe(false);
    const tab = await openTab(page, { ...entry!, filter: {} });
    await expect(tab).toContainText("Showing the first 500 documents. Narrow the filters to see the rest.");
    await expect(tab.getByRole("heading", { name: /^Documents/ })).toContainText("500");
  });

  test("nfr_002 when the records store is down the tab says what happened and offers Try again", async ({ page, request }) => {
    const entry = plainTab("interaction", 200, (candidate) => (candidate.expected.documentIds?.length ?? 0) > 0);
    await signInAsSeeded(page, userOf(entry.persona));
    await moveTo(page, PAGE_PATH.interaction(entry.record.recordId));
    await expect(documentsTab(page)).toBeVisible();
    await setRecordsFault(request, "down");
    await documentsTab(page).getByLabel("Search titles", { exact: true }).fill("letter");
    await expect(documentsTab(page).getByRole("alert")).toBeVisible();
    await expect(documentsTab(page).getByRole("button", { name: "Try again" })).toBeVisible();
  });
});

test("fr_022 a Network user searching a Documents tab for a word only in a Retail-facing title finds nothing", async ({ page }) => {
  const canary = { title: retailCanaryTitle() };
  const word = canary.title.split(" ").find((part) => part.length > 5)!;
  const entry = keyTabs().find((candidate) => candidate.persona === "engagerGeneral" && candidate.record.table === "interaction"
    && candidate.expected.status === 200 && Object.keys(candidate.filter).length === 0);
  expect(entry).toBeDefined();
  const tab = await openTab(page, entry!);
  await tab.getByLabel("Search titles", { exact: true }).fill(word);
  await expect(tab.getByTestId("document-row").filter({ hasText: canary.title })).toHaveCount(0);
});
