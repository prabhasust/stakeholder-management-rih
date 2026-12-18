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
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";
import { onRunDay } from "../support/run-day";
import { holders as relationshipHolders } from "./relationship-support";
import { moveTo, signInAsSeeded } from "./framework-support";
import { backToFirstPage, findStakeholder, waitForStakeholders } from "./register-support";

test.use({ viewport: { width: 1280, height: 900 } });

interface KeyEntry {
  caseId: string;
  seededUser: string;
  record?: { id: string; found?: boolean; lastContact: string | null };
  rolesSeen?: { person: string; roles: Array<{ lastDate: string }> };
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

const row = (page: Page, id: string) => page.getByTestId("stakeholder-list").locator(`[data-stakeholder-id="${id}"]`);

async function expectNoScopeWord(page: Page): Promise<void> {
  await expect(page.getByTestId("page-area")).not.toContainText(/\bscope\b/i);
}

test("UI-01 the list shows cards and a table, each with name, title, organisation, status, last contact and primary owner", async ({ page }) => {
  // A person the key gives Roles seen for: their last contact is the latest of those roles' last dates (FR-003, the
  // same confirmed links the key counts), so the card's date is checked against the key.
  const entry = key().find((candidate) => (candidate.rolesSeen?.roles.length ?? 0) > 0)!;
  const personId = entry.rolesSeen!.person;
  const lastContact = entry.rolesSeen!.roles.map((role) => role.lastDate).sort().at(-1)!;
  await openList(page, entry.seededUser);
  for (const view of ["Cards", "Table"]) {
    await page.getByTestId("view-toggle").getByRole("button", { name: view, exact: true }).click();
    await backToFirstPage(page);
    const shown = await findStakeholder(page, personId);
    await expect(shown, view).toBeVisible();
    const person = seedRows("contacts").find((candidate) => candidate.contactid === personId)!;
    await expect(shown, view).toContainText(String(person.fullname));
    await expect(shown, view).toContainText(String(person.jobtitle));
    // F-025 (CR-F025-03 part B): the relationship status chip is in the place of the record's own status chip.
    await expect(shown.getByTestId("relationship-status-chip"), view).toBeVisible();
    await expect(shown.getByTestId("stakeholder-organisation"), view).toBeVisible();
    await expect(shown.getByTestId("stakeholder-last-contact"), view).toContainText(canberraDate(onRunDay(lastContact)!));
    await expect(shown.getByTestId("stakeholder-primary-owner"), view).toBeVisible();
  }
  await expectNoScopeWord(page);
});

test("UI-01 a stakeholder with no primary owner says so in words", async ({ page }) => {
  const entry = key().find((candidate) => candidate.owners !== undefined && candidate.owners.primary === null)!;
  await openList(page, entry.seededUser);
  await expect((await findStakeholder(page, entry.owners!.stakeholder)).getByTestId("stakeholder-primary-owner")).toHaveText("No primary owner");
});

// F-025 (CR-F025-03 part B) changed this test: the status filter is the relationship status, offered to a holder of the column
// profile, so the test signs in as one and checks the chips that remain are the chosen status.
test("UI-01 the list filters by organisation, owner and relationship status", async ({ page }) => {
  await openList(page, relationshipHolders()[0]);
  const filters = page.getByTestId("list-filters");
  // The filters are offered once the first cards have loaded (the page learns the caller is a holder from them).
  await waitForStakeholders(page);
  for (const label of ["Filter by organisation", "Filter by owner", "Filter by relationship status"]) await expect(filters.getByLabel(label)).toBeVisible({ timeout: 30_000 });
  await filters.getByLabel("Filter by relationship status").selectOption("cooling");
  await waitForStakeholders(page);
  await expect(page.getByTestId("active-filters")).toContainText(/status/i);
  const chips = page.getByTestId("stakeholder-list").getByTestId("relationship-status-chip");
  for (const status of await chips.allInnerTexts()) expect(status).toContain("Cooling");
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
  // The archived record may be on a later page, so the list is paged. Search is not used: the store's search never
  // returns an archived record (F-005 searchRecords), so "Include archived" applies to the list.
  await expect((await findStakeholder(page, entry.archive!.id)).getByTestId("badge-archived")).toContainText("Archived");
});

// F-025 T055 (CR-F025-03 part B) changed this test: it used to say the page has no assessment section. A holder of the column
// profile now sees "Latest assessment" with a value; a caller without it sees the same heading with M-06 and no value.
test("UI-02 the person page shows its sections, no timeline, and Latest assessment by who may see it", async ({ page }) => {
  const entry = key().find((candidate) => candidate.record?.found === true && isPerson(candidate.record.id))!;
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, `/stakeholders/people/${entry.record!.id}`);
  const personPage = page.getByTestId("person-page");
  await expect(personPage).toBeVisible();
  // F-050 locator change: Details and Roles seen are tabs now, so each is opened before its heading is looked for.
  const tabOf: Record<string, string> = { Details: "Details", "Roles seen": "Roles seen" };
  for (const section of ["Owners", "Commitments", "Issues", "Risks", "Documents", "Details", "Roles seen"]) {
    await personPage.getByRole("tab", { name: tabOf[section] ?? "Summary", exact: true }).click();
    await expect(personPage.getByRole("heading", { name: section, exact: true }), section).toBeVisible();
  }
  await expect(personPage.getByRole("heading", { name: "Timeline" })).toHaveCount(0);
  await personPage.getByRole("tab", { name: "Summary", exact: true }).click();
  const latest = personPage.getByTestId("latest-assessment");
  await expect(latest.getByRole("heading", { name: "Latest assessment" })).toBeVisible();
  const holds = relationshipHolders().includes(entry.seededUser);
  if (holds) await expect(latest.getByText(RELATIONSHIP_WORDS.M06)).toHaveCount(0);
  else await expect(latest.getByText(RELATIONSHIP_WORDS.M06)).toBeVisible();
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
  await expect(page.getByTestId("organisation-earlier-name")).toHaveText(`Previously called ${String(renamed.srih_earliername)} until ${canberraDate(onRunDay(String(renamed.srih_namechangedon))!)}`);
});
