// F-014 T020 (FR-012, FR-014, FR-027; UI-02, UI-05): the owners section and its actions in the started web app,
// signed in as seeded users.
// - "Change primary owner" shows only when the page's `registerActions.mayChangePrimaryOwner` is true; "Add secondary
//   owner" and each secondary's "End" only when `mayChangeSecondaryOwners` is.
// - The owner picker lists internal people; choosing one sends its hub user id (`user`), never a record id.
// - "Earlier owners" lists each ended assignment with when it started and ended.
import { expect, test, type Page, type Request } from "@playwright/test";
import { moveTo, readerOf, seedRows, signInAsSeeded } from "./framework-support";
import { seededUsers } from "../../data/synthetic/seeded-users";

test.use({ viewport: { width: 1280, height: 900 } });

const externalPeople = () => seedRows("contacts").filter((row) => row.srih_persontype !== "internal" && row.statecode !== 1);
const hubUserIds = () => new Set(seededUsers().map((user) => user.hubUserId));

/** A seeded user with exactly these roles and some scope. */
const userWithRoles = (roles: string[]) =>
  seededUsers().find((user) => [...user.roles].sort().join(",") === [...roles].sort().join(",") && user.scopes.length > 0)!.hubUserId;

/** Opens a person's page as a user and waits for it, with the page door's reply. */
async function openPerson(page: Page, id: string): Promise<{ registerActions: Record<string, boolean>; owners?: { secondary: unknown[]; ended: unknown[] } }> {
  const reply = page.waitForResponse((response) => response.url().endsWith(`/api/v1/register/people/${id}`) && response.request().method() === "GET");
  await moveTo(page, `/stakeholders/people/${id}`);
  const body = await (await reply).json();
  await expect(page.getByTestId("person-page")).toBeVisible();
  return body;
}

/** The first external person a user may open, from F-006's access key. */
const personFor = (user: string) => externalPeople().find((row) => readerOf(String(row.contactid), (candidate) => candidate.hubUserId === user) === user)!;

// A Relationship Owner with a team scope may also hold SRIH Engager; neither role changes owners.
const relationshipOwner = () => seededUsers().find((user) => user.roles.includes("relationship_owner") && user.scopes.length > 0
  && !user.roles.includes("se_lead") && !user.roles.includes("data_steward"))!.hubUserId;
const OWNER_ROLE_CASES: Array<[string, () => string]> = [
  ["S&E lead", () => userWithRoles(["se_lead"])], ["data steward", () => userWithRoles(["data_steward"])],
  ["engager", () => userWithRoles(["engager"])], ["relationship owner", relationshipOwner],
];

// One test per role: each signs in on a fresh page.
for (const [role, userOf] of OWNER_ROLE_CASES) {
  test(`UI-05 the owner actions show exactly as registerActions allows, for a ${role}`, async ({ page }) => {
    const user = userOf();
    await signInAsSeeded(page, user);
    const person = personFor(user);
    const body = await openPerson(page, String(person.contactid));
    const ownersSection = page.getByTestId("owners");
    await expect(ownersSection.getByRole("button", { name: "Change primary owner", exact: true })).toHaveCount(body.registerActions.mayChangePrimaryOwner ? 1 : 0);
    await expect(ownersSection.getByRole("button", { name: "Add secondary owner", exact: true })).toHaveCount(body.registerActions.mayChangeSecondaryOwners ? 1 : 0);
    const ends = ownersSection.getByTestId("secondary-owners").getByRole("button", { name: /^End/ });
    await expect(ends).toHaveCount(body.registerActions.mayChangeSecondaryOwners ? (body.owners?.secondary.length ?? 0) : 0);
  });
}

test("UI-05 the picker lists internal people and sends the chosen one's hub user id", async ({ page }) => {
  const lead = userWithRoles(["se_lead"]);
  await signInAsSeeded(page, lead);
  const person = personFor(lead);
  const listCalls: Request[] = [];
  page.on("request", (request) => { if (request.url().includes("/api/v1/register/stakeholders")) listCalls.push(request); });
  await openPerson(page, String(person.contactid));

  await page.getByTestId("owners").getByRole("button", { name: "Change primary owner", exact: true }).click();
  const picker = page.getByTestId("owner-picker");
  await expect(picker).toBeVisible();
  const options = picker.getByRole("option");
  await expect(options.first()).toBeVisible();
  expect(listCalls.some((request) => new URL(request.url()).searchParams.get("personType") === "internal")).toBe(true);

  const sent = page.waitForRequest((request) => request.url().endsWith(`/api/v1/register/people/${String(person.contactid)}/primary-owner`) && request.method() === "PUT");
  await options.first().click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
  const body = (await sent).postDataJSON() as { user: string };
  expect(hubUserIds().has(body.user), "the picker sends a hub user id").toBe(true);
});

test("UI-02 Earlier owners lists each ended assignment with its start and end", async ({ page }) => {
  const lead = userWithRoles(["se_lead"]);
  await signInAsSeeded(page, lead);
  // A person the lead may open whose page has an ended owner (the pack plants them, FR-030 items 6 and 7).
  for (const person of externalPeople().filter((row) => readerOf(String(row.contactid), (candidate) => candidate.hubUserId === lead) === lead)) {
    const body = await openPerson(page, String(person.contactid));
    if ((body.owners?.ended.length ?? 0) === 0) continue;
    const earlier = page.getByTestId("earlier-owners");
    await expect(page.getByTestId("owners").getByRole("heading", { name: "Earlier owners" })).toBeVisible();
    await expect(earlier.getByRole("listitem")).toHaveCount(body.owners!.ended.length);
    await expect(earlier.getByRole("listitem").first()).toContainText(/from .+ to .+/);
    return;
  }
  throw new Error("No person with an ended owner that the lead may open.");
});
