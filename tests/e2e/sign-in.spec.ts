// FR-001, FR-002, FR-004, FR-010, NFR-SEC-A01, NFR-SEC-A02, NFR-SEC-A11, NFR-INT-06, SIM-DIR-01, SC-001, threat T-27.
import { expect, test } from "@playwright/test";
import { expectSignedInAs, hubUser, identityOrigin, recordRequestOrigins, signInAs, signInButtonName, webOrigin } from "./support";

test("a seeded hub user signs in through the mock's sign-in page and sees their own name and groups", async ({ page }) => {
  const origins = recordRequestOrigins(page);
  await page.goto("/");
  await signInAs(page, hubUser);
  await expectSignedInAs(page, "Test User 01");
  await expect(page.getByTestId("hub-content")).toContainText("0e5a1000-0000-5000-8000-0000000000c1");
  // The identity of any other user is not on the page.
  await expect(page.getByTestId("hub-content")).not.toContainText("Test User 05");
  // Every request went to the web app's own origin (/api goes through it) or the trusted issuer, and nowhere else.
  expect([...origins].filter((origin) => origin !== webOrigin && origin !== identityOrigin)).toEqual([]);
});

test("the sign-in page offers one way in: no bypass control, no password, no other route", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button")).toHaveCount(1);
  await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();
  await expect(page.locator("input")).toHaveCount(0);
  await expect(page.getByRole("link")).toHaveCount(0);
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
});
