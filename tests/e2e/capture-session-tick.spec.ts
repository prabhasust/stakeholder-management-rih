// F-018 T035 (TS-47; FR-009, FR-040): the web app's own tick. At sign-in one matching request and then one retry
// request; one more pair after each interval the settings give; a failed tick says nothing; a user without capture
// sends none. The browser's clock is controlled, and the settings reply says 5 minutes, so a built-in 10 would fail.
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { userOf } from "./capture-support";
import { signInAsSeeded, webMode } from "./framework-support";
import { signInToShell } from "./support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");

const RUNS = "/api/v1/capture/calendar-matching/runs";
const RETRIES = "/api/v1/capture/waiting-attachments/retries";

/** Every capture request the page sends, as paths, in order. */
function captureCalls(page: Page): string[] {
  const calls: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/v1/capture/")) calls.push(path);
  });
  return calls;
}

const tickCalls = (calls: string[]) => calls.filter((path) => path === RUNS || path === RETRIES);

async function tickEveryFiveMinutes(page: Page): Promise<void> {
  await page.route("**/api/v1/capture/settings", (route) => route.fulfill({ json: { sessionTickMinutes: 5, calendarMatchingAvailable: true } }));
}

test("TS-47 one pair at sign-in, then one pair after each interval the settings give", async ({ page }) => {
  await page.clock.install();
  await tickEveryFiveMinutes(page);
  const calls = captureCalls(page);
  await signInAsSeeded(page, userOf("CAP-C01-letter-from-known-stakeholder"));

  await expect.poll(() => tickCalls(calls)).toEqual([RUNS, RETRIES]);
  await page.clock.fastForward("04:00");
  expect(tickCalls(calls)).toHaveLength(2);
  await page.clock.fastForward("01:05");
  await expect.poll(() => tickCalls(calls)).toEqual([RUNS, RETRIES, RUNS, RETRIES]);
});

test("RDC-04 each tick request is sent with a new Idempotency-Key, and the hub accepts it", async ({ page }) => {
  const replies: { status: number; key: string | undefined }[] = [];
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (path === RUNS || path === RETRIES) replies.push({ status: response.status(), key: response.request().headers()["idempotency-key"] });
  });
  await signInAsSeeded(page, userOf("CAP-C01-letter-from-known-stakeholder"));

  await expect.poll(() => replies.map((reply) => reply.status)).toEqual([200, 200]);
  expect(new Set(replies.map((reply) => reply.key)).size).toBe(2);
});

test("TS-47 a failed tick shows nothing and the next one still runs", async ({ page }) => {
  await page.clock.install();
  await tickEveryFiveMinutes(page);
  await page.route(`**${RUNS}`, (route) => route.fulfill({ status: 503, contentType: "application/problem+json", json: { type: "urn:srih:problem:unavailable" } }));
  const calls = captureCalls(page);
  await signInAsSeeded(page, userOf("CAP-C01-letter-from-known-stakeholder"));

  await expect.poll(() => tickCalls(calls)).toEqual([RUNS, RETRIES]);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.clock.fastForward("05:05");
  await expect.poll(() => tickCalls(calls)).toHaveLength(4);
});

test("TS-47 an Executive's session sends no capture request at all", async ({ page }) => {
  await page.clock.install();
  const calls = captureCalls(page);
  await signInToShell(page, singleRoleUser("executive"));
  await expect(page.getByRole("region", { name: "To confirm" })).toBeVisible();
  await page.clock.fastForward("11:00");

  expect(calls).toEqual([]);
});
