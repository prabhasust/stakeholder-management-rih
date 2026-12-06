// F-014 T015 (FR-001, FR-003, FR-004, FR-005, FR-014, FR-022, FR-027; UI-01 to UI-03): the register's list and record
// pages in the started web app, signed in as seeded users of the register answer key.
// - The list shows in card and table view; it filters by organisation, owner and status, and includes archived on choice.
// - A card or row shows name, title, organisation, status, last contact ("27 Nov 2026", Canberra time) and primary
//   owner, or "No primary owner" in words.
// - The person and organisation pages show the sections of UI-02 and UI-03.
// - The word "scope" is on no page.
// Expected values come from the register answer key and the records seed (FR-030, FR-031).
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });

interface KeyEntry {
  caseId: string;
  seededUser: string;
  record?: { id: string; found?: boolean; lastContact: string | null };
  owners?: { stakeholder: string; primary: string | null };
  archive?: { id: string; inIncludeArchived: boolean };
}
type Row = Record<string, unknown>;

const key = () => (JSON.parse(readFileSync("data/synthetic/answer-key/register-answer-key.json", "utf8")) as { entries: KeyEntry[] }).entries;
const seedRows = (entitySet: string) => (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ itemId: string; mockSeedForm: Row }> })
  .records.filter((record) => !record.itemId.startsWith("FAULT-") && record.mockSeedForm["@srih.entitySet"] === entitySet).map((record) => record.mockSeedForm);
const isPerson = (id: string) => seedRows("contacts").some((row) => row.contactid === id);

/** "27 Nov 2026" for a stored date, in Canberra time, as F-013's date format shows it. */
function canberraDate(date: string): string {
  const parts = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", day: "numeric", month: "short", year: "numeric" }).formatToParts(new Date(date));
  const part = (type: string) => parts.find((candidate) => candidate.type === type)?.value ?? "";
  return `${part("day")} ${part("month")} ${part("year")}`;
}

async function openList(page: Page, user: string): Promise<void> {
  await signInAsSeeded(page, user);
  await moveTo(page, "/stakeholders");
  await waitForStakeholders(page);
}

async function waitForStakeholders(page: Page): Promise<void> {
  const list = page.getByTestId("stakeholder-list");
  await expect(list.locator("[data-stakeholder-id]").first().or(list.getByTestId("empty-state")).or(list.getByRole("alert"))).toBeVisible();
}

const row = (page: Page, id: string) => page.getByTestId("stakeholder-list").locator(`[data-stakeholder-id="${id}"]`);

async function expectNoScopeWord(page: Page): Promise<void> {
  await expect(page.getByTestId("page-area")).not.toContainText(/\bscope\b/i);
}

test("UI-01 the list shows cards and a table, each with name, title, organisation, status, last contact and primary owner", async ({ page }) => {
  const entry = key().find((candidate) => candidate.record?.found === true && candidate.record.lastContact !== null && isPerson(candidate.record.id))!;
  await openList(page, entry.seededUser);
  for (const view of ["Cards", "Table"]) {
    await page.getByTestId("view-toggle").getByRole("button", { name: view, exact: true }).click();
    const shown = row(page, entry.record!.id);
    await expect(shown, view).toBeVisible();
    const person = seedRows("contacts").find((candidate) => candidate.contactid === entry.record!.id)!;
    await expect(shown, view).toContainText(String(person.fullname));
    await expect(shown, view).toContainText(String(person.jobtitle));
    await expect(shown.getByTestId("stakeholder-status"), view).toBeVisible();
    await expect(shown.getByTestId("stakeholder-organisation"), view).toBeVisible();
    await expect(shown.getByTestId("stakeholder-last-contact"), view).toContainText(canberraDate(entry.record!.lastContact!));
    await expect(shown.getByTestId("stakeholder-primary-owner"), view).toBeVisible();
  }
  await expectNoScopeWord(page);
});

test("UI-01 a stakeholder with no primary owner says so in words", async ({ page }) => {
  const entry = key().find((candidate) => candidate.owners !== undefined && candidate.owners.primary === null)!;
  await openList(page, entry.seededUser);
  await expect(row(page, entry.owners!.stakeholder).getByTestId("stakeholder-primary-owner")).toHaveText("No primary owner");
});

test("UI-01 the list filters by organisation, owner and status", async ({ page }) => {
  const entry = key().find((candidate) => candidate.owners !== undefined && candidate.owners.primary !== null && isPerson(candidate.owners.stakeholder))!;
  await openList(page, entry.seededUser);
  const filters = page.getByTestId("list-filters");
  for (const label of ["Filter by organisation", "Filter by owner", "Filter by status"]) await expect(filters.getByLabel(label)).toBeVisible();
  await filters.getByLabel("Filter by status").selectOption("active");
  await waitForStakeholders(page);
  await expect(page.getByTestId("active-filters")).toContainText("status");
  for (const status of await page.getByTestId("stakeholder-list").getByTestId("stakeholder-status").allInnerTexts()) expect(status).toContain("Active");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await filters.getByLabel("Filter by owner").selectOption({ index: 1 });
  await waitForStakeholders(page);
  await expect(page.getByTestId("active-filters")).toContainText("owner");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await filters.getByLabel("Filter by organisation").selectOption({ index: 1 });
  await waitForStakeholders(page);
  await expect(page.getByTestId("active-filters")).toContainText("organisation");
});

test("UI-01 an archived record shows only when Include archived is chosen, marked Archived", async ({ page }) => {
  const entry = key().find((candidate) => candidate.archive?.inIncludeArchived === true)!;
  await openList(page, entry.seededUser);
  await expect(row(page, entry.archive!.id)).toHaveCount(0);
  await page.getByLabel("Include archived").check();
  await waitForStakeholders(page);
  // The archived record may be on a later page; search by name keeps the check to one page.
  const archived = [...seedRows("contacts"), ...seedRows("accounts")].find((candidate) => candidate.contactid === entry.archive!.id || candidate.accountid === entry.archive!.id)!;
  await page.getByLabel("Search stakeholders").fill(String(archived.fullname ?? archived.name));
  await page.getByLabel("Search stakeholders").press("Enter");
  await waitForStakeholders(page);
  await expect(row(page, entry.archive!.id).getByTestId("badge-archived")).toContainText("Archived");
});

test("UI-02 the person page shows its sections, and no timeline or assessment", async ({ page }) => {
  const entry = key().find((candidate) => candidate.record?.found === true && isPerson(candidate.record.id))!;
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, `/stakeholders/people/${entry.record!.id}`);
  const personPage = page.getByTestId("person-page");
  await expect(personPage).toBeVisible();
  for (const section of ["Details", "Owners", "Roles seen", "Commitments", "Issues", "Risks", "Documents"]) {
    await expect(personPage.getByRole("heading", { name: section, exact: true }), section).toBeVisible();
  }
  for (const absent of ["Timeline", "Latest assessment"]) await expect(personPage.getByRole("heading", { name: absent })).toHaveCount(0);
  await expectNoScopeWord(page);
});

test("UI-03 the organisation page shows its sections and its people, each with a unit, and no Roles seen", async ({ page }) => {
  const entry = key().find((candidate) => candidate.record?.found === true && !isPerson(candidate.record.id))!;
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, `/stakeholders/organisations/${entry.record!.id}`);
  const organisationPage = page.getByTestId("organisation-page");
  await expect(organisationPage).toBeVisible();
  for (const section of ["Details", "Owners", "Commitments", "Issues", "Risks", "Documents", "People"]) {
    await expect(organisationPage.getByRole("heading", { name: section, exact: true }), section).toBeVisible();
  }
  await expect(organisationPage.getByRole("heading", { name: "Roles seen" })).toHaveCount(0);
  const people = organisationPage.getByTestId("organisation-people").locator("[data-stakeholder-id]");
  for (const unit of await people.getByTestId("stakeholder-organisation").allInnerTexts()) expect(unit.trim().length).toBeGreaterThan(0);
  await expectNoScopeWord(page);
});

test("UI-03 a renamed organisation says what it was called and until when", async ({ page }) => {
  const renamed = seedRows("accounts").find((candidate) => typeof candidate.srih_earliername === "string")!;
  const entry = key().find((candidate) => candidate.record?.id === renamed.accountid && candidate.record?.found === true)!;
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, `/stakeholders/organisations/${String(renamed.accountid)}`);
  await expect(page.getByTestId("organisation-earlier-name")).toHaveText(`Previously called ${String(renamed.srih_earliername)} until ${canberraDate(String(renamed.srih_namechangedon))}`);
});
