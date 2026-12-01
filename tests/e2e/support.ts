// Helpers shared by the end-to-end specs.
import { expect, type Page } from "@playwright/test";

export const signInButtonName = "Sign in with your organisation account";
export const hubUser = "test.user01@evo-sim.example";
export const secondHubUser = "test.user05@evo-sim.example";
export const noHubGroupUser = "test.user02@evo-sim.example";
export const identityOrigin = "https://127.0.0.1:3101";
export const webOrigin = "https://127.0.0.1:5173";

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

export async function expectSignedInAs(page: Page, displayName: string): Promise<void> {
  await expect(page.getByTestId("hub-content")).toBeVisible();
  await expect(page.getByTestId("user-name")).toHaveText(displayName);
}
