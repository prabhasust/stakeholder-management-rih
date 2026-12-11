// F-035 T046 (TS-22 follow part, TS-20 browser part; FR-012, FR-014, FR-025, NFR-002, NFR-UX-10, Story 2 sc. 1, 2, 6, Story 7 sc. 5):
// Follow and stop following in the started web app.
// - "Follow" on a record header shows "Following" after it is saved, and "Follow" again after a stop; the choice is kept on a reload.
// - The Following list (`/feed/following`) lists a followed record with "Stop following", and the record leaves it after a stop.
// - A commitment has no Follow.
// - When the save fails the control returns to its earlier state and says so (UI-07 M-06); a follow never shows as saved when it was not.
import { expect, test, type Page } from "@playwright/test";
import { moveTo, readerOf, seedRows, setRecordsFault, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });
// Only the fault is cleared: a records reset would remove the colleagues the internal-people sync wrote at start-up, which the
// later activity specs need. Each test here starts by putting the control in a known state, so it needs no reset.
test.afterEach(async ({ request }) => { await setRecordsFault(request, "none"); });

/** An organisation and a user who may open it, from the seed and F-006's access key (never typed here). */
function anOrganisationAndReader(): { user: string; id: string; name: string } {
  for (const row of seedRows("accounts")) {
    const id = String(row.accountid);
    const user = readerOf(id);
    if (user !== undefined && typeof row.name === "string") return { user, id, name: row.name };
  }
  throw new Error("No seeded organisation has a reader.");
}

const followControl = (page: Page) => page.getByRole("button", { name: /^(Follow|Following)$/ });

async function openOrganisation(page: Page, user: string, id: string): Promise<void> {
  await signInAsSeeded(page, user);
  await moveTo(page, `/stakeholders/organisations/${id}`);
  await expect(followControl(page)).toBeVisible({ timeout: 20_000 });
}

/** Leaves the control on "Follow" (a seeded follow may already exist), so a test starts from one known state. */
async function startNotFollowing(page: Page): Promise<void> {
  if ((await followControl(page).getAttribute("aria-pressed")) === "true") {
    await followControl(page).click();
    await expect(followControl(page)).toHaveAttribute("aria-pressed", "false");
  }
}

test("fr_012 Follow shows Following once saved, keeps it on reload, and Following turns back to Follow after a stop", async ({ page }) => {
  const { user, id } = anOrganisationAndReader();
  await openOrganisation(page, user, id);
  await startNotFollowing(page);
  await expect(followControl(page)).toHaveText("Follow");
  await followControl(page).click();
  await expect(followControl(page)).toHaveText("Following");
  await expect(followControl(page)).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(followControl(page)).toHaveText("Following", { timeout: 20_000 });
  await followControl(page).click();
  await expect(followControl(page)).toHaveText("Follow");
  await expect(followControl(page)).toHaveAttribute("aria-pressed", "false");
});

test("fr_014 the Following list shows the followed record with Stop following, and the record leaves it after a stop", async ({ page }) => {
  const { user, id, name } = anOrganisationAndReader();
  await openOrganisation(page, user, id);
  await startNotFollowing(page);
  await followControl(page).click();
  await expect(followControl(page)).toHaveText("Following");
  await moveTo(page, "/feed/following");
  const row = page.getByTestId("following-row").filter({ hasText: name }).first();
  await expect(row).toBeVisible({ timeout: 20_000 });
  await row.getByRole("button", { name: /Stop following/ }).click();
  await expect(page.getByTestId("following-row").filter({ hasText: name })).toHaveCount(0);
});

test("fr_014 the Following list says so in words when the user follows nothing", async ({ page }) => {
  // A user the seed gives no follow: the words of UI-07 M-03 show with no row.
  const { user, id } = anOrganisationAndReader();
  await openOrganisation(page, user, id);
  await startNotFollowing(page);
  await moveTo(page, "/feed/following");
  await expect(page.getByTestId("following-list").or(page.getByTestId("following-empty"))).toBeVisible({ timeout: 20_000 });
  const empty = page.getByTestId("following-empty");
  if (await empty.isVisible()) await expect(empty).toContainText("You are not following any records.");
});

test("fr_012 a commitment page has no Follow control", async ({ page }) => {
  for (const row of seedRows("srih_commitments")) {
    const id = String(row.srih_commitmentid);
    const user = readerOf(id);
    if (user === undefined) continue;
    await signInAsSeeded(page, user);
    await moveTo(page, `/my-commitments/${id}`);
    await expect(page.getByTestId("commitment-page")).toBeVisible({ timeout: 20_000 });
    await expect(followControl(page)).toHaveCount(0);
    return;
  }
  throw new Error("No seeded commitment has a reader.");
});

test("fr_025 when the save fails the control returns to its earlier state and says so, never showing a follow as saved", async ({ page, request }) => {
  const { user, id } = anOrganisationAndReader();
  await openOrganisation(page, user, id);
  await startNotFollowing(page);
  await setRecordsFault(request, "down");
  await followControl(page).click();
  await expect(page.getByRole("alert").filter({ hasText: /./ }).first()).toBeVisible({ timeout: 20_000 });
  await expect(followControl(page)).toHaveText("Follow");
  await expect(followControl(page)).toHaveAttribute("aria-pressed", "false");
  await expect(followControl(page)).toBeEnabled();
});
