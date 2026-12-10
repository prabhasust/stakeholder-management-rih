// F-026 T028 (TS-11 browser half; FR-011, FS-ACC-01, SC-006): who sees the view, in the started system.
// - A tester who may open the view sees "Accountability" in the navigation and the page opens.
// - Each of the three refused roles (the hub administrator, the compliance reviewer and the UST support administrator)
//   has no "Accountability" item, and a direct visit to /accountability shows the shell's refusal. All three run; the
//   spec counts them. Users come from the pack, never typed here.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { accountabilityKey } from "../support/accountability-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });

const REFUSED_ROLES = ["hub_administrator", "compliance_reviewer", "support_admin"];
const seeded = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as {
  seededHubUsers: Array<{ hubUserId: string; roles: string[] }>;
}).seededHubUsers;
const userWithOnly = (role: string) => {
  const found = seeded.find((user) => user.roles.length === 1 && user.roles[0] === role);
  if (!found) throw new Error(`No seeded user holds only ${role}.`);
  return found.hubUserId;
};

test("fr_011 a tester who may open the view sees Accountability and the page opens", async ({ page }) => {
  await signInAsSeeded(page, accountabilityKey().pack.testers.engagerGeneral);
  await moveTo(page, "/");
  await page.getByRole("navigation").getByRole("link", { name: "Accountability" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Accountability" })).toBeVisible();
});

test("sc_006 the three refused roles have no item, and a direct visit is refused", async ({ browser }) => {
  let ran = 0;
  for (const role of REFUSED_ROLES) {
    // A fresh browser for each user, so each signs in from the start.
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    try {
      await signInAsSeeded(page, userWithOnly(role));
      await expect(page.getByRole("navigation").getByRole("link", { name: "Accountability" }), role).toHaveCount(0);
      await moveTo(page, "/accountability");
      // The shell refusal (F-010), which names the roles that may open the page.
      await expect(page.getByRole("main").getByText(/open this page with your current access/), role).toBeVisible();
      ran += 1;
    } finally {
      await context.close();
    }
  }
  expect(ran).toBe(3);
});
