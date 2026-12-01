// FR-008, NFR-UX-09 (SC-003, threat T-15): in each of the five fault modes the page shows the message for that situation
// and no hub content. A slow sign-in shows a notice at 3 seconds and ends at 8, and acts on no later reply.
import { expect, test, type APIRequestContext } from "@playwright/test";
import { hubUser, signInAs, signInButtonName } from "./support";

type Fault = "none" | "down" | "slow" | "throttled" | "bad_data" | "duplicate";

async function setFault(request: APIRequestContext, mode: Fault): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/default/fault`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_CONTROL_CREDENTIAL}` },
    data: { mode },
  });
  expect(reply.status()).toBe(204);
}

test.afterEach(async ({ request }) => { await setFault(request, "none"); });

const cases: Array<[Fault, string]> = [
  ["down", "The sign-in service is not available right now. Please try again later."],
  ["throttled", "The sign-in service is busy. Please try again in 30 seconds."],
  ["bad_data", "Something went wrong while signing in. Please try again."],
  ["duplicate", "Something went wrong while signing in. Please try again."],
];

for (const [fault, message] of cases) {
  test(`${fault}: the page shows its message and no hub content`, async ({ page, request }) => {
    await page.goto("/");
    await setFault(request, fault);
    await page.getByRole("button", { name: signInButtonName }).click();
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    await expect(page.getByTestId("hub-content")).toHaveCount(0);
    // The user can try again: the control is back.
    await expect(page.getByRole("button", { name: signInButtonName })).toBeEnabled();
  });
}

test("slow: the notice shows at 3 seconds, the time-limit message at 8, and no later reply is acted on", async ({ page, request }) => {
  await page.goto("/");
  await setFault(request, "slow");
  const started = Date.now();
  await page.getByRole("button", { name: signInButtonName }).click();
  await expect(page.getByText("Signing in is taking longer than usual.")).toBeVisible({ timeout: 6000 });
  expect(Date.now() - started).toBeGreaterThanOrEqual(2500);
  await expect(page.getByText("We could not sign you in in time. Please try again.")).toBeVisible({ timeout: 8000 });
  expect(Date.now() - started).toBeGreaterThanOrEqual(7500);
  // The identity service answers at 10 seconds. The page must stay where it is, signed out.
  await page.waitForTimeout(4000);
  expect(new URL(page.url()).origin).toBe("https://127.0.0.1:5173");
  await expect(page.getByText("We could not sign you in in time. Please try again.")).toBeVisible();
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
});

test("a fault that starts after the sign-in page has been passed still ends with a message (no partial access)", async ({ page }) => {
  // The identity service goes down at the one step after the user has signed in: the sign-in code is redeemed.
  await page.route("**/oauth2/v2.0/token*", (route) => route.fulfill({
    status: 503,
    headers: { "access-control-allow-origin": "https://127.0.0.1:5173", "content-type": "application/json" },
    body: JSON.stringify({ error: "temporarily_unavailable" }),
  }));
  await page.goto("/");
  await signInAs(page, hubUser);
  await expect(page.getByText("The sign-in service is not available right now. Please try again later.")).toBeVisible();
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
});
