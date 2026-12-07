// F-014 T032 (FR-024, FR-025; UI-06): confirming an unverified record in the started web app, signed in as seeded users.
// - "Confirm record" shows only when the page's `registerActions.mayConfirm` is true, on an unverified record.
// - It opens a dialog; Cancel changes nothing; confirming clears the "Unverified" mark, in words.
// The unverified records are the pack's (two people and two organisations); a case that has none a user may open is skipped.
import { expect, test, type Page } from "@playwright/test";
import { moveTo, readerOf, resetRecords, seedRows, signInAsSeeded } from "./framework-support";
import { seededUsers } from "../../data/synthetic/seeded-users";

test.use({ viewport: { width: 1280, height: 900 } });

// Each test starts from the seed, so a record another spec archived is not met here, and confirming here is not kept.
test.beforeEach(async ({ request }) => { await resetRecords(request); });
test.afterEach(async ({ request }) => { await resetRecords(request); });

type Kind = "person" | "organisation";
interface Unverified { kind: Kind; id: string }

const unverifiedRecords = (): Unverified[] => [
  ...seedRows("contacts").filter((row) => row.srih_verified === false && row.statecode !== 1).map((row) => ({ kind: "person" as const, id: String(row.contactid) })),
  ...seedRows("accounts").filter((row) => row.srih_verified === false && row.statecode !== 1).map((row) => ({ kind: "organisation" as const, id: String(row.accountid) })),
];
const mayOpen = (user: string, record: Unverified) => readerOf(record.id, (candidate) => candidate.hubUserId === user) === user;
const withRoles = (roles: string[]) =>
  seededUsers().filter((user) => [...user.roles].sort().join(",") === [...roles].sort().join(",") && user.scopes.length > 0).map((user) => user.hubUserId);
const relationshipOwners = () => seededUsers().filter((user) => user.roles.includes("relationship_owner") && user.scopes.length > 0
  && !user.roles.includes("se_lead") && !user.roles.includes("data_steward")).map((user) => user.hubUserId);

/** A user among these who may open some unverified record, and that record. */
function anOpener(users: string[]): { user: string; record: Unverified } | undefined {
  for (const user of users) {
    const record = unverifiedRecords().find((candidate) => mayOpen(user, candidate));
    if (record) return { user, record };
  }
  return undefined;
}

/** Opens the record's page and returns the page door's reply. */
async function openRecord(page: Page, record: Unverified): Promise<{ registerActions: { mayConfirm: boolean }; unverified: boolean }> {
  const door = record.kind === "person" ? "people" : "organisations";
  const reply = page.waitForResponse((response) => response.url().endsWith(`/api/v1/register/${door}/${record.id}`) && response.request().method() === "GET");
  await moveTo(page, `/stakeholders/${door}/${record.id}`);
  const body = await (await reply).json();
  await expect(page.getByTestId(`${record.kind}-page`)).toBeVisible();
  return body;
}

const CASES: Array<[string, () => string[]]> = [
  ["S&E lead", () => withRoles(["se_lead"])], ["data steward", () => withRoles(["data_steward"])],
  ["engager", () => withRoles(["engager"])], ["relationship owner", relationshipOwners],
];

for (const [role, usersOf] of CASES) {
  test(`UI-06 Confirm record shows exactly as registerActions allows, for a ${role}`, async ({ page }) => {
    const found = anOpener(usersOf());
    test.skip(found === undefined, `the pack has no unverified record a ${role} may open`);
    await signInAsSeeded(page, found!.user);
    const body = await openRecord(page, found!.record);
    expect(body.unverified).toBe(true);
    await expect(page.getByRole("button", { name: "Confirm record", exact: true })).toHaveCount(body.registerActions.mayConfirm ? 1 : 0);
  });
}

test("UI-06 Confirm record asks first; Cancel changes nothing; confirming clears Unverified in words", async ({ page }) => {
  // The user the answer key says may confirm a record of the pack's.
  const found = anOpener([...withRoles(["data_steward"]), ...withRoles(["se_lead"])]);
  expect(found, "a data steward or S&E lead who may open an unverified record").toBeDefined();
  await signInAsSeeded(page, found!.user);
  const body = await openRecord(page, found!.record);
  expect(body.registerActions.mayConfirm, "this user may confirm the record").toBe(true);
  await expect(page.getByTestId("badge-unverified")).toContainText("Unverified");

  await page.getByRole("button", { name: "Confirm record", exact: true }).click();
  const dialog = page.getByTestId("confirm-record");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId("badge-unverified")).toContainText("Unverified");

  await page.getByRole("button", { name: "Confirm record", exact: true }).click();
  await page.getByTestId("confirm-record").getByRole("button", { name: "Confirm this record", exact: true }).click();
  await expect(page.getByTestId("badge-unverified")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Confirm record", exact: true })).toHaveCount(0);
});
