// F-014 T028 (FR-022; UI-06): archive in the started web app, signed in as seeded users.
// - "Archive" shows only when the page's `registerActions.mayArchive` is true, one test for each role.
// - It opens a confirm step with the UI-06 words; Cancel changes nothing; confirming archives the record and the page
//   then says "Archived" in words.
// - A direct link to an archived record the user may open shows "Archived" in words.
import { expect, test, type Page } from "@playwright/test";
import { moveTo, readerOf, resetRecords, seedRows, signInAsSeeded } from "./framework-support";
import { seededUsers } from "../../data/synthetic/seeded-users";

test.use({ viewport: { width: 1280, height: 900 } });

// Each test starts from the seed, and leaves the seed for the next spec: archiving here must not reach register-confirm.
test.beforeEach(async ({ request }) => { await resetRecords(request); });
test.afterEach(async ({ request }) => { await resetRecords(request); });

const CONFIRM_WORDS = "Archive this record? It will be hidden from lists. Its history, links and owners are kept.";

const people = () => seedRows("contacts").filter((row) => row.srih_persontype !== "internal");
const mayOpenPerson = (user: string, row: Record<string, unknown>) => readerOf(String(row.contactid), (candidate) => candidate.hubUserId === user) === user;
/** A seeded user with exactly these roles and some scope. */
const userWithRoles = (roles: string[]) =>
  seededUsers().find((user) => [...user.roles].sort().join(",") === [...roles].sort().join(",") && user.scopes.length > 0)!.hubUserId;
const relationshipOwner = () => seededUsers().find((user) => user.roles.includes("relationship_owner") && user.scopes.length > 0
  && !user.roles.includes("se_lead") && !user.roles.includes("data_steward"))!.hubUserId;

/** Opens a person's page and returns the page door's reply. */
async function openPerson(page: Page, id: string): Promise<{ registerActions: { mayArchive: boolean }; archived: boolean }> {
  const reply = page.waitForResponse((response) => response.url().endsWith(`/api/v1/register/people/${id}`) && response.request().method() === "GET");
  await moveTo(page, `/stakeholders/people/${id}`);
  const body = await (await reply).json();
  await expect(page.getByTestId("person-page")).toBeVisible();
  return body;
}

const CASES: Array<[string, () => string]> = [
  ["S&E lead", () => userWithRoles(["se_lead"])], ["data steward", () => userWithRoles(["data_steward"])],
  ["engager", () => userWithRoles(["engager"])], ["relationship owner", relationshipOwner],
];

for (const [role, userOf] of CASES) {
  test(`UI-06 Archive shows exactly as registerActions allows, for a ${role}`, async ({ page }) => {
    const user = userOf();
    await signInAsSeeded(page, user);
    const person = people().find((row) => row.statecode !== 1 && mayOpenPerson(user, row))!;
    const body = await openPerson(page, String(person.contactid));
    await expect(page.getByRole("button", { name: "Archive", exact: true })).toHaveCount(body.registerActions.mayArchive ? 1 : 0);
  });
}

test("UI-06 Archive asks first; Cancel changes nothing; confirming archives and the page says Archived", async ({ page }) => {
  const user = userWithRoles(["data_steward"]);
  await signInAsSeeded(page, user);
  // The last person this steward may open and archive, so other specs' people are left alone.
  const candidates = people().filter((row) => row.statecode !== 1 && mayOpenPerson(user, row));
  const person = candidates[candidates.length - 1];
  const body = await openPerson(page, String(person.contactid));
  expect(body.registerActions.mayArchive, "the steward may archive this person").toBe(true);

  await page.getByRole("button", { name: "Archive", exact: true }).click();
  const confirm = page.getByTestId("archive-confirm");
  await expect(confirm).toBeVisible();
  await expect(confirm).toContainText(CONFIRM_WORDS);
  await confirm.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(confirm).toHaveCount(0);
  await expect(page.getByTestId("badge-archived")).toHaveCount(0);

  await page.getByRole("button", { name: "Archive", exact: true }).click();
  await page.getByTestId("archive-confirm").getByRole("button", { name: "Archive this record", exact: true }).click();
  await expect(page.getByTestId("badge-archived")).toContainText("Archived");
  await expect(page.getByRole("button", { name: "Archive", exact: true })).toHaveCount(0);
});

test("UI-06 a direct link to an archived record the user may open shows Archived in words", async ({ page }) => {
  const user = userWithRoles(["data_steward"]);
  await signInAsSeeded(page, user);
  const archived = people().find((row) => row.statecode === 1 && mayOpenPerson(user, row));
  test.skip(archived === undefined, "the pack has no archived person this steward may open");
  const body = await openPerson(page, String(archived!.contactid));
  expect(body.archived).toBe(true);
  await expect(page.getByTestId("badge-archived")).toContainText("Archived");
});
