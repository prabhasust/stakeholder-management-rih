// T016 (T-ASHL-01 and T-AACC-02, browser half; FR-015, FR-029, FR-031, FS-ACC-01): in the started system, the hub
// administrator sees Admin under Care and it opens the admin area with four sections; every other role has no Admin item,
// a direct visit shows F-010's refusal, and no admin door is called. Users come from the shell answer key, never typed here.
// Fails until T017 builds the area (today the Admin item opens the "not ready yet" page).
import { expect, test } from "@playwright/test";
import { HUB_ROLE_IDS } from "../../packages/navigation-catalogue";
import { singleRoleUser } from "../helpers/shell-users";
import { navigationItemKeys, openSignedIn, signInToShell } from "./support";

test.use({ viewport: { width: 1280, height: 900 } });

const REFUSED = "You can't open this page with your current access. It needs the role SRIH Hub Administrator. Ask your hub administrator.";

test("fr_029 the hub administrator opens Admin and sees four sections, with no AI field modes", async ({ page }) => {
  await signInToShell(page, singleRoleUser("hub_administrator"));
  expect(await navigationItemKeys(page)).toContain("admin");
  await page.getByTestId("nav-item-admin").click();
  await expect(page.getByTestId("page-title")).toHaveText("Admin");
  await expect(page.getByTestId("admin-area")).toBeVisible();
  await expect(page.getByRole("tab")).toHaveText(["Reference lists", "Settings", "Usage", "Success measures"]);
  await expect(page.getByRole("tab", { name: "AI field modes" })).toHaveCount(0);
  await expect(page.getByText("This part of the hub is not ready yet.")).toHaveCount(0);
});

for (const role of HUB_ROLE_IDS.filter((id) => id !== "hub_administrator")) {
  test(`fr_015 ${role}: no Admin item, /admin is refused, and no admin door is called`, async ({ page }) => {
    const adminCalls: string[] = [];
    page.on("request", (request) => { if (new URL(request.url()).pathname.startsWith("/api/v1/admin")) adminCalls.push(request.url()); });
    await signInToShell(page, singleRoleUser(role));
    expect(await navigationItemKeys(page)).not.toContain("admin");
    await openSignedIn(page, "/admin");
    await expect(page.getByTestId("page-message")).toHaveText(REFUSED);
    await expect(page.getByTestId("admin-area")).toHaveCount(0);
    expect(adminCalls).toEqual([]);
  });
}
