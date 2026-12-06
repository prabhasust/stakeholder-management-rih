// F-014 T018 (FR-006, FR-007, FR-008, FR-014, FR-027, NFR-UX-09, NFR-UX-10; UI-04, UI-07): the register's create forms
// in the started web app, signed in as seeded users of the register answer key.
// - Required fields say "Required" in words, and Save with one empty says which, beside the field.
// - Save checks for duplicates first; a match shows the duplicate warning with a link to each match and **Cancel**,
//   **Open the existing record** and **Save anyway**.
// - A 503 from the duplicate check says "The hub could not check for duplicates. You can still save." and Save stays.
// - The create form shows the primary owner read-only: the signed-in user.
// - The organisation picker lists only organisations the user may open: the key's organisation list for that user.
// The forms open from the header's quick create (+), F-013's registry (UI-04 routes).
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { moveTo, seededAccount, signInAsSeeded } from "./framework-support";
import { chooseTeam } from "./register-support";

test.use({ viewport: { width: 1280, height: 900 } });

interface KeyEntry {
  caseId: string;
  seededUser: string;
  duplicate?: { input: string; matches: Array<{ id: string; reason: string }> };
  list?: Array<{ filter: Record<string, unknown>; expected: string[] }>;
}
type Row = Record<string, unknown>;

const key = () => (JSON.parse(readFileSync("data/synthetic/answer-key/register-answer-key.json", "utf8")) as { entries: KeyEntry[] }).entries;
const contacts = () => (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ itemId: string; mockSeedForm: Row }> })
  .records.filter((record) => !record.itemId.startsWith("FAULT-") && record.mockSeedForm["@srih.entitySet"] === "contacts").map((record) => record.mockSeedForm);

/** REG-5-1: a key user and the person whose work email the input repeats (same-work-email). */
function sameEmailCase(): { user: string; like: Row; matches: string[] } {
  const entry = key().find((candidate) => candidate.caseId === "REG-5-1" && (candidate.duplicate?.matches.length ?? 0) > 0)!;
  const like = contacts().find((row) => row.contactid === entry.duplicate!.matches[0].id)!;
  return { user: entry.seededUser, like, matches: entry.duplicate!.matches.map((match) => match.id) };
}

/** Opens a create form from the header's quick create (+). */
async function openCreate(page: Page, label: "Person" | "Organisation"): Promise<void> {
  await moveTo(page, "/stakeholders");
  const quickCreate = page.getByTestId("quick-create");
  await quickCreate.getByRole("button", { name: /Create/ }).click();
  await quickCreate.getByRole("menuitem", { name: label, exact: true }).click();
  await expect(page.getByTestId(label === "Person" ? "person-form" : "organisation-form")).toBeVisible();
}

/** Fills the person form with a person like a seeded one: their names and work email, under their organisation. */
async function fillPersonLike(page: Page, like: Row, user: string): Promise<void> {
  const form = page.getByTestId("person-form");
  await form.getByLabel("Given name").fill(String(like.firstname));
  await form.getByLabel(/^Family name/).fill(String(like.lastname));
  await form.getByLabel(/^Organisation/).selectOption(String(like._parentcustomerid_value));
  await form.getByLabel("Work email").fill(String(like.emailaddress1));
  await chooseTeam(form, user);
}

test("UI-04 required fields are marked in words, and Save with one empty says which beside it", async ({ page }) => {
  const { user } = sameEmailCase();
  await signInAsSeeded(page, user);
  await openCreate(page, "Person");
  const form = page.getByTestId("person-form");
  await expect(form.getByText("Family name (Required)")).toBeVisible();
  await expect(form.getByText("Organisation (Required)")).toBeVisible();
  await form.getByRole("button", { name: "Save", exact: true }).click();
  await expect(form.getByTestId("field-error").first()).toContainText(/It is required/);
  await expect(form.getByLabel(/^Family name/)).toBeFocused();

  await openCreate(page, "Organisation");
  const organisationForm = page.getByTestId("organisation-form");
  for (const label of ["Name", "Stakeholder group", "Organisation type", "Organisation status", "Team"]) {
    await expect(organisationForm.getByText(`${label} (Required)`)).toBeVisible();
  }
});

test("UI-04 the create form shows the primary owner read-only as the signed-in user", async ({ page }) => {
  const { user } = sameEmailCase();
  await signInAsSeeded(page, user);
  await openCreate(page, "Person");
  const owner = page.getByTestId("person-form").getByTestId("form-primary-owner");
  await expect(owner).toContainText("Primary owner");
  await expect(owner).toContainText(seededAccount(user).displayName);
  // Read-only: nothing in it can be typed into or chosen.
  await expect(owner.locator("input, select, textarea")).toHaveCount(0);
});

test("UI-04 the organisation picker lists only the organisations the user may open", async ({ page }) => {
  const entry = key().find((candidate) => candidate.list?.some((list) => list.filter.kind === "organisation"))!;
  const expected = entry.list!.find((list) => list.filter.kind === "organisation")!.expected;
  await signInAsSeeded(page, entry.seededUser);
  await openCreate(page, "Person");
  const picker = page.getByTestId("person-form").getByLabel(/^Organisation/);
  await expect(picker.locator("option").nth(1)).toBeAttached();
  const values = (await picker.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value))).filter((value) => value !== "");
  expect([...values].sort()).toEqual([...expected].sort());
});

test("UI-04 a likely duplicate shows the warning with a link to each match, Cancel, Open the existing record and Save anyway", async ({ page }) => {
  const { user, like, matches } = sameEmailCase();
  await signInAsSeeded(page, user);
  await openCreate(page, "Person");
  await fillPersonLike(page, like, user);
  await page.getByTestId("person-form").getByRole("button", { name: "Save", exact: true }).click();
  const warning = page.getByTestId("duplicate-warning");
  await expect(warning).toContainText("This looks like a record that is already in the hub.");
  for (const id of matches) await expect(warning.locator(`a[href="/stakeholders/people/${id}"]`)).toBeVisible();
  for (const name of ["Cancel", "Open the existing record", "Save anyway"]) await expect(warning.getByRole("button", { name, exact: true })).toBeVisible();

  // Cancel goes back to the form with what was typed still there, and nothing is saved.
  await warning.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(warning).toBeHidden();
  await expect(page.getByTestId("person-form").getByLabel("Work email")).toHaveValue(String(like.emailaddress1));

  // Open the existing record goes to the first match's page.
  await page.getByTestId("person-form").getByRole("button", { name: "Save", exact: true }).click();
  await page.getByTestId("duplicate-warning").getByRole("button", { name: "Open the existing record", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/stakeholders/people/${matches[0]}$`));
  await expect(page.getByTestId("person-page")).toContainText(String(like.fullname));
});

test("UI-04 Save anyway creates the person and opens their page", async ({ page }) => {
  const { user, like } = sameEmailCase();
  await signInAsSeeded(page, user);
  await openCreate(page, "Person");
  await fillPersonLike(page, like, user);
  await page.getByTestId("person-form").getByRole("button", { name: "Save", exact: true }).click();
  await page.getByTestId("duplicate-warning").getByRole("button", { name: "Save anyway", exact: true }).click();
  await expect(page).toHaveURL(/\/stakeholders\/people\/[0-9a-f-]{36}$/);
  await expect(page).not.toHaveURL(new RegExp(String(like.contactid)));
  const personPage = page.getByTestId("person-page");
  await expect(personPage).toContainText(String(like.fullname));
  // The creator is its primary owner (FR-014). Their name shows once the directory sync has written their internal
  // person (T031); until then the owner is named "Hub user", never "No primary owner".
  await expect(personPage.getByTestId("primary-owner")).toBeVisible();
  await expect(personPage.getByTestId("primary-owner")).not.toContainText("No primary owner");
});

test("UI-04 a 503 from the duplicate check says so, and Save stays", async ({ page }) => {
  const { user, like } = sameEmailCase();
  await signInAsSeeded(page, user);
  // The duplicate check answers 503 outside simulated mode until OI-F014-01; here the browser is given that answer.
  await page.route("**/api/v1/register/duplicate-check", (route) => route.fulfill({
    status: 503, contentType: "application/problem+json",
    body: JSON.stringify({ type: "urn:srih:problem:unavailable", title: "Unavailable", status: 503, requestId: crypto.randomUUID() }),
  }));
  await openCreate(page, "Person");
  await fillPersonLike(page, like, user);
  const form = page.getByTestId("person-form");
  await form.getByRole("button", { name: "Save", exact: true }).click();
  await expect(form).toContainText("The hub could not check for duplicates. You can still save.");
  await expect(page.getByTestId("duplicate-warning")).toHaveCount(0);
  const save = form.getByRole("button", { name: /^Save/ });
  await expect(save.first()).toBeEnabled();
  await save.first().click();
  await expect(page).toHaveURL(/\/stakeholders\/people\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId("person-page")).toContainText(String(like.fullname));
});
