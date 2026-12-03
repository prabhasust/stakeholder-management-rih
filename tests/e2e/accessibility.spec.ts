// NFR-001, NFR-UX-01: axe finds no WCAG 2.1 AA violation in any sign-in state or on the identity mock's sign-in page.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { expectSignedInAs, hubUser, hubUserName, noHubGroupUser, signInAs, signInButtonName } from "./support";

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
}

test("signed out", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();
  await expectNoViolations(page);
});

test("signing in (the request to the identity service is still waiting)", async ({ page }) => {
  await page.goto("/");
  // The sign-in client reads the identity service's configuration before it leaves the page. Never answered, so the
  // page stays in its signing-in state while axe reads it.
  await page.route("**/.well-known/openid-configuration", () => { /* no answer */ });
  await page.getByRole("button", { name: signInButtonName }).click();
  await expect(page.getByRole("button", { name: signInButtonName })).toBeDisabled();
  await expectNoViolations(page);
});

test("the identity mock's sign-in page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: signInButtonName }).click();
  await expect(page.getByLabel("Account name")).toBeVisible();
  await expectNoViolations(page);
});

test("the cancelled message", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: signInButtonName }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText(/^You could not be signed in\./)).toBeVisible();
  await expectNoViolations(page);
});

test("the not-allowed message (an account with no hub group)", async ({ page }) => {
  await page.goto("/");
  await signInAs(page, noHubGroupUser);
  await expect(page.getByText(/does not have access to the hub/)).toBeVisible();
  await expectNoViolations(page);
});

test("signed in", async ({ page }) => {
  await page.goto("/");
  await signInAs(page, hubUser);
  await expectSignedInAs(page, hubUserName);
  await expectNoViolations(page);
});
