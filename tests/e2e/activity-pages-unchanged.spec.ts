// F-035 T045 (TS-24 pages part; FR-006, FR-012, SC-010; CR-F035-04): the person, organisation and commitment pages keep what they
// showed before F-035, and the registered actions sit after the pages' own. The tabs and the main action of each page are still
// there; a commitment still has its Details card, now as the "Details" tab beside "Activity" (CR-F035-04 C); and a commitment gets no Follow.
import { expect, test } from "@playwright/test";
import { moveTo, readerOf, seedRows, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });

test("fr_006 an organisation page keeps its tabs and 'Log interaction', with Follow after it", async ({ page }) => {
  for (const row of seedRows("accounts")) {
    const id = String(row.accountid);
    const user = readerOf(id);
    if (user === undefined) continue;
    await signInAsSeeded(page, user);
    await moveTo(page, `/stakeholders/organisations/${id}`);
    await expect(page.getByTestId("organisation-page")).toBeVisible({ timeout: 20_000 });
    for (const tab of ["Summary", "Commitments"]) await expect(page.getByRole("tab", { name: tab })).toBeVisible();
    const log = page.getByRole("button", { name: /Log interaction/ }).or(page.getByRole("link", { name: /Log interaction/ }));
    await expect(log.first()).toBeVisible();
    await expect(page.getByRole("button", { name: /^(Follow|Following)$/ })).toBeVisible({ timeout: 20_000 });
    // After the page's own action in document order.
    const order = await page.evaluate(() => {
      const all = [...document.querySelectorAll("button, a")];
      const index = (text: RegExp) => all.findIndex((element) => text.test((element.textContent ?? "").trim()));
      return { log: index(/Log interaction/), follow: index(/^(Follow|Following)$/) };
    });
    expect(order.log).toBeGreaterThanOrEqual(0);
    expect(order.follow).toBeGreaterThan(order.log);
    return;
  }
  throw new Error("No seeded organisation has a reader.");
});

test("fr_006 a commitment page keeps its Details card as the Details tab beside Activity, and has no Follow", async ({ page }) => {
  for (const row of seedRows("srih_commitments")) {
    const id = String(row.srih_commitmentid);
    const user = readerOf(id);
    if (user === undefined) continue;
    await signInAsSeeded(page, user);
    await moveTo(page, `/my-commitments/${id}`);
    await expect(page.getByTestId("commitment-details-card")).toBeVisible({ timeout: 20_000 });
    // With the Activity tab registered the page's own content becomes the "Details" tab (CR-F035-04 C); nothing else is added.
    await expect(page.getByRole("tab")).toHaveText(["Details", "Activity"]);
    await expect(page.getByRole("button", { name: /^(Follow|Following)$/ })).toHaveCount(0);
    return;
  }
  throw new Error("No seeded commitment has a reader.");
});
