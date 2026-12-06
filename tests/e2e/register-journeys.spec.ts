// F-014 T018 (TS-43; FR-001, FR-003, FR-006, FR-008, FR-012; Story 1, Story 2, Story 3): two journeys through the
// started web app, as seeded users of the register answer key.
// 1. As a seeded engager: find a person by name, open their page, then create a new person that looks like them; the
//    duplicate warning shows, and "Save anyway" creates the new person and opens their page.
// 2. As a seeded S&E lead: open a person and change their primary owner through "Change primary owner" and the owner
//    picker. This step passes when the owner actions arrive (T022).
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { moveTo, readerOf, signInAsSeeded } from "./framework-support";
import { chooseTeam, waitForStakeholders } from "./register-support";

test.use({ viewport: { width: 1280, height: 900 } });

interface KeyEntry { caseId: string; seededUser: string; duplicate?: { matches: Array<{ id: string }> } }
type Row = Record<string, unknown>;

const key = () => (JSON.parse(readFileSync("data/synthetic/answer-key/register-answer-key.json", "utf8")) as { entries: KeyEntry[] }).entries;
const contacts = () => (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ itemId: string; mockSeedForm: Row }> })
  .records.filter((record) => !record.itemId.startsWith("FAULT-") && record.mockSeedForm["@srih.entitySet"] === "contacts").map((record) => record.mockSeedForm);

test("TS-43 an engager finds and opens a person, then creates a look-alike through the duplicate warning", async ({ page }) => {
  // REG-5-1's key user is a seeded engager of the network scope, and the person the input repeats is theirs to open.
  const entry = key().find((candidate) => candidate.caseId === "REG-5-1" && (candidate.duplicate?.matches.length ?? 0) > 0)!;
  expect(seededUsers().find((user) => user.hubUserId === entry.seededUser)!.roles).toContain("engager");
  const like = contacts().find((row) => row.contactid === entry.duplicate!.matches[0].id)!;
  await signInAsSeeded(page, entry.seededUser);

  // Find: search by name.
  await moveTo(page, "/stakeholders");
  await waitForStakeholders(page);
  const search = page.getByLabel("Search stakeholders");
  await search.fill(String(like.fullname));
  await search.press("Enter");
  const found = page.getByTestId("stakeholder-list").locator(`[data-stakeholder-id="${String(like.contactid)}"]`);
  await expect(found).toBeVisible();

  // Open.
  await found.getByRole("link").first().click();
  await expect(page.getByTestId("person-page")).toContainText(String(like.fullname));

  // Create a look-alike: the warning, then Save anyway.
  const quickCreate = page.getByTestId("quick-create");
  await quickCreate.getByRole("button", { name: /Create/ }).click();
  await quickCreate.getByRole("menuitem", { name: "Person", exact: true }).click();
  const form = page.getByTestId("person-form");
  await form.getByLabel("Given name").fill(String(like.firstname));
  await form.getByLabel(/^Family name/).fill(String(like.lastname));
  await form.getByLabel(/^Organisation/).selectOption(String(like._parentcustomerid_value));
  await form.getByLabel("Work email").fill(String(like.emailaddress1));
  await chooseTeam(form, entry.seededUser);
  await form.getByRole("button", { name: "Save", exact: true }).click();
  const warning = page.getByTestId("duplicate-warning");
  await expect(warning).toContainText("This looks like a record that is already in the hub.");
  await warning.getByRole("button", { name: "Save anyway", exact: true }).click();
  await expect(page).toHaveURL(/\/stakeholders\/people\/[0-9a-f-]{36}$/);
  await expect(page).not.toHaveURL(new RegExp(String(like.contactid)));
  await expect(page.getByTestId("person-page")).toContainText(String(like.fullname));
});

test("TS-43 an S&E lead changes a person's primary owner (owner step: T022)", async ({ page }) => {
  const lead = seededUsers().find((user) => user.roles.includes("se_lead") && user.scopes.length > 0)!;
  // A person the lead may open, from F-006's access key; any other hub user may become its owner if they may open it.
  const person = contacts().find((row) => row.srih_persontype !== "internal" && row.statecode !== 1
    && readerOf(String(row.contactid), (user) => user.hubUserId === lead.hubUserId) === lead.hubUserId)!;
  await signInAsSeeded(page, lead.hubUserId);
  await moveTo(page, `/stakeholders/people/${String(person.contactid)}`);
  const personPage = page.getByTestId("person-page");
  await expect(personPage).toContainText(String(person.fullname));
  const before = await personPage.getByTestId("primary-owner").innerText();

  await personPage.getByRole("button", { name: "Change primary owner", exact: true }).click();
  const picker = page.getByTestId("owner-picker");
  await expect(picker).toBeVisible();
  // Any person the picker offers other than the owner now.
  const choice = picker.getByRole("option").filter({ hasNotText: before.replace(/^Primary owner:?\s*/, "") }).first();
  const chosenName = (await choice.innerText()).trim();
  await choice.click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
  await expect(personPage.getByTestId("primary-owner")).toContainText(chosenName);
});
