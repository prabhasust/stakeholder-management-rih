// F-014 T015 (TS-08; FR-005, FR-022, FR-024, NFR-UX-04): every state the register shows has an icon and a word, never
// colour alone, on the record page, the card and the table row:
// - a restricted record shows the lock and the level's name;
// - an archived record shows "Archived", an unverified one "Unverified", and every record its status word.
// The records come from the register answer key (archive and unverified entries) and the records seed.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { moveTo, readerOf, signInAsSeeded } from "./framework-support";
import { backToFirstPage, findStakeholder } from "./register-support";

test.use({ viewport: { width: 1280, height: 900 } });

interface KeyEntry { caseId: string; seededUser: string; archive?: { id: string; inIncludeArchived: boolean }; unverified?: { id: string; badge: boolean } }
type Row = Record<string, unknown>;

const key = () => (JSON.parse(readFileSync("data/synthetic/answer-key/register-answer-key.json", "utf8")) as { entries: KeyEntry[] }).entries;
const seedRows = () => (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ itemId: string; mockSeedForm: Row }> })
  .records.filter((record) => !record.itemId.startsWith("FAULT-")).map((record) => record.mockSeedForm);
const RESTRICTED = 100000002;

function seedRow(id: string): Row {
  const found = seedRows().find((row) => row.contactid === id || row.accountid === id);
  if (!found) throw new Error(`No seed row ${id}.`);
  return found;
}
const nameOf = (row: Row) => String(row.fullname ?? row.name);
const pathOf = (id: string, row: Row) => (row.contactid === id ? `/stakeholders/people/${id}` : `/stakeholders/organisations/${id}`);

/**
 * The card and the table row of one record, found by paging the list with archived records included. Search is not
 * used: the store's search never returns an archived record (F-005 searchRecords).
 */
async function cardAndRow(page: Page, id: string): Promise<Locator[]> {
  await moveTo(page, "/stakeholders");
  await page.getByLabel("Include archived").check();
  const shown: Locator[] = [];
  for (const view of ["Cards", "Table"]) {
    await page.getByTestId("view-toggle").getByRole("button", { name: view, exact: true }).click();
    await backToFirstPage(page);
    const item = await findStakeholder(page, id);
    await expect(item, `${view} ${nameOf(seedRow(id))}`).toBeVisible();
    shown.push(item);
  }
  return shown;
}

/** An icon and a word together inside the badge. */
async function expectIconAndWord(badge: Locator, word: string | RegExp, label: string): Promise<void> {
  await expect(badge, label).toBeVisible();
  await expect(badge.locator("[data-icon]"), label).toHaveCount(1);
  await expect(badge, label).toContainText(word);
}

test("TS-08 Archived shows with an icon and the word on the card, the row and the page", async ({ page }) => {
  const entry = key().find((candidate) => candidate.archive?.inIncludeArchived === true)!;
  await signInAsSeeded(page, entry.seededUser);
  for (const item of await cardAndRow(page, entry.archive!.id)) await expectIconAndWord(item.getByTestId("badge-archived"), "Archived", "list");
  await moveTo(page, pathOf(entry.archive!.id, seedRow(entry.archive!.id)));
  await expectIconAndWord(page.getByTestId("record-badges").getByTestId("badge-archived"), "Archived", "page");
});

test("TS-08 Unverified shows with an icon and the word on the card, the row and the page", async ({ page }) => {
  const entry = key().find((candidate) => candidate.unverified?.badge === true)!;
  await signInAsSeeded(page, entry.seededUser);
  for (const item of await cardAndRow(page, entry.unverified!.id)) await expectIconAndWord(item.getByTestId("badge-unverified"), "Unverified", "list");
  await moveTo(page, pathOf(entry.unverified!.id, seedRow(entry.unverified!.id)));
  await expectIconAndWord(page.getByTestId("record-badges").getByTestId("badge-unverified"), "Unverified", "page");
});

test("TS-08 a restricted record shows the lock and the level's name; every record shows its status with an icon", async ({ page }) => {
  const restricted = seedRows().find((row) => (row.contactid !== undefined || row.accountid !== undefined) && row.srih_sensitivity === RESTRICTED && row.statecode !== 1)!;
  const id = String(restricted.contactid ?? restricted.accountid);
  // A seeded user F-006's access answer key says may open the record.
  const reader = readerOf(id);
  if (!reader) throw new Error(`No seeded reader may open ${id}.`);
  await signInAsSeeded(page, reader);
  for (const item of await cardAndRow(page, id)) {
    await expectIconAndWord(item.getByTestId("badge-sensitivity"), "Ministerial – restricted", "list");
    await expectIconAndWord(item.getByTestId("stakeholder-status"), /\w+/, "list status");
  }
  await moveTo(page, pathOf(id, restricted));
  // F-050 pr feedback #1: the page shows its sensitivity once, in the trust strip (FR-017), not again in the chip row.
  await expectIconAndWord(page.getByTestId("sensitivity-badge"), "Ministerial – restricted", "page");
  await expect(page.getByTestId("record-badges").getByTestId("badge-sensitivity")).toHaveCount(0);
  await expectIconAndWord(page.getByTestId("record-badges").getByTestId("stakeholder-status"), /\w+/, "page status");
});
