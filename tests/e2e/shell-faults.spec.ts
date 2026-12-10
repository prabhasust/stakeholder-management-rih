// T079 (F-010 FR-012, FR-013, FR-014, FR-016, NFR-AVL-12, SC-006; threat T-16): what a person sees when the backend fails.
//
// Decision (convergence feedback 1, item 3; T108): when the backend is down at opening, F-004's sign-in message is
// accepted, because the first GET /api/me is F-004's sign-in call. So the opening case checks F-004's message, and the
// hub-unavailable message is checked for a backend that goes down after sign-in.
//
// The backend is taken down by failing GET /api/me in the browser (Playwright routing). The mock-control fault of the
// F-004 harness switches the identity mock, not the backend, and the backend keeps answering from its cached keys, so
// it cannot take the backend down (implementation-notes.md, Deviations).
import { expect, test, type Page, type Route } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { signInAs, signInButtonName, signInToShell, webOrigin } from "./support";

const engager = singleRoleUser("engager");
const HUB_UNAVAILABLE = "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes.";
// F-009 CR-F009-01 (product owner): a backend 503 identity_unavailable has these words, at sign-in and in the shell.
const CANNOT_CONFIRM = "We can't confirm your access right now. Try again in a few minutes.";

const backendDown = (route: Route) => route.fulfill({ status: 503, contentType: "application/problem+json", body: JSON.stringify({ type: "urn:srih:problem:identity_unavailable", title: "Sign-in is not available right now.", status: 503 }) });
const noAnswer = (route: Route) => route.abort("connectionrefused");

/** Every call the page makes to the backend, as "METHOD /path". */
function recordBackendCalls(page: Page): string[] {
  const calls: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.origin === webOrigin && url.pathname.startsWith("/api/")) calls.push(`${request.method()} ${url.pathname}`);
  });
  return calls;
}

/** Nothing about the person or the hub is in the page: no name, role or navigation. */
async function expectNoIdentityOrNavigation(page: Page): Promise<void> {
  await expect(page.getByTestId("user-menu-button")).toHaveCount(0);
  await expect(page.getByTestId("user-menu-role")).toHaveCount(0);
  await expect(page.getByTestId("shell-navigation")).toHaveCount(0);
  await expect(page.getByTestId("bottom-bar")).toHaveCount(0);
  expect(await page.content()).not.toContain(engager.displayName);
}

/** No status code, stack trace or record identifier is shown (FR-016). */
async function expectNoTechnicalDetail(page: Page): Promise<void> {
  const text = await page.locator("body").innerText();
  expect(text).not.toMatch(/\b(401|403|429|500|502|503|504)\b/);
  expect(text).not.toMatch(/Error:|\bat .+\(.+:\d+:\d+\)|stack/i);
  expect(text).not.toMatch(/DIR-[A-Z]+-\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
}

/** Moves the fake clock past the one-minute focus interval and tells the page its window regained focus. */
async function regainFocusAfter61Seconds(page: Page): Promise<void> {
  await page.clock.fastForward(61_000);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
}

test.use({ viewport: { width: 1280, height: 900 } });

test("backend down at opening: F-004's sign-in message (accepted, T108), no name, role or navigation, and only GET /api/me is called", async ({ page }) => {
  const calls = recordBackendCalls(page);
  await page.route("**/api/me", backendDown);
  await page.goto("/");
  await signInAs(page, engager.userPrincipalName);
  await expect(page.getByText(CANNOT_CONFIRM)).toBeVisible();
  await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
  await expectNoIdentityOrNavigation(page);
  await expectNoTechnicalDetail(page);
  expect(calls.length).toBeGreaterThan(0);
  expect(new Set(calls)).toEqual(new Set(["GET /api/me"]));
});

for (const [fault, handler, words] of [["answers 503", backendDown, CANNOT_CONFIRM], ["gives no answer", noAnswer, HUB_UNAVAILABLE]] as const) {
  test(`backend ${fault} after sign-in: a focus 61 seconds later shows the hub-unavailable page and nothing else of the hub`, async ({ page }) => {
    await page.clock.install();
    await signInToShell(page, engager);
    await page.route("**/api/me", handler);
    await regainFocusAfter61Seconds(page);
    await expect(page.getByTestId("hub-unavailable")).toBeVisible();
    await expect(page.getByText(words)).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page.getByTestId("simulated-data-marker")).toBeVisible();
    await expectNoIdentityOrNavigation(page);
    await expectNoTechnicalDetail(page);
  });
}

test("a focus less than a minute after the last answer makes no call, so a down backend is not yet seen", async ({ page }) => {
  await page.clock.install();
  // F-018: capture's session tick also starts after the shell shows. Its last start-up call is the attachment retry.
  const captureStarted = page.waitForResponse(/\/api\/v1\/capture\/waiting-attachments\/retries$/);
  await signInToShell(page, engager);
  // F-051: Home's charts read their counts after the shell shows; start listening once they have.
  await expect(page.getByRole("region", { name: "Organisations by type" })).toContainText("Total");
  await captureStarted;
  const calls = recordBackendCalls(page);
  await page.route("**/api/me", backendDown);
  await page.clock.fastForward(30_000);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByTestId("user-menu-button")).toBeVisible();
  expect(calls).toEqual([]);
});

test("Try again after the backend recovers shows the shell again", async ({ page }) => {
  await page.clock.install();
  await signInToShell(page, engager);
  await page.route("**/api/me", backendDown);
  await regainFocusAfter61Seconds(page);
  await expect(page.getByText(CANNOT_CONFIRM)).toBeVisible();
  await page.unroute("**/api/me");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByTestId("hub-content")).toBeVisible();
  await expect(page.getByRole("button", { name: `User menu, ${engager.displayName}` })).toBeVisible();
  await expect(page.getByTestId("hub-unavailable")).toHaveCount(0);
});

test("an expired session (idle time-out) shows F-004's time-out message and no shell", async ({ page }) => {
  await page.clock.install();
  await signInToShell(page, engager);
  await page.clock.fastForward("30:05");
  await expect(page.getByText("Your session has ended. Please sign in again.")).toBeVisible();
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
  await expectNoIdentityOrNavigation(page);
  await expectNoTechnicalDetail(page);
});

test("a later call refused with 401, confirmed once, hands back to F-004's message and no shell", async ({ page }) => {
  await page.clock.install();
  await signInToShell(page, engager);
  const calls = recordBackendCalls(page);
  await page.route("**/api/me", (route) => route.fulfill({ status: 401, contentType: "application/problem+json", body: JSON.stringify({ type: "urn:srih:problem:not_signed_in", title: "You are not signed in.", status: 401 }) }));
  await regainFocusAfter61Seconds(page);
  await expect(page.getByText("We could not confirm your sign-in. Please sign in again.")).toBeVisible();
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
  await expectNoIdentityOrNavigation(page);
  await expectNoTechnicalDetail(page);
  // At most the call and one confirming call. In the running app the confirming call stops in the sign-in client:
  // F-004 clears the token cache on a 401 (threat T-13), so it never reaches the backend (implementation-notes.md).
  const meCalls = calls.filter((call) => call === "GET /api/me").length;
  expect(meCalls).toBeGreaterThanOrEqual(1);
  expect(meCalls).toBeLessThanOrEqual(2);
});
