// T016 (T-AREP-01, browser half; FR-036, FS-ACC-01): "Access report" is offered to the compliance reviewer only. The
// reviewer sees it under Care and the page opens; every other role has no item, a direct visit shows F-010's refusal
// naming SRIH Compliance Reviewer, and no access-report call is made. Fails until T017 builds the item.
import { expect, test } from "@playwright/test";
import { HUB_ROLE_IDS } from "../../packages/navigation-catalogue";
import { singleRoleUser } from "../helpers/shell-users";
import { navigationItemKeys, openSignedIn, signInToShell } from "./support";

test.use({ viewport: { width: 1280, height: 900 } });

const REFUSED = "You can't open this page with your current access. It needs the role SRIH Compliance Reviewer. Ask your hub administrator.";

test("fr_036 the compliance reviewer sees Access report and the page opens", async ({ page }) => {
  await signInToShell(page, singleRoleUser("compliance_reviewer"));
  expect(await navigationItemKeys(page)).toContain("access-report");
  await page.getByTestId("nav-item-access-report").click();
  await expect(page.getByTestId("page-title")).toHaveText("Access report");
  await expect(page.getByTestId("access-report")).toBeVisible();
  await expect(page.getByText("This part of the hub is not ready yet.")).toHaveCount(0);
});

for (const role of HUB_ROLE_IDS.filter((id) => id !== "compliance_reviewer")) {
  test(`fr_036 ${role}: no Access report item, the address is refused, and no report call is made`, async ({ page }) => {
    const reportCalls: string[] = [];
    page.on("request", (request) => { if (new URL(request.url()).pathname.includes("/security/access-report")) reportCalls.push(request.url()); });
    await signInToShell(page, singleRoleUser(role));
    expect(await navigationItemKeys(page)).not.toContain("access-report");
    await openSignedIn(page, "/access-report");
    await expect(page.getByTestId("page-message")).toHaveText(REFUSED);
    await expect(page.getByTestId("access-report")).toHaveCount(0);
    expect(reportCalls).toEqual([]);
  });
}
