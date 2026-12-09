// Helpers shared by the end-to-end specs.
import { expect, type Page } from "@playwright/test";
import { noHubGroupUser as seededNoHubGroupUser, singleRoleUser } from "../helpers/shell-users";

export const signInButtonName = "Sign in with your organisation account";
// T042: seeded accounts from the reviewed seed, picked by role (tests/helpers/shell-users.ts), not typed in.
const engager = singleRoleUser("engager");
const secondEngager = singleRoleUser("engager", 1);
/** A seeded account that holds only the Engager role. */
export const hubUser = engager.userPrincipalName;
export const hubUserName = engager.displayName;
/** Another seeded Engager, for the sign-out test (user A, then user B). */
export const secondHubUser = secondEngager.userPrincipalName;
export const secondHubUserName = secondEngager.displayName;
/** A seeded account in no hub group: F-004's not-allowed message. */
export const noHubGroupUser = seededNoHubGroupUser().userPrincipalName;
// The run's addresses, set by global-setup.ts before the specs load (free ports, so checkouts do not wait for each
// other). The settings ports are the fallback for a run started on them.
export const identityOrigin = process.env.SRIH_E2E_IDENTITY_ORIGIN ?? "https://127.0.0.1:3101";
export const webOrigin = process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173";
/** F-051 FR-039: Home's page title is a greeting that depends on the time of day. */
export const HOME_GREETING = /^Good (morning|afternoon|evening)/;

/** Records the origin of every request the page makes (FR-002: only the web app and the trusted issuer). */
export function recordRequestOrigins(page: Page): Set<string> {
  const origins = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol === "https:" || url.protocol === "http:") origins.add(url.origin);
  });
  return origins;
}

/** Clicks the one sign-in control, types the account name on the mock's sign-in page and submits it. */
export async function signInAs(page: Page, accountName: string): Promise<void> {
  await page.getByRole("button", { name: signInButtonName }).click();
  await page.getByLabel("Account name").fill(accountName);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

/**
 * F-010 FR-022: on the first sign-in in a browser the privacy notice must be accepted before the hub shows. Specs that
 * are not about the notice accept it here; `shell-footer.spec.ts` tests the notice itself.
 */
export async function acceptPrivacyNoticeIfShown(page: Page): Promise<void> {
  // Only an open notice counts: once accepted, the closed dialog stays in the page.
  const accept = page.locator("dialog[open] [data-testid='privacy-notice-accept']");
  await expect(accept.or(page.getByTestId("hub-content"))).toBeVisible();
  if (await accept.isVisible()) await accept.click();
}

/** Opens the app, signs a seeded account in and waits for the shell with its name (accepting the privacy notice). */
export async function signInToShell(page: Page, user: { userPrincipalName: string; displayName: string | null }): Promise<void> {
  if (!user.displayName) throw new Error("This account never reaches the shell.");
  await page.goto("/");
  await signInAs(page, user.userPrincipalName);
  await expectSignedInAs(page, user.displayName);
}

/** Opens an address with a full load; the cached account signs the page in again, so the shell comes back. */
export async function openSignedIn(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.getByTestId("page-title")).toBeVisible();
}

/** The navigation item keys in the left navigation, in the order shown. */
export async function navigationItemKeys(page: Page): Promise<string[]> {
  const ids = await page.getByTestId("shell-navigation").locator("[data-testid^='nav-item-']").evaluateAll((links) =>
    links.map((link) => link.getAttribute("data-testid") ?? ""),
  );
  return ids.map((id) => id.replace("nav-item-", ""));
}

export async function expectSignedInAs(page: Page, displayName: string): Promise<void> {
  await acceptPrivacyNoticeIfShown(page);
  await expect(page.getByTestId("hub-content")).toBeVisible();
  // F-010: the user menu button names the user; the old signed-in page that printed the name is gone.
  await expect(page.getByRole("button", { name: `User menu, ${displayName}` })).toBeVisible();
}
