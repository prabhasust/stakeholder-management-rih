// T031 (F-050 TS-15; FR-045, T-07): the style guide at /design-system is shown only when the web mode is exactly
// "simulated" or "sandbox". In any other mode (live, missing, unrecognised) the shell's "can't find that page" message
// shows and NO request for the style guide's code is made.
//
// The web mode comes from the profile the dev server was started with (SRIH_PROFILE), so run this spec once per mode:
//   npm run test:e2e                     (simulated: the page is shown)
//   npm run test:e2e:mode-sandbox        (sandbox)
//   npm run test:e2e:mode-live           (live)
//   npm run test:e2e:mode-missing        (no mode in the profile)
//   npm run test:e2e:mode-unrecognised   ("Live", not recognised)
//
// Why a non-simulated run checks the sign-in page: F-004's sign-in client speaks plain OpenID Connect, which the identity
// mock serves, only when the web mode is "simulated" (see shell-marker.spec.ts). In any other mode the app fails closed at
// sign-in and the shell never opens against the mocks, so the address cannot reach the not-found page in a browser. What
// this spec can show there is that the address asks for no style-guide code. The shell's decision for each mode, including
// "sandbox shows the page", is in apps/web/src/features/style-guide/style-guide-route.test.ts.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { hubUser, signInAs, signInButtonName, acceptPrivacyNoticeIfShown } from "./support";

const profilePath = process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json";
const webMode: unknown = JSON.parse(readFileSync(profilePath, "utf8")).mode;
const signsInAgainstMocks = webMode === "simulated";

/**
 * The style guide's chunk: the page, its sections, its sample and its stylesheet. The small route and lazy-loader files are
 * part of the app's main code (the shell must be able to ask), so they are not the chunk; a built app names the chunk after
 * the page, so the same words match there.
 */
const CHUNK_FILES = /StyleGuidePage|style-guide-sample|\/sections\/|style-guide\.css/;

/** Records the address of every request that is for the style guide's chunk. */
function recordStyleGuideRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (CHUNK_FILES.test(new URL(request.url()).pathname)) urls.push(request.url());
  });
  return urls;
}

test.describe(`TS-15 the style guide in web mode ${JSON.stringify(webMode)}`, () => {
  test("simulated: /design-system shows the style guide, with the SIMULATED DATA tag", async ({ page }) => {
    test.skip(!signsInAgainstMocks, "Only a simulated build can sign in against the mocks.");
    await page.goto("/");
    await signInAs(page, hubUser);
    await acceptPrivacyNoticeIfShown(page);
    await page.goto("/design-system");
    await expect(page.getByRole("heading", { level: 1, name: "Design system" })).toBeVisible();
    await expect(page.getByTestId("simulated-data-marker").first()).toBeVisible();
  });

  test("it is in neither the navigation nor the command bar", async ({ page }) => {
    test.skip(!signsInAgainstMocks, "Only a simulated build can sign in against the mocks.");
    await page.goto("/");
    await signInAs(page, hubUser);
    await acceptPrivacyNoticeIfShown(page);
    await expect(page.getByTestId("shell-navigation").getByText(/design system/i)).toHaveCount(0);
    await page.keyboard.press("Control+k");
    await page.getByRole("combobox").fill("design");
    await expect(page.getByRole("option", { name: /design system/i })).toHaveCount(0);
  });

  test("a mode other than simulated or sandbox: no request is made for the style guide", async ({ page }) => {
    test.skip(webMode === "simulated" || webMode === "sandbox", "Runs in live, missing and unrecognised mode.");
    const requests = recordStyleGuideRequests(page);
    await page.goto("/design-system");
    await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Design system" })).toHaveCount(0);
    expect(requests).toEqual([]);
  });

  test("sandbox: the address does not open the hub against the mocks, and asks for no style-guide code before sign-in", async ({ page }) => {
    test.skip(webMode !== "sandbox", "Runs in sandbox mode: npm run test:e2e:mode-sandbox.");
    const requests = recordStyleGuideRequests(page);
    await page.goto("/design-system");
    await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();
    expect(requests).toEqual([]);
  });

  test("simulated: a sign-in page at the same address asks for no style-guide code until the page is shown", async ({ page }) => {
    test.skip(!signsInAgainstMocks, "Only a simulated build can sign in against the mocks.");
    const requests = recordStyleGuideRequests(page);
    await page.goto("/stakeholders");
    await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();
    expect(requests).toEqual([]);
  });
});
