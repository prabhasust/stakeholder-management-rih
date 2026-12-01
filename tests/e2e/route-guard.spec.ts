// FR-003, NFR-SEC-A12, NFR-UX-09: nothing of the hub shows before sign-in, on any route.
import { expect, test } from "@playwright/test";
import { signInButtonName } from "./support";

for (const route of ["/", "/stakeholders", "/interactions/1", "/admin", "/?next=/stakeholders"]) {
  test(`opening ${route} before sign-in shows only the sign-in page`, async ({ page }) => {
    await page.goto(route);
    await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();
    await expect(page.getByTestId("hub-content")).toHaveCount(0);
  });
}

test("cancelling at the mock's sign-in page returns to the app with the could-not-be-signed-in message and no session", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: signInButtonName }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText(/^You could not be signed in\./)).toBeVisible();
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
  const stored = await page.evaluate(() => JSON.stringify({ ...sessionStorage }));
  expect(stored).not.toContain("accessToken");
});
