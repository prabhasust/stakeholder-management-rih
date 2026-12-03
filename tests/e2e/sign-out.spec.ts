// FR-009, NFR-SEC-A09, SC-010, threat T-13: sign-out leaves nothing of the earlier user, and an idle user is signed out.
import { expect, test } from "@playwright/test";
import { expectSignedInAs, hubUser, hubUserName, secondHubUser, secondHubUserName, signInAs, signInButtonName } from "./support";

test("user A signs out; the mock asks for an account again; user B sees only their own identity", async ({ page }) => {
  await page.goto("/");
  await signInAs(page, hubUser);
  await expectSignedInAs(page, hubUserName);

  await page.getByRole("button", { name: `User menu, ${hubUserName}` }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();

  // The identity service ended its own session too: it asks for an account instead of signing the next user in.
  await signInAs(page, secondHubUser);
  await expectSignedInAs(page, secondHubUserName);

  const body = await page.content();
  const stored = await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }));
  for (const trace of [hubUserName, hubUser]) {
    expect(body).not.toContain(trace);
    expect(stored).not.toContain(trace);
  }
});

test("after the idle time-out with no action the user sees the sign-in page and the time-out message", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await signInAs(page, hubUser);
  await expectSignedInAs(page, hubUserName);

  // The profile's session.timeoutMinutes is 30 in the fixture.
  await page.clock.fastForward("30:05");
  await expect(page.getByText("Your session has ended. Please sign in again.")).toBeVisible();
  await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
});
