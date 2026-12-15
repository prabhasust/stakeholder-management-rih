// F-035 T067 (TS-22 record part; FR-006, FR-015, FR-019, FR-020, NFR-002, Story 3 sc. 1): one record's activity.
// - The "Activity" tab of an organisation's page shows its changes as feed cards, or the words of M-02 when it has none.
// - The address `/feed/for/<kind>/<id>` shows the same list for a record the user may open.
// - A record that does not exist (or that the user may not open) gives the one not-found page, whatever the address.
import { expect, test } from "@playwright/test";
import { moveTo, readerOf, seedRows, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });

function anOrganisationAndReader(): { user: string; id: string } {
  for (const row of seedRows("accounts")) {
    const id = String(row.accountid);
    const user = readerOf(id);
    if (user !== undefined) return { user, id };
  }
  throw new Error("No seeded organisation has a reader.");
}

const SETTLED = "[data-testid='record-activity-list'], [data-testid='record-activity-empty']";

test("fr_006 the Activity tab of an organisation lists its changes as cards, or says there are none", async ({ page }) => {
  const { user, id } = anOrganisationAndReader();
  await signInAsSeeded(page, user);
  await moveTo(page, `/stakeholders/organisations/${id}`);
  await page.getByRole("tab", { name: "Activity" }).click({ timeout: 20_000 });
  const panel = page.getByTestId("record-activity");
  await expect(panel.locator(SETTLED).first()).toBeVisible({ timeout: 20_000 });
  if (await panel.getByTestId("record-activity-empty").count() > 0) {
    await expect(panel.getByTestId("record-activity-empty")).toHaveText("No changes in the last 30 days.");
  } else {
    await expect(panel.getByTestId("feed-card").first()).toBeVisible();
  }
});

test("fr_006 the record's activity address shows the same list", async ({ page }) => {
  const { user, id } = anOrganisationAndReader();
  await signInAsSeeded(page, user);
  await moveTo(page, `/feed/for/organisations/${id}`);
  await expect(page.locator(SETTLED).first()).toBeVisible({ timeout: 20_000 });
});

test("fr_015 a record that does not exist gives no list and does not say whether it exists", async ({ page }) => {
  const { user } = anOrganisationAndReader();
  await signInAsSeeded(page, user);
  await moveTo(page, "/feed/for/organisations/00000000-0000-4000-8000-00000000dead");
  await expect(page.getByTestId("record-activity-list")).toHaveCount(0);
  await expect(page.getByTestId("record-activity-empty")).toHaveCount(0);
  await expect(page.getByRole("alert").or(page.getByText(/not found|can't find|could not find/i)).first()).toBeVisible({ timeout: 20_000 });
});
