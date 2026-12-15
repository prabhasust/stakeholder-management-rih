// T084 (F-010 FR-022, NFR-PRV-06; REG-003; threats P-03, P-05): the privacy notice and the footer, on a fresh browser.
// The first sign-in shows the notice, and no hub content shows until "I understand". Escape closes it and records nothing;
// a panel then reopens it. A second sign-in in the same browser does not show it. The footer shows the profile's values,
// each marked "Placeholder" in the UST fixture. localStorage holds only the notice mark, never a name or an id.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { expectSignedInAs, openSignedIn, signInAs, signInToShell } from "./support";

const engager = singleRoleUser("engager");
const profilePath = process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json";
const shell = JSON.parse(readFileSync(profilePath, "utf8")).shell;
const noticeParagraphs: string[] = shell.privacyNotice.value.split(/\n\s*\n/);

const openNotice = (page: Page) => page.locator("dialog[open][data-testid='privacy-notice']");

async function signInWithoutAccepting(page: Page): Promise<void> {
  await page.goto("/");
  await signInAs(page, engager.userPrincipalName);
  await expect(openNotice(page)).toBeVisible();
}

async function localStorageEntries(page: Page): Promise<Record<string, string>> {
  return page.evaluate(() => ({ ...localStorage }));
}

test.use({ viewport: { width: 1280, height: 900 } });

test("the first sign-in shows the notice, and nothing of the hub shows until it is accepted", async ({ page }) => {
  await signInWithoutAccepting(page);
  for (const paragraph of noticeParagraphs) await expect(openNotice(page)).toContainText(paragraph);
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
  await expect(page.getByTestId("user-menu-button")).toHaveCount(0);
  await expect(page.getByTestId("shell-navigation")).toHaveCount(0);
  await openNotice(page).getByRole("button", { name: "I understand" }).click();
  await expectSignedInAs(page, engager.displayName);
});

test("Escape closes the notice, records nothing, and leaves only the panel, whose action reopens the notice", async ({ page }) => {
  await signInWithoutAccepting(page);
  await page.keyboard.press("Escape");
  await expect(openNotice(page)).toHaveCount(0);
  expect((await localStorageEntries(page))["srih.privacyNoticeSeen"]).toBeUndefined();
  const panel = page.getByTestId("privacy-notice-panel");
  await expect(panel).toHaveText(/Read the notice to continue\./);
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
  await expect(page.getByTestId("user-menu-button")).toHaveCount(0);
  await expect(page.getByTestId("user-menu-role")).toHaveCount(0);
  await expect(page.getByTestId("shell-navigation")).toHaveCount(0);
  await expect(page.getByTestId("page-title")).toHaveCount(0);
  expect(await page.content()).not.toContain(engager.displayName);
  await panel.getByRole("button", { name: "Read the notice" }).click();
  await expect(openNotice(page)).toBeVisible();
  await openNotice(page).getByRole("button", { name: "I understand" }).click();
  await expectSignedInAs(page, engager.displayName);
});

test("a second sign-in in the same browser does not show the notice", async ({ page }) => {
  await signInToShell(page, engager);
  await page.getByTestId("user-menu-button").click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await signInAs(page, engager.userPrincipalName);
  await expect(page.getByTestId("hub-content")).toBeVisible();
  await expect(openNotice(page)).toHaveCount(0);
});

// F-014 built Stakeholders (CR-F014-03) and F-025 builds Priority map (CR-F025-05), so the not-ready-yet page is shown at Issues.
for (const [kind, path] of [["home", "/"], ["not-ready-yet", "/issues"], ["refused", "/admin"], ["not-found", "/no-such-page"]] as const) {
  test(`Privacy notice in the footer opens the same text on the ${kind} page`, async ({ page }) => {
    await signInToShell(page, engager);
    await openSignedIn(page, path);
    await page.getByTestId("shell-footer").getByRole("button", { name: "Privacy notice" }).click();
    await expect(openNotice(page)).toBeVisible();
    for (const paragraph of noticeParagraphs) await expect(openNotice(page)).toContainText(paragraph);
  });
}

test("Help, support contact, version and Acknowledgement of Country show from the profile, marked Placeholder", async ({ page }) => {
  await signInToShell(page, engager);
  const footer = page.getByTestId("shell-footer");
  await expect(footer.getByTestId("footer-help")).toContainText("Help");
  await expect(footer.getByTestId("footer-help")).toContainText("Placeholder");
  // A placeholder Help value is not a link (threat T-20).
  await expect(footer.getByTestId("footer-help").getByRole("link")).toHaveCount(0);
  await expect(footer.getByTestId("footer-support")).toContainText(shell.supportContact.value);
  await expect(footer.getByTestId("footer-support")).toContainText("Placeholder");
  await expect(footer.getByTestId("footer-version")).toHaveText(/^Version \S+/);
  await expect(footer.getByTestId("footer-acknowledgement")).toContainText(shell.acknowledgementOfCountry.value);
  await expect(footer.getByTestId("footer-acknowledgement")).toContainText("Placeholder");
});

test("localStorage holds only srih.privacyNoticeSeen=yes, and no name or id", async ({ page }) => {
  await signInToShell(page, engager);
  const stored = await localStorageEntries(page);
  expect(stored).toEqual({ "srih.privacyNoticeSeen": "yes" });
  const text = JSON.stringify(stored);
  expect(text).not.toContain(engager.displayName);
  expect(text).not.toContain(engager.userPrincipalName);
  expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/i);
});
